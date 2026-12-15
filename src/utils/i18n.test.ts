import test from 'node:test';
import assert from 'node:assert/strict';
import type { Scheme } from '../types/scheme.ts';
import { SEED_SCHEMES } from '../data/seedSchemes.ts';
import {
  computeSchemeReadiness,
  getEffectiveSchemeDocuments,
  splitChecklistDocuments,
  toggleDocumentCheckedState,
} from './documentChecklist.ts';
import {
  formatLocaleDate,
  getLocalizedScheme,
  localizeClauseReference,
  localizeDivisionName,
  localizeDocumentLabel,
  localizeStateName,
  UI_TRANSLATIONS,
} from './i18n.ts';

test('KN_DICT provides complete Kannada translations for core navigation, evaluator, saved schemes, and print checklist keys', () => {
  const kn = UI_TRANSLATIONS.kn;
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.brandTitle));
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.backToDivisionsBtn));
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.navEligibility));
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.checkEligibilityBtn));
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.navSavedSchemes));
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.printViewTitle));
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.printNowActionBtn));
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.printCheckedDocsHeading));
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.printRemainingDocsHeading));
  assert.ok(/[\u0C80-\u0CFF]/.test(kn.officialPortalCta));

  assert.equal(kn.levelLabels.state, 'ರಾಜ್ಯ');
  assert.equal(kn.levelLabels.central, 'ಕೇಂದ್ರ');
  assert.equal(kn.verdictLabels.eligible, 'ಅರ್ಹರು');
  assert.equal(kn.verdictLabels.needs_more_info, 'ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ಅಗತ್ಯ');
  assert.equal(kn.verdictLabels.ineligible, 'ಅರ್ಹರಲ್ಲ');
  assert.equal(kn.criterionStatusLabels.passed, 'ಅರ್ಹ');
  assert.equal(kn.criterionStatusLabels.failed, 'ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ');
  assert.equal(kn.criterionStatusLabels.missing, 'ಮಾಹಿತಿ ಅಗತ್ಯ');
});

test('localizeStateName and localizeDivisionName handle Karnataka, All India, and division aliases cleanly', () => {
  const kn = UI_TRANSLATIONS.kn;
  assert.equal(localizeStateName('Karnataka', 'kn'), 'ಕರ್ನಾಟಕ');
  assert.equal(localizeStateName('All', 'kn'), 'ಅಖಿಲ ಭಾರತ');
  assert.equal(localizeStateName('All India', 'kn'), 'ಅಖಿಲ ಭಾರತ');
  assert.equal(localizeStateName('Tamil Nadu', 'kn'), 'Tamil Nadu');

  assert.equal(
    localizeDivisionName('MSME / Entrepreneurship', kn.divisionLabels),
    kn.divisionLabels['MSME/Entrepreneurship'],
  );
  assert.equal(
    localizeDivisionName('Health', kn.divisionLabels),
    kn.divisionLabels.Health,
  );
  assert.equal(
    localizeDivisionName('Custom Special Cell', kn.divisionLabels),
    'Custom Special Cell',
  );
});

test('localizeDocumentLabel and getEffectiveSchemeDocuments localize common documents while keeping canonical readiness keys invariant', () => {
  assert.equal(localizeDocumentLabel('Aadhaar Card', 'kn'), 'ಆಧಾರ್ ಕಾರ್ಡ್');
  assert.equal(
    localizeDocumentLabel('Ration Card (BPL / APL)', 'kn'),
    'ಪಡಿತರ ಚೀಟಿ (ಬಿಪಿಎಲ್ / ಎಪಿಎಲ್)',
  );
  assert.equal(
    localizeDocumentLabel('Income Certificate', 'kn'),
    'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ',
  );
  assert.equal(
    localizeDocumentLabel('Caste Certificate', 'kn'),
    'ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ',
  );
  assert.equal(
    localizeDocumentLabel('Bank Passbook (NPCI / Aadhaar-linked)', 'kn'),
    'ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್ (NPCI / ಆಧಾರ್-ಲಿಂಕ್)',
  );
  assert.equal(
    localizeDocumentLabel('Land Ownership Records (RTC / Pahani)', 'kn'),
    'ಭೂ ದಾಖಲೆಗಳು (RTC / ಪಹಣಿ)',
  );
  assert.equal(
    localizeDocumentLabel('Special Departmental Permit XYZ', 'kn'),
    'Special Departmental Permit XYZ',
  );

  // Untranslated farmer scheme with empty required_documents gets Kannada default docs
  const minimalFarmerScheme: Scheme = {
    id: 'test-farmer-no-docs',
    name: 'Karnataka Krishi Borewell Subsidy',
    level: 'state',
    state: 'Karnataka',
    domain: 'Agriculture & Rural Development',
    summary: 'Irrigation support for farmers.',
    official_url: 'https://raitamitra.karnataka.gov.in/',
    required_documents: [],
    criteria: [],
    translations: {},
  };

  const enDocs = getEffectiveSchemeDocuments(minimalFarmerScheme, [], 'en');
  const knDocs = getEffectiveSchemeDocuments(minimalFarmerScheme, [], 'kn');
  assert.equal(enDocs.length, knDocs.length);
  assert.ok(knDocs.includes('ಆಧಾರ್ ಕಾರ್ಡ್'));
  assert.ok(knDocs.includes('ಭೂ ದಾಖಲೆಗಳು (RTC / ಪಹಣಿ)'));

  // Checking Aadhaar in English stays checked in Kannada splitChecklistDocuments
  const readinessEn = computeSchemeReadiness(minimalFarmerScheme, {});
  const checked = toggleDocumentCheckedState({}, readinessEn.keys[0]);
  const splitKn = splitChecklistDocuments(minimalFarmerScheme, checked, [], 'kn');
  assert.equal(splitKn.readiness.ready, 1);
  assert.equal(splitKn.checkedDocsList[0].label, 'ಆಧಾರ್ ಕಾರ್ಡ್');
});

