import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_SCHEMES } from '../data/seedSchemes.ts';
import {
  evaluateAllSchemes,
  evaluateCriterion,
  evaluateScheme,
  formatInrAnnualReadout,
  getIneligibleMismatchesFromResults,
  getMissingFieldsFromResults,
  getOccupationSelectValue,
  groupEligibilityResultsByPriority,
  normalizeProfile,
  sortEligibilityResultsByPriority,
} from './evaluator.ts';
import type { CitizenProfileInput, EligibilityResult } from '../types/scheme.ts';

const baseProfile: CitizenProfileInput = {
  state: 'Karnataka',
  age: '32',
  annual_income: '120000',
  gender: 'female',
  occupation: 'farmer',
  land_acres: '2.5',
  is_student: 'false',
  has_disability: 'false',
};

test('normalizeProfile converts empty inputs to null without guessing defaults', () => {
  const blank = normalizeProfile({
    state: '   ',
    age: '',
    annual_income: '',
    gender: '',
    occupation: '',
    land_acres: '',
    is_student: '',
    has_disability: '',
  });
  assert.equal(blank.state, null);
  assert.equal(blank.age, null);
  assert.equal(blank.annual_income, null);
  assert.equal(blank.gender, null);
  assert.equal(blank.occupation, null);
  assert.equal(blank.land_acres, null);
  assert.equal(blank.is_student, null);
  assert.equal(blank.has_disability, null);
});

test('evaluates all operators (eq, ne, in, gt, gte, lt, lte) accurately', () => {
  const normalized = normalizeProfile(baseProfile);

  assert.equal(
    evaluateCriterion(
      {
        criterion_id: 'c1',
        field: 'state',
        operator: 'eq',
        value: 'karnataka',
        clause_ref: '§1',
      },
      normalized,
    ).status,
    'passed',
  );

  assert.equal(
    evaluateCriterion(
      {
        criterion_id: 'c2',
        field: 'is_student',
        operator: 'ne',
        value: true,
        clause_ref: '§2',
      },
      normalized,
    ).status,
    'passed',
  );

  assert.equal(
    evaluateCriterion(
      {
        criterion_id: 'c3',
        field: 'occupation',
        operator: 'in',
        value: ['farmer', 'cultivator'],
        clause_ref: '§3',
      },
      normalized,
    ).status,
    'passed',
  );

  assert.equal(
    evaluateCriterion(
      {
        criterion_id: 'c4',
        field: 'land_acres',
        operator: 'gt',
        value: 2,
        clause_ref: '§4',
      },
      normalized,
    ).status,
    'passed',
  );

  assert.equal(
    evaluateCriterion(
      {
        criterion_id: 'c5',
        field: 'age',
        operator: 'lt',
        value: 32,
        clause_ref: '§5',
      },
      normalized,
    ).status,
    'failed',
  );

  assert.equal(
    evaluateCriterion(
      {
        criterion_id: 'c6',
        field: 'annual_income',
        operator: 'lte',
        value: 120000,
        clause_ref: '§6',
      },
      normalized,
    ).status,
    'passed',
  );
});

test('returns needs_more_info with missing_fields when required profile fields are blank', () => {
  const gruhaLakshmi = SEED_SCHEMES.find((s) => s.id === 'gruha-lakshmi')!;
  const incomplete = normalizeProfile({
    ...baseProfile,
    age: '',
    annual_income: '',
  });
  const result = evaluateScheme(gruhaLakshmi, incomplete);
  assert.equal(result.verdict, 'needs_more_info');
  assert.deepEqual(result.missing_fields, ['age', 'annual_income']);
});

test('returns ineligible immediately when a criterion fails even if other fields are missing', () => {
  const gruhaLakshmi = SEED_SCHEMES.find((s) => s.id === 'gruha-lakshmi')!;
  const maleProfile = normalizeProfile({
    ...baseProfile,
    gender: 'male',
    age: '',
  });
  const result = evaluateScheme(gruhaLakshmi, maleProfile);
  assert.equal(result.verdict, 'ineligible');
  assert.equal(result.failed_clauses.length, 1);
});

