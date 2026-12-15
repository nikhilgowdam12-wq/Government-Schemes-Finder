import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadSavedSchemesFromStorage,
  mergeSavedSchemeIds,
  sanitizeSavedSchemeIds,
  SAVED_SCHEMES_STORAGE_KEY,
  saveSchemesToStorage,
  toggleSavedSchemeId,
} from './savedSchemes.ts';

test('toggleSavedSchemeId adds new schemes to the front and removes on second toggle', () => {
  const step1 = toggleSavedSchemeId([], 'gruha-lakshmi');
  assert.deepEqual(step1, ['gruha-lakshmi']);

  const step2 = toggleSavedSchemeId(step1, 'pm-kisan-income-support');
  assert.deepEqual(step2, ['pm-kisan-income-support', 'gruha-lakshmi']);

  const step3 = toggleSavedSchemeId(step2, 'gruha-lakshmi');
  assert.deepEqual(step3, ['pm-kisan-income-support']);
});

test('sanitizeSavedSchemeIds deduplicates, trims, and ignores invalid entries', () => {
  const sanitized = sanitizeSavedSchemeIds([
    '  gruha-lakshmi ',
    '',
    null,
    123,
    'gruha-lakshmi',
    'pm-kisan-income-support',
  ]);
  assert.deepEqual(sanitized, ['gruha-lakshmi', 'pm-kisan-income-support']);
});

test('mergeSavedSchemeIds preserves local and remote bookmarks without duplicates', () => {
  const merged = mergeSavedSchemeIds(
    ['gruha-lakshmi', 'ayushman-bharat-arogya-karnataka'],
    ['ayushman-bharat-arogya-karnataka', 'pm-kisan-income-support'],
  );
  assert.deepEqual(merged, [
    'gruha-lakshmi',
    'ayushman-bharat-arogya-karnataka',
    'pm-kisan-income-support',
  ]);
});

test('localStorage helpers save and restore saved scheme IDs cleanly', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  saveSchemesToStorage(['gruha-lakshmi', 'niramaya-health-insurance'], mockStorage);
  assert.ok(store.has(SAVED_SCHEMES_STORAGE_KEY));

  const restored = loadSavedSchemesFromStorage(mockStorage);
  assert.deepEqual(restored, ['gruha-lakshmi', 'niramaya-health-insurance']);
});
