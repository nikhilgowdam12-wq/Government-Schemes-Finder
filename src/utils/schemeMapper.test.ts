import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapSupabaseSchemeRow,
  mapSupabaseSchemeRows,
  mapSupabaseSchemeRowsResilient,
} from './schemeMapper.ts';

test('mapSupabaseSchemeRow normalizes nullable fields, JSON strings, and canonical division names', () => {
  const mapped = mapSupabaseSchemeRow({
    id: 'test-msme',
    name: 'Test MSME Scheme',
    level: 'State',
    state: null,
    domain: 'MSME / Entrepreneurship',
    summary: null,
    official_url: 'https://karnataka.gov.in/msme',
    required_documents: '["Udyam Certificate", "PAN"]',
    criteria: JSON.stringify([
      {
        field: 'age',
        operator: 'gte',
        value: '18',
        clause_ref: 'Sec 1',
      },
    ]),
    translations: null,
  });

  assert.equal(mapped.id, 'test-msme');
  assert.equal(mapped.level, 'state');
  assert.equal(mapped.state, 'Karnataka');
  assert.equal(mapped.domain, 'MSME/Entrepreneurship');
  assert.deepEqual(mapped.required_documents, ['Udyam Certificate', 'PAN']);
  assert.equal(mapped.criteria.length, 1);
  assert.equal(mapped.criteria[0].value, 18);
  assert.deepEqual(mapped.translations, {});
});

test('mapSupabaseSchemeRows throws descriptive error on missing id/name or malformed JSON', () => {
  assert.throws(
    () => mapSupabaseSchemeRows([{ id: '', name: 'No ID' }]),
    /missing required "id" or "name"/,
  );
  assert.throws(
    () =>
      mapSupabaseSchemeRows([
        {
          id: 'bad-json',
          name: 'Bad JSON',
          criteria: '{not-valid-json',
        },
      ]),
    /Invalid JSON in "criteria" for scheme "bad-json"/,
  );
});

test('mapSupabaseSchemeRow normalizes object-shaped criteria, wrapped arrays, key-value maps, empty objects, and double-encoded JSON', () => {
  const keyValueCriteriaRow = mapSupabaseSchemeRow({
    id: 'krishi-bhagya-yojana',
    name: 'Krishi Bhagya Yojana',
    level: 'state',
    domain: 'Agriculture & Rural Development',
    required_documents: { documents: ['Aadhaar Card', 'RTC / Pahani'] },
    criteria: {
      state: 'Karnataka',
      occupation: ['farmer', 'cultivator'],
      land_acres: { gt: 0, lte: 10 },
      max_income: 300000,
    },
  });

  assert.equal(keyValueCriteriaRow.id, 'krishi-bhagya-yojana');
  assert.deepEqual(keyValueCriteriaRow.required_documents, ['Aadhaar Card', 'RTC / Pahani']);
  assert.equal(keyValueCriteriaRow.criteria.length, 5);
  assert.ok(
    keyValueCriteriaRow.criteria.some(
      (c) => c.field === 'state' && c.operator === 'eq' && c.value === 'Karnataka',
    ),
  );
  assert.ok(
    keyValueCriteriaRow.criteria.some(
      (c) => c.field === 'annual_income' && c.operator === 'lte' && c.value === 300000,
    ),
  );

  const wrappedAndDoubleEncoded = mapSupabaseSchemeRow({
    id: 'wrapped-scheme',
    name: 'Wrapped Scheme',
    criteria: JSON.stringify(
      JSON.stringify([
        { field: 'state', operator: 'eq', value: 'Karnataka' },
      ]),
    ),
    required_documents: {},
  });
  assert.equal(wrappedAndDoubleEncoded.criteria.length, 1);
  assert.deepEqual(wrappedAndDoubleEncoded.required_documents, []);

  const emptyObjectCriteria = mapSupabaseSchemeRow({
    id: 'empty-obj-scheme',
    name: 'Empty Criteria Object Scheme',
    criteria: {},
  });
  assert.deepEqual(emptyObjectCriteria.criteria, []);

  const singleCriterionObj = mapSupabaseSchemeRow({
    id: 'single-rule',
    name: 'Single Rule',
    criteria: { field: 'has_disability', operator: 'eq', value: true },
  });
  assert.equal(singleCriterionObj.criteria.length, 1);
  assert.equal(singleCriterionObj.criteria[0].field, 'has_disability');
});

test('mapSupabaseSchemeRowsResilient preserves valid schemes when another row is corrupt', () => {
  const { schemes, skippedErrors } = mapSupabaseSchemeRowsResilient([
    { id: 'krishi-bhagya-yojana', name: 'Krishi Bhagya Yojana', criteria: { state: 'Karnataka' } },
    { id: 'bad-row', name: 'Broken Row', criteria: '{invalid-json' },
    { id: 'valid-row', name: 'Valid Row', criteria: [] },
  ]);

  assert.equal(schemes.length, 2);
  assert.equal(schemes[0].id, 'krishi-bhagya-yojana');
  assert.equal(schemes[1].id, 'valid-row');
  assert.equal(skippedErrors.length, 1);
  assert.match(skippedErrors[0], /bad-row/);
});