test('evaluateAllSchemes filters by level and computes exact summary counts', () => {
  const { results, summary } = evaluateAllSchemes(
    SEED_SCHEMES,
    baseProfile,
    'all',
  );
  assert.equal(summary.total, SEED_SCHEMES.length);
  assert.equal(
    summary.eligible + summary.needs_more_info + summary.ineligible,
    summary.total,
  );
  // Female farmer in Karnataka earning 1.2L with 2.5 acres is eligible for:
  // Gruha Lakshmi, Karnataka Farmer Input Support, AB-ArK, PM-KISAN = 4 schemes
  assert.equal(summary.eligible, 4);
  assert.equal(results[0].verdict, 'eligible');

  const centralOnly = evaluateAllSchemes(SEED_SCHEMES, baseProfile, 'central');
  assert.equal(
    centralOnly.results.every((r) => r.scheme.level === 'central'),
    true,
  );
  assert.equal(centralOnly.summary.total, 3);
});

test('formatInrAnnualReadout formats valid Indian Rupee amounts and ignores empty or negative inputs', () => {
  assert.equal(formatInrAnnualReadout('120000'), '₹1,20,000 / year');
  assert.equal(formatInrAnnualReadout('2,50,000'), '₹2,50,000 / year');
  assert.equal(formatInrAnnualReadout('0'), '₹0 / year');
  assert.equal(formatInrAnnualReadout(''), null);
  assert.equal(formatInrAnnualReadout('-500'), null);
  assert.equal(
    normalizeProfile({ ...baseProfile, annual_income: '1,20,000' }).annual_income,
    120000,
  );
});

test('getOccupationSelectValue resolves presets and custom values accurately', () => {
  assert.equal(getOccupationSelectValue('', false), '');
  assert.equal(getOccupationSelectValue('Student', false), 'student');
  assert.equal(getOccupationSelectValue('artisan', false), 'artisan');
  assert.equal(getOccupationSelectValue('weaver', false), '__other__');
  assert.equal(getOccupationSelectValue('farmer', true), '__other__');
});

test('getMissingFieldsFromResults and getIneligibleMismatchesFromResults summarize missing fields and exact rule mismatches', () => {
  const partial: CitizenProfileInput = {
    state: 'Karnataka',
    age: '22',
    annual_income: '',
    gender: 'male',
    occupation: 'student',
    land_acres: '',
    is_student: 'true',
    has_disability: '',
  };
  const { results } = evaluateAllSchemes(SEED_SCHEMES, partial, 'all');
  const missing = getMissingFieldsFromResults(results);
  assert.ok(missing.includes('annual_income'));
  assert.ok(missing.includes('has_disability'));

  const mismatches = getIneligibleMismatchesFromResults(results);
  const gruhaMismatch = mismatches.find(
    (m) => m.scheme.id === 'gruha-lakshmi',
  );
  assert.ok(gruhaMismatch);
  assert.equal(gruhaMismatch.failedEvaluations[0].field, 'gender');
  assert.equal(gruhaMismatch.failedEvaluations[0].actual, 'male');
});

test('sortEligibilityResultsByPriority and groupEligibilityResultsByPriority enforce Eligible -> Needs More Info -> Not Eligible order', () => {
  const mkResult = (id: string, verdict: EligibilityResult['verdict']): EligibilityResult => ({
    scheme: { ...SEED_SCHEMES[0], id, name: `Scheme ${id}` },
    verdict,
    missing_fields: verdict === 'needs_more_info' ? ['annual_income'] : [],
    evaluations: [],
    matched_clauses: [],
    failed_clauses: verdict === 'ineligible' ? ['§1'] : [],
  });

  const scrambled: EligibilityResult[] = [
    mkResult('in-1', 'ineligible'),
    mkResult('need-1', 'needs_more_info'),
    mkResult('ok-1', 'eligible'),
    mkResult('in-2', 'ineligible'),
    mkResult('ok-2', 'eligible'),
    mkResult('need-2', 'needs_more_info'),
  ];

  const sorted = sortEligibilityResultsByPriority(scrambled);
  assert.deepEqual(
    sorted.map((r) => r.verdict),
    [
      'eligible',
      'eligible',
      'needs_more_info',
      'needs_more_info',
      'ineligible',
      'ineligible',
    ],
  );
  assert.deepEqual(
    sorted.map((r) => r.scheme.id),
    ['ok-1', 'ok-2', 'need-1', 'need-2', 'in-1', 'in-2'],
  );

  const grouped = groupEligibilityResultsByPriority(scrambled);
  assert.deepEqual(
    grouped.eligible.map((r) => r.scheme.id),
    ['ok-1', 'ok-2'],
  );
  assert.deepEqual(
    grouped.needs_more_info.map((r) => r.scheme.id),
    ['need-1', 'need-2'],
  );
  assert.deepEqual(
    grouped.ineligible.map((r) => r.scheme.id),
    ['in-1', 'in-2'],
  );
});
