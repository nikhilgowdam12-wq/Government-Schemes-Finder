import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_SCHEMES } from '../data/seedSchemes.ts';
import type { Scheme } from '../types/scheme.ts';
import {
  computeCatalogStats,
  filterCatalogSchemes,
  getDivisionSummaries,
  getHighlightedDivisionForCitizenGroup,
  getRecentSchemes,
  matchesCitizenGroup,
  matchesSearchQuery,
  prioritizeDivisionSummaries,
} from './schemeCatalogFilter.ts';
import { STANDARD_DIVISIONS } from '../data/seedSchemes.ts';

test('computeCatalogStats computes total, state, central, and distinct welfare divisions accurately', () => {
  const stats = computeCatalogStats(SEED_SCHEMES);
  assert.equal(stats.totalSchemes, SEED_SCHEMES.length);
  assert.equal(
    stats.stateSchemes + stats.centralSchemes,
    stats.totalSchemes,
  );
  assert.equal(stats.stateSchemes, 5);
  assert.equal(stats.centralSchemes, 3);
  assert.equal(stats.divisionsCount, 6);
});

test('getDivisionSummaries computes accurate counts per division', () => {
  const summaries = getDivisionSummaries(SEED_SCHEMES, [...STANDARD_DIVISIONS]);
  assert.equal(summaries.length, 6);
  const totalCount = summaries.reduce((sum, d) => sum + d.count, 0);
  assert.equal(totalCount, SEED_SCHEMES.length);
  const health = summaries.find((d) => d.division === 'Health');
  assert.equal(health?.count, 2);

  const reordered = prioritizeDivisionSummaries(
    summaries,
    'Education & Scholarships',
  );
  assert.equal(reordered[0].division, 'Education & Scholarships');
  assert.equal(reordered.length, summaries.length);
  assert.deepEqual(
    prioritizeDivisionSummaries(summaries, null).map((d) => d.division),
    summaries.map((d) => d.division),
  );
});

test('getRecentSchemes returns up to N newest schemes ordered by updated_at desc with stable fallback', () => {
  const withDates: Scheme[] = [
    { ...SEED_SCHEMES[0], id: 'old', updated_at: '2026-01-01T00:00:00Z' },
    { ...SEED_SCHEMES[1], id: 'newest', updated_at: '2026-12-09T10:00:00Z' },
    { ...SEED_SCHEMES[2], id: 'mid', updated_at: '2026-06-15T00:00:00Z' },
    { ...SEED_SCHEMES[3], id: 'second-newest', updated_at: '2026-12-08T00:00:00Z' },
    { ...SEED_SCHEMES[4], id: 'nodate' },
  ];

  const recent = getRecentSchemes(withDates, 3);
  assert.deepEqual(
    recent.map((s) => s.id),
    ['newest', 'second-newest', 'mid'],
  );

  // When no updated_at exists, preserves original order cleanly
  const seedRecent = getRecentSchemes(SEED_SCHEMES, 3);
  assert.equal(seedRecent.length, 3);
  assert.deepEqual(
    seedRecent.map((s) => s.id),
    SEED_SCHEMES.slice(0, 3).map((s) => s.id),
  );
});

test('matchesCitizenGroup filters Health, Students, Women, Farmers, Disability, and MSME accurately', () => {
  const health = SEED_SCHEMES.filter((s) => matchesCitizenGroup(s, 'health'));
  assert.ok(health.some((s) => s.id === 'ayushman-bharat-arogya-karnataka'));
  assert.ok(health.some((s) => s.id === 'niramaya-health-insurance'));
  assert.equal(getHighlightedDivisionForCitizenGroup('health'), 'Health');

  const students = SEED_SCHEMES.filter((s) => matchesCitizenGroup(s, 'students'));
  assert.ok(students.some((s) => s.id === 'post-matric-scholarship-ka'));

  const women = SEED_SCHEMES.filter((s) => matchesCitizenGroup(s, 'women'));
  assert.ok(women.some((s) => s.id === 'gruha-lakshmi'));

  const farmers = SEED_SCHEMES.filter((s) => matchesCitizenGroup(s, 'farmers'));
  assert.ok(farmers.some((s) => s.id === 'pm-kisan-income-support'));
  assert.ok(farmers.some((s) => s.id === 'karnataka-farmer-input-support'));

  const disability = SEED_SCHEMES.filter((s) =>
    matchesCitizenGroup(s, 'disability'),
  );
  assert.ok(disability.some((s) => s.id === 'karnataka-pwd-monthly-allowance'));
  assert.ok(disability.some((s) => s.id === 'niramaya-health-insurance'));

  const msme = SEED_SCHEMES.filter((s) => matchesCitizenGroup(s, 'msme'));
  assert.ok(msme.some((s) => s.id === 'karnataka-msme-enterprise-support'));
});

test('matchesSearchQuery and filterCatalogSchemes support multi-term keyword search plus level and group filters', () => {
  assert.equal(
    matchesSearchQuery(SEED_SCHEMES[0], 'ration card 2000'),
    true,
  );
  assert.equal(
    matchesSearchQuery(SEED_SCHEMES[0], 'tractor borewell'),
    false,
  );

  const combined = filterCatalogSchemes(SEED_SCHEMES, {
    division: 'ALL',
    level: 'central',
    citizenGroup: 'farmers',
    query: '6,000',
  });
  assert.deepEqual(
    combined.map((s) => s.id),
    ['pm-kisan-income-support'],
  );
});
