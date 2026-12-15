import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_SCHEMES } from '../data/seedSchemes.ts';
import type { SavedCitizenProfile } from '../types/scheme.ts';
import {
  buildRagPromptContext,
  findMatchingProfilesForScheme,
  isValidEmailAddress,
  retrieveRelevantSchemes,
} from './rag.ts';

test('retrieveRelevantSchemes ranks farmer schemes highest for farmer loan / documents queries', () => {
  const retrieved = retrieveRelevantSchemes(
    'What documents do I need for a farmer loan?',
    SEED_SCHEMES,
    3,
  );
  assert.equal(retrieved.length, 3);
  const topIds = retrieved.slice(0, 2).map((r) => r.scheme.id);
  assert.equal(
    topIds.includes('karnataka-farmer-input-support') ||
      topIds.includes('pm-kisan-income-support'),
    true,
  );
  assert.equal(retrieved[0].score > 0, true);
});

test('buildRagPromptContext includes scheme ID, documents, criteria, and official portal', () => {
  const retrieved = retrieveRelevantSchemes('Gruha Lakshmi', SEED_SCHEMES, 1);
  const context = buildRagPromptContext(retrieved, 'en');
  assert.equal(context.includes('[SCHEME ID: gruha-lakshmi]'), true);
  assert.equal(context.includes('Required Documents:'), true);
  assert.equal(context.includes('https://sevasindhugs.karnataka.gov.in/'), true);
});

test('findMatchingProfilesForScheme matches only opted-in eligible profiles', () => {
  const gruhaLakshmi = SEED_SCHEMES.find((s) => s.id === 'gruha-lakshmi')!;
  const profiles: SavedCitizenProfile[] = [
    {
      id: 'p-eligible-both',
      profile: {
        state: 'Karnataka',
        age: '30',
        annual_income: '150000',
        gender: 'female',
        occupation: 'homemaker',
        land_acres: '',
        is_student: 'false',
        has_disability: 'false',
      },
      email: 'asha@example.com',
      notifyEmail: true,
      notifyBrowser: true,
      language: 'en',
      updated_at: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'p-eligible-no-optin',
      profile: {
        state: 'Karnataka',
        age: '30',
        annual_income: '150000',
        gender: 'female',
        occupation: 'homemaker',
        land_acres: '',
        is_student: 'false',
        has_disability: 'false',
      },
      email: '',
      notifyEmail: false,
      notifyBrowser: false,
      language: 'en',
      updated_at: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'p-ineligible-male',
      profile: {
        state: 'Karnataka',
        age: '30',
        annual_income: '150000',
        gender: 'male',
        occupation: 'farmer',
        land_acres: '2',
        is_student: 'false',
        has_disability: 'false',
      },
      email: 'ravi@example.com',
      notifyEmail: true,
      notifyBrowser: false,
      language: 'en',
      updated_at: '2026-01-01T00:00:00.000Z',
    },
  ];

  const matches = findMatchingProfilesForScheme(gruhaLakshmi, profiles);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].profile.id, 'p-eligible-both');
  assert.equal(matches[0].channel, 'both');
});

test('isValidEmailAddress validates standard email syntax', () => {
  assert.equal(isValidEmailAddress('citizen@karnataka.gov.in'), true);
  assert.equal(isValidEmailAddress('invalid-email'), false);
  assert.equal(isValidEmailAddress(''), false);
});