test('getLocalizedScheme translates known Supabase schemes cleanly without translations.kn and falls back gracefully on custom PDF schemes', () => {
  const knownUntranslated: Scheme = {
    id: 'mission-shakti',
    name: 'Mission Shakti (Integrated Women Empowerment Programme)',
    level: 'central',
    state: 'All',
    domain: 'Women & Child Welfare',
    summary: 'Safety and empowerment support for women.',
    official_url: 'https://wcd.nic.in/',
    required_documents: ['Aadhaar Card', 'Bank Passbook', 'Domicile Certificate'],
    criteria: [],
    translations: {},
  };

  const knKnown = getLocalizedScheme(knownUntranslated, 'kn');
  assert.ok(knKnown.name.includes('ಮಿಷನ್ ಶಕ್ತಿ'));
  assert.ok(/[\u0C80-\u0CFF]/.test(knKnown.summary));
  assert.deepEqual(knKnown.required_documents, [
    'ಆಧಾರ್ ಕಾರ್ಡ್',
    'ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್ / ಖಾತೆ ವಿವರಗಳು',
    'ನಿವಾಸ ದೃಢೀಕರಣ ಪತ್ರ',
  ]);

  const customIngestedPdf: Scheme = {
    id: 'ingested-2026-custom',
    name: 'District Pilot Aquaculture Solar Grant 2026',
    level: 'state',
    state: 'Karnataka',
    domain: 'Agriculture & Rural Development',
    summary: 'Pilot subsidy for solar aeration units.',
    official_url: 'https://karnataka.gov.in/',
    required_documents: ['Aadhaar Card', 'Solar Vendor Proforma Invoice'],
    criteria: [],
    translations: {},
  };

  const knCustom = getLocalizedScheme(customIngestedPdf, 'kn');
  // Unmapped custom title/summary falls back cleanly to original text without broken keys
  assert.equal(knCustom.name, customIngestedPdf.name);
  assert.equal(knCustom.summary, customIngestedPdf.summary);
  // Common doc translates, unknown custom doc falls back gracefully
  assert.deepEqual(knCustom.required_documents, [
    'ಆಧಾರ್ ಕಾರ್ಡ್',
    'Solar Vendor Proforma Invoice',
  ]);

  // All seed schemes have complete Kannada translations
  for (const seed of SEED_SCHEMES) {
    const loc = getLocalizedScheme(seed, 'kn');
    assert.ok(/[\u0C80-\u0CFF]/.test(loc.name), `Seed ${seed.id} name should be Kannada`);
    assert.ok(/[\u0C80-\u0CFF]/.test(loc.summary), `Seed ${seed.id} summary should be Kannada`);
  }
});

test('localizeClauseReference and formatLocaleDate handle policy clauses and dates cleanly', () => {
  assert.equal(
    localizeClauseReference('GO WCD-2023 §2.1 (Karnataka domicile)', 'kn'),
    'GO WCD-2023 §2.1 (ಕರ್ನಾಟಕ ನಿವಾಸಿ)',
  );
  assert.equal(
    localizeClauseReference('Custom GO §9.4 (Special Provision)', 'kn'),
    'Custom GO §9.4 (Special Provision)',
  );
  const formatted = formatLocaleDate('2026-01-15T09:00:00.000Z', 'kn');
  assert.ok(formatted && formatted.includes('2026'));
});
