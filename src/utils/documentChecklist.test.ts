import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_SCHEMES } from '../data/seedSchemes.ts';
import {
  computeSchemeReadiness,
  DOCUMENT_CHECKLIST_STORAGE_KEY,
  getCanonicalDocumentKey,
  loadCheckedDocumentsFromStorage,
  resetSchemeChecklistState,
  saveCheckedDocumentsToStorage,
  toggleDocumentCheckedState,
} from './documentChecklist.ts';

test('getCanonicalDocumentKey maps shared documents like Aadhaar, Ration Card, Income Certificate, Caste Certificate, and UDID consistently', () => {
  assert.equal(
    getCanonicalDocumentKey('Aadhaar Card'),
    getCanonicalDocumentKey('Aadhaar Card linked to bank account'),
  );
  assert.equal(
    getCanonicalDocumentKey('Aadhaar Card'),
    getCanonicalDocumentKey('Aadhaar Card of beneficiary'),
  );
  assert.equal(
    getCanonicalDocumentKey('Aadhaar Card'),
    getCanonicalDocumentKey('Aadhaar Card (e-KYC completed)'),
  );
  assert.notEqual(
    getCanonicalDocumentKey('Aadhaar Card'),
    getCanonicalDocumentKey('Husband Aadhaar Card (if applicable)'),
  );

  assert.equal(
    getCanonicalDocumentKey('BPL / APL / Antyodaya Ration Card'),
    getCanonicalDocumentKey('Ration Card (BPL / APL)'),
  );
  assert.equal(
    getCanonicalDocumentKey('UDID Card / Medical Disability Certificate (>= 40%)'),
    getCanonicalDocumentKey('UDID / National Trust Disability Certificate'),
  );
  assert.equal(
    getCanonicalDocumentKey('Income Certificate'),
    'doc:income-certificate',
  );
  assert.equal(
    getCanonicalDocumentKey('Caste Certificate'),
    'doc:caste-certificate',
  );
  assert.equal(
    getCanonicalDocumentKey('Caste & Income Certificate'),
    getCanonicalDocumentKey('Income & Caste Certificate'),
  );
  assert.equal(
    getCanonicalDocumentKey('Bank Details'),
    getCanonicalDocumentKey('Bank Account linked to Aadhaar'),
  );
  assert.equal(
    getCanonicalDocumentKey('Land Records / Sowing Declaration'),
    getCanonicalDocumentKey('Land Ownership Records (RTC / Pahani)'),
  );
});

test('checking a shared document marks it ready across all schemes sharing it', () => {
  const gruhaLakshmi = SEED_SCHEMES.find((s) => s.id === 'gruha-lakshmi')!;
  const abArk = SEED_SCHEMES.find(
    (s) => s.id === 'ayushman-bharat-arogya-karnataka',
  )!;

  // Check Aadhaar Card and Ration Card via Gruha Lakshmi
  let checked = toggleDocumentCheckedState({}, getCanonicalDocumentKey(gruhaLakshmi.required_documents[0]));
  checked = toggleDocumentCheckedState(
    checked,
    getCanonicalDocumentKey(gruhaLakshmi.required_documents[1]),
  );

  const gruhaReadiness = computeSchemeReadiness(gruhaLakshmi, checked);
  assert.equal(gruhaReadiness.ready, 2);
  assert.equal(gruhaReadiness.total, 4);
  assert.equal(gruhaReadiness.percentage, 50);
  assert.equal(gruhaReadiness.isReadyToApply, false);

  // AB-ArK automatically recognizes Aadhaar Card & Ration Card (2 of 3 ready)
  const abArkReadiness = computeSchemeReadiness(abArk, checked);
  assert.equal(abArkReadiness.ready, 2);
  assert.equal(abArkReadiness.total, 3);
  assert.equal(abArkReadiness.checkedIndices[0], true);
  assert.equal(abArkReadiness.checkedIndices[1], true);
  assert.equal(abArkReadiness.checkedIndices[2], false);

  // Checking AB-ArK 3rd doc brings it to 100% Ready to Apply
  checked = toggleDocumentCheckedState(
    checked,
    getCanonicalDocumentKey(abArk.required_documents[2]),
  );
  const abArkComplete = computeSchemeReadiness(abArk, checked);
  assert.equal(abArkComplete.ready, 3);
  assert.equal(abArkComplete.percentage, 100);
  assert.equal(abArkComplete.isReadyToApply, true);

  // Resetting AB-ArK clears AB-ArK checklist to 0
  const afterReset = resetSchemeChecklistState(checked, abArk);
  const abArkReset = computeSchemeReadiness(abArk, afterReset);
  assert.equal(abArkReset.ready, 0);
  assert.equal(abArkReset.isReadyToApply, false);
});

test('localStorage helpers save and restore checked document state cleanly', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  const state = {
    'doc:aadhaar-card': true,
    'doc:income-certificate': true,
  };
  saveCheckedDocumentsToStorage(state, mockStorage);
  assert.ok(store.has(DOCUMENT_CHECKLIST_STORAGE_KEY));

  const restored = loadCheckedDocumentsFromStorage(mockStorage);
  assert.deepEqual(restored, state);
});

import type { Scheme } from '../types/scheme.ts';
import {
  getEffectiveSchemeDocuments,
  splitChecklistDocuments,
} from './documentChecklist.ts';

test('getEffectiveSchemeDocuments provides contextual Karnataka/Central defaults when a scheme has no required_documents', () => {
  const farmerScheme: Scheme = {
    id: 'minimal-farmer-scheme',
    name: 'Karnataka Borewell & Farm Pond Subsidy',
    level: 'state',
    state: 'Karnataka',
    domain: 'Agriculture & Rural Development',
    summary: 'Irrigation support for small farmers.',
    official_url: 'https://raitamitra.karnataka.gov.in/',
    required_documents: [],
    criteria: [],
    translations: {},
  };

  const docs = getEffectiveSchemeDocuments(farmerScheme);
  assert.ok(docs.includes('Aadhaar Card'));
  assert.ok(docs.includes('Ration Card (BPL / APL)'));
  assert.ok(docs.includes('Income & Caste Certificate'));
  assert.ok(docs.includes('Bank Passbook (NPCI / Aadhaar-linked)'));
  assert.ok(docs.includes('Passport-size Photograph'));
  assert.ok(docs.includes('Land Ownership Records (RTC / Pahani)'));
});

test('splitChecklistDocuments separates ready vs remaining documents for printable summaries', () => {
  const abArk = SEED_SCHEMES.find(
    (s) => s.id === 'ayushman-bharat-arogya-karnataka',
  )!;
  const checked = {
    'doc:aadhaar-card': true,
    'doc:ration-card': true,
  };
  const split = splitChecklistDocuments(abArk, checked);
  assert.equal(split.readiness.ready, 2);
  assert.equal(split.readiness.total, 3);
  assert.equal(split.checkedDocsList.length, 2);
  assert.equal(split.remainingDocsList.length, 1);
  assert.equal(split.remainingDocsList[0].label, 'AB-ArK Health Card (e-KYC)');
});

