import type {
  CitizenProfileInput,
  CriterionEvaluation,
  CriterionField,
  CriterionValue,
  EligibilityResult,
  EligibilityVerdict,
  NormalizedCitizenProfile,
  Scheme,
  SchemeCriterion,
  SchemeLevel,
} from '../types/scheme.ts';

function toSafeString(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val === null || val === undefined) return '';
  return String(val);
}

function parseOptionalNumber(raw: unknown): number | null {
  const trimmed = toSafeString(raw).replace(/,/g, '').trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function normalizeProfile(
  input: Partial<CitizenProfileInput> | CitizenProfileInput,
): NormalizedCitizenProfile {
  const state = toSafeString(input?.state).trim() || null;
  const age = parseOptionalNumber(input?.age);
  const annual_income = parseOptionalNumber(input?.annual_income);
  const gender =
    input?.gender === 'female' ||
    input?.gender === 'male' ||
    input?.gender === 'other'
      ? input.gender
      : null;
  const occupation = toSafeString(input?.occupation).trim().toLowerCase() || null;
  const land_acres = parseOptionalNumber(input?.land_acres);
  const is_student =
    input.is_student === 'true'
      ? true
      : input.is_student === 'false'
        ? false
        : null;
  const has_disability =
    input.has_disability === 'true'
      ? true
      : input.has_disability === 'false'
        ? false
        : null;

  return {
    state,
    age,
    annual_income,
    gender,
    occupation,
    land_acres,
    is_student,
    has_disability,
  };
}

function valuesEqual(
  actual: string | number | boolean,
  expected: CriterionValue,
): boolean {
  if (typeof actual === 'string' && typeof expected === 'string') {
    return actual.trim().toLowerCase() === expected.trim().toLowerCase();
  }
  if (typeof actual === 'number' && typeof expected === 'number') {
    return actual === expected;
  }
  if (typeof actual === 'boolean' && typeof expected === 'boolean') {
    return actual === expected;
  }
  return (
    String(actual).trim().toLowerCase() ===
    String(expected).trim().toLowerCase()
  );
}

export function evaluateCriterion(
  criterion: SchemeCriterion,
  profile: NormalizedCitizenProfile,
): CriterionEvaluation {
  const actual = profile[criterion.field];

  if (actual === null || actual === undefined) {
    return {
      criterion_id: criterion.criterion_id,
      field: criterion.field,
      operator: criterion.operator,
      expected: criterion.value,
      actual: null,
      clause_ref: criterion.clause_ref,
      status: 'missing',
    };
  }

  let passed = false;

  switch (criterion.operator) {
    case 'eq': {
      if (
        criterion.field === 'state' &&
        typeof criterion.value === 'string' &&
        criterion.value.trim().toLowerCase() === 'all'
      ) {
        passed = true;
      } else {
        passed = valuesEqual(actual, criterion.value);
      }
      break;
    }
    case 'ne': {
      passed = !valuesEqual(actual, criterion.value);
      break;
    }
    case 'in': {
      const list = Array.isArray(criterion.value)
        ? criterion.value
        : [criterion.value];
      passed = list.some((item) => valuesEqual(actual, item));
      break;
    }
    case 'gt': {
      const a = Number(actual);
      const b = Number(criterion.value);
      passed = Number.isFinite(a) && Number.isFinite(b) && a > b;
      break;
    }
    case 'gte': {
      const a = Number(actual);
      const b = Number(criterion.value);
      passed = Number.isFinite(a) && Number.isFinite(b) && a >= b;
      break;
    }
    case 'lt': {
      const a = Number(actual);
      const b = Number(criterion.value);
      passed = Number.isFinite(a) && Number.isFinite(b) && a < b;
      break;
    }
    case 'lte': {
      const a = Number(actual);
      const b = Number(criterion.value);
      passed = Number.isFinite(a) && Number.isFinite(b) && a <= b;
      break;
    }
    default: {
      passed = false;
    }
  }

  return {
    criterion_id: criterion.criterion_id,
    field: criterion.field,
    operator: criterion.operator,
    expected: criterion.value,
    actual,
    clause_ref: criterion.clause_ref,
    status: passed ? 'passed' : 'failed',
  };
}

export function evaluateScheme(
  scheme: Scheme,
  profile: NormalizedCitizenProfile,
): EligibilityResult {
  const evaluations = scheme.criteria.map((c) => evaluateCriterion(c, profile));

  const missingSet = new Set<CriterionField>();
  const matched_clauses: string[] = [];
  const failed_clauses: string[] = [];

  for (const ev of evaluations) {
    if (ev.status === 'missing') {
      missingSet.add(ev.field);
    } else if (ev.status === 'passed') {
      matched_clauses.push(ev.clause_ref);
    } else {
      failed_clauses.push(ev.clause_ref);
    }
  }

  const missing_fields = Array.from(missingSet);

  let verdict: EligibilityVerdict = 'eligible';
  if (failed_clauses.length > 0) {
    verdict = 'ineligible';
  } else if (missing_fields.length > 0) {
    verdict = 'needs_more_info';
  }

  return {
    scheme,
    verdict,
    missing_fields,
    evaluations,
    matched_clauses,
    failed_clauses,
  };
}

const VERDICT_ORDER: Record<EligibilityVerdict, number> = {
  eligible: 0,
  needs_more_info: 1,
  ineligible: 2,
};

export interface EvaluationSummary {
  eligible: number;
  needs_more_info: number;
  ineligible: number;
  total: number;
}

export function sortEligibilityResultsByPriority(
  results: EligibilityResult[],
): EligibilityResult[] {
  return [...results].sort(
    (a, b) => VERDICT_ORDER[a.verdict] - VERDICT_ORDER[b.verdict],
  );
}

export interface GroupedEligibilityResults {
  eligible: EligibilityResult[];
  needs_more_info: EligibilityResult[];
  ineligible: EligibilityResult[];
}

export function groupEligibilityResultsByPriority(
  results: EligibilityResult[],
): GroupedEligibilityResults {
  const sorted = sortEligibilityResultsByPriority(results);
  return {
    eligible: sorted.filter((r) => r.verdict === 'eligible'),
    needs_more_info: sorted.filter((r) => r.verdict === 'needs_more_info'),
    ineligible: sorted.filter((r) => r.verdict === 'ineligible'),
  };
}

export function evaluateAllSchemes(
  schemes: Scheme[],
  profileInput: CitizenProfileInput,
  levelFilter: 'all' | SchemeLevel = 'all',
): { results: EligibilityResult[]; summary: EvaluationSummary } {
  const normalized = normalizeProfile(profileInput);
  const filtered =
    levelFilter === 'all'
      ? schemes
      : schemes.filter((s) => s.level === levelFilter);

  const results = sortEligibilityResultsByPriority(
    filtered.map((scheme) => evaluateScheme(scheme, normalized)),
  );

  const summary: EvaluationSummary = {
    eligible: results.filter((r) => r.verdict === 'eligible').length,
    needs_more_info: results.filter((r) => r.verdict === 'needs_more_info')
      .length,
    ineligible: results.filter((r) => r.verdict === 'ineligible').length,
    total: results.length,
  };

  return { results, summary };
}

export function formatCriterionValue(value: CriterionValue): string {
  if (Array.isArray(value)) {
    return `[${value.join(', ')}]`;
  }
  return String(value);
}

export function formatInrAnnualReadout(
  rawIncome: string | null | undefined,
  perYearSuffix = '/ year',
): string | null {
  const cleaned = toSafeString(rawIncome).replace(/,/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(num));
  return `₹${formatted} ${perYearSuffix}`;
}

export const OCCUPATION_PRESET_VALUES = [
  'student',
  'farmer',
  'artisan',
  'entrepreneur',
  'daily wage worker',
  'homemaker',
  'unemployed',
] as const;

export type OccupationPresetValue = (typeof OCCUPATION_PRESET_VALUES)[number];

export function getOccupationSelectValue(
  occupation: string | null | undefined,
  isCustomMode: boolean,
): '' | OccupationPresetValue | '__other__' {
  if (isCustomMode) return '__other__';
  const normalized = toSafeString(occupation).trim().toLowerCase();
  if (!normalized) return '';
  const match = OCCUPATION_PRESET_VALUES.find((v) => v === normalized);
  return match ?? '__other__';
}

export function getMissingFieldsFromResults(
  results: EligibilityResult[],
): CriterionField[] {
  const seen = new Set<CriterionField>();
  for (const res of results) {
    if (res.verdict === 'needs_more_info') {
      for (const field of res.missing_fields) {
        seen.add(field);
      }
    }
  }
  return Array.from(seen);
}

export interface IneligibleMismatchItem {
  scheme: Scheme;
  failedEvaluations: CriterionEvaluation[];
}

export function getIneligibleMismatchesFromResults(
  results: EligibilityResult[],
): IneligibleMismatchItem[] {
  const mismatches: IneligibleMismatchItem[] = [];
  for (const res of results) {
    if (res.verdict === 'ineligible') {
      const failedEvaluations = res.evaluations.filter(
        (ev) => ev.status === 'failed',
      );
      if (failedEvaluations.length > 0) {
        mismatches.push({
          scheme: res.scheme,
          failedEvaluations,
        });
      }
    }
  }
  return mismatches;
}
