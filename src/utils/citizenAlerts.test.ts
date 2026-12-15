import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLocalizedAlertText,
  extractMissingColumnName,
  formatDispatchConfirmationMessage,
  isMissingColumnError,
  matchesCitizenPreference,
  normalizeNotificationLogRow,
  omitOptionalRecordColumn,
  planNotificationDispatches,
  sanitizeCitizenPreferencesInput,
  sanitizeNewSchemePayload,
  sortNotificationLogsDesc,
} from './citizenAlerts.ts';
import {
  formatCitizenOtpErrorMessage,
  hasSentWelcomeEmail,
  isOtpEmailDeliveryError,
  markWelcomeEmailSent,
  readWelcomeEmailSentMap,
  sanitizeCitizenErrorMessage,
  shouldSendWelcomeEmailOnOtpVerify,
  validateEmailOtpCode,
  WELCOME_EMAIL_STORAGE_KEY,
} from './otpValidation.ts';
import type { CitizenPreferenceRecord, Scheme } from '../types/scheme.ts';

const SAMPLE_SCHEME: Scheme = {
  id: 'ka-crop-relief',
  name: 'Karnataka Crop Relief Grant',
  level: 'state',
  state: 'Karnataka',
  domain: 'Agriculture & Rural Development',
  summary: 'Support grant for small farmers.',
  official_url: 'https://raitamitra.karnataka.gov.in/',
  required_documents: ['FRUITS ID', 'Aadhaar Card'],
  criteria: [],
  translations: {
    kn: {
      name: 'ಕರ್ನಾಟಕ ಬೆಳೆ ಪರಿಹಾರ ಅನುದಾನ',
      summary: 'ಸಣ್ಣ ರೈತರಿಗೆ ಸಹಾಯಧನ.',
    },
    hi: {
      name: 'कर्नाटक फसल राहत अनुदान',
      summary: 'छोटे किसानों के लिए सहायता अनुदान।',
    },
  },
};

test('sanitizeCitizenPreferencesInput validates email alerts and normalizes arrays without mobile fields', () => {
  const valid = sanitizeCitizenPreferencesInput(
    {
      email: 'asha@example.com',
      preferred_language: 'kn',
      domains: ['Health', 'Health', 'MSME/Entrepreneurship'],
      levels: ['state'],
      email_enabled: true,
    },
    'fallback@example.com',
  );
  assert.equal(valid.error, undefined);
  assert.equal(valid.preferences?.email, 'asha@example.com');
  assert.equal(valid.preferences?.preferred_language, 'kn');
  assert.equal(valid.preferences?.email_enabled, true);
  assert.deepEqual(valid.preferences?.domains, ['Health', 'MSME/Entrepreneurship']);
  assert.deepEqual(valid.preferences?.levels, ['state']);

  const invalidEmail = sanitizeCitizenPreferencesInput({
    email: 'not-an-email',
    email_enabled: true,
    levels: ['state'],
  });
  assert.match(invalidEmail.error ?? '', /valid email/i);

  const missingLevel = sanitizeCitizenPreferencesInput({
    email: 'asha@example.com',
    email_enabled: true,
    levels: [],
  });
  assert.match(missingLevel.error ?? '', /scheme level/i);
});

test('matchesCitizenPreference checks non-empty domains (or empty wildcard) and required levels', () => {
  assert.equal(
    matchesCitizenPreference(SAMPLE_SCHEME, {
      domains: [],
      levels: ['state', 'central'],
    }),
    true,
  );
  assert.equal(
    matchesCitizenPreference(SAMPLE_SCHEME, {
      domains: ['Agriculture & Rural Development'],
      levels: ['state'],
    }),
    true,
  );
  assert.equal(
    matchesCitizenPreference(
      { domain: 'MSME / Entrepreneurship', level: 'central' },
      { domains: ['MSME/Entrepreneurship'], levels: ['central'] },
    ),
    true,
  );
  assert.equal(
    matchesCitizenPreference(SAMPLE_SCHEME, {
      domains: ['Health'],
      levels: ['state'],
    }),
    false,
  );
  assert.equal(
    matchesCitizenPreference(SAMPLE_SCHEME, {
      domains: [],
      levels: ['central'],
    }),
    false,
  );
});

test('planNotificationDispatches plans email alerts for matching subscribers and skips duplicates by (scheme_id, user_id, email)', () => {
  const prefs: CitizenPreferenceRecord[] = [
    {
      user_id: 'u1',
      email: 'farmer1@example.com',
      preferred_language: 'kn',
      domains: ['Agriculture & Rural Development'],
      levels: ['state'],
      email_enabled: true,
      updated_at: '2026-12-08T00:00:00Z',
    },
    {
      user_id: 'u2',
      email: 'farmer2@example.com',
      preferred_language: 'en',
      domains: [],
      levels: ['state', 'central'],
      email_enabled: true,
      updated_at: '2026-12-08T00:00:00Z',
    },
    {
      user_id: 'u3',
      email: 'health@example.com',
      preferred_language: 'en',
      domains: ['Health'],
      levels: ['state', 'central'],
      email_enabled: true,
      updated_at: '2026-12-08T00:00:00Z',
    },
    {
      user_id: 'u4',
      email: 'paused@example.com',
      preferred_language: 'en',
      domains: [],
      levels: ['state'],
      email_enabled: false,
      updated_at: '2026-12-08T00:00:00Z',
    },
  ];

  const plan = planNotificationDispatches(SAMPLE_SCHEME, prefs, [
    { scheme_id: 'ka-crop-relief', user_id: 'u1', channel: 'email' },
  ]);

  assert.equal(plan.matchedSubscribers, 2);
  assert.equal(plan.skippedDuplicates, 1);
  assert.equal(plan.planned.length, 1);
  assert.equal(plan.planned[0]?.user_id, 'u2');
  assert.equal(plan.planned[0]?.channel, 'email');
  assert.equal(plan.planned[0]?.recipient, 'farmer2@example.com');
});

test('buildLocalizedAlertText selects Kannada and Hindi translations cleanly', () => {
  const kn = buildLocalizedAlertText(SAMPLE_SCHEME, 'kn');
  assert.match(kn.subject, /ಕರ್ನಾಟಕ ಬೆಳೆ ಪರಿಹಾರ ಅನುದಾನ/);
  const hi = buildLocalizedAlertText(SAMPLE_SCHEME, 'hi');
  assert.match(hi.subject, /कर्नाटक फसल राहत अनुदान/);
});

test('sanitizeNewSchemePayload validates required fields and builds clean slug', () => {
  const ok = sanitizeNewSchemePayload({
    name: 'Karnataka Yuva Shakti Grant',
    level: 'state',
    state: 'Karnataka',
    domain: 'Education & Scholarships',
    summary: 'Monthly stipend for graduating youth.',
    official_url: 'https://sevasindhu.karnataka.gov.in/',
    required_documents: ['Aadhaar Card'],
    criteria: [],
  });
  assert.equal(ok.error, undefined);
  assert.equal(ok.scheme?.id, 'karnataka-yuva-shakti-grant');
});

test('validateEmailOtpCode accepts 6 to 8 digits and rejects invalid tokens', () => {
  assert.deepEqual(validateEmailOtpCode(' 123456 '), { valid: true, token: '123456' });
  assert.deepEqual(validateEmailOtpCode('12345678'), { valid: true, token: '12345678' });
  assert.equal(validateEmailOtpCode('12345').valid, false);
  assert.equal(validateEmailOtpCode('123456789').valid, false);
  assert.equal(validateEmailOtpCode('12ab56').valid, false);
});

test('sanitizeCitizenErrorMessage hides internal database details and keeps friendly messages', () => {
  const fallback =
    'Unable to save your alert preferences right now. Please try again shortly.';
  assert.equal(
    sanitizeCitizenErrorMessage(
      "Supabase save failed (Could not find the 'mobile_number' column of 'citizen_preferences' in the schema cache); saved in session fallback. Ensure public.citizen_preferences is created via supabase/schema.sql.",
      fallback,
    ),
    fallback,
  );
  assert.equal(
    sanitizeCitizenErrorMessage(
      'relation "public.citizen_preferences" does not exist',
      fallback,
    ),
    fallback,
  );
  assert.equal(
    sanitizeCitizenErrorMessage('Please enter a valid email address.', fallback),
    'Please enter a valid email address.',
  );
  assert.equal(
    sanitizeCitizenErrorMessage('Error sending magic link email', fallback),
    fallback,
  );
});

test('isOtpEmailDeliveryError and formatCitizenOtpErrorMessage translate GoTrue SMTP/OTP errors cleanly', () => {
  assert.equal(isOtpEmailDeliveryError('Error sending magic link email'), true);
  assert.equal(isOtpEmailDeliveryError('Rate limit exceeded'), false);

  const sendMsg = formatCitizenOtpErrorMessage('Error sending magic link email', 'send');
  assert.doesNotMatch(sendMsg, /magic link|smtp|supabase/i);
  assert.match(sendMsg, /temporarily unavailable|try again/i);

  const rateMsg = formatCitizenOtpErrorMessage(
    'For security purposes, you can only request this after 45 seconds.',
    'send',
  );
  assert.match(rateMsg, /wait about a minute/i);

  const verifyMsg = formatCitizenOtpErrorMessage('Token has expired or is invalid', 'verify');
  assert.match(verifyMsg, /invalid or has expired/i);
});

test('isMissingColumnError detects Postgres and PostgREST missing created_at column errors', () => {
  assert.equal(
    isMissingColumnError(
      'column scheme_notifications_log.created_at does not exist',
      'created_at',
    ),
    true,
  );
  assert.equal(
    isMissingColumnError(
      "Could not find the 'created_at' column of 'scheme_notifications_log' in the schema cache",
      'created_at',
    ),
    true,
  );
  assert.equal(
    isMissingColumnError(
      'permission denied for table scheme_notifications_log',
      'created_at',
    ),
    false,
  );
});

test('normalizeNotificationLogRow and sortNotificationLogsDesc handle missing or alternate timestamp columns', () => {
  const rowA = normalizeNotificationLogRow({
    id: '1',
    scheme_id: 'gruha-lakshmi',
    user_id: 'u1',
    channel: 'email',
    status: 'sent',
    sent_at: '2026-12-08T10:00:00.000Z',
  });
  const rowB = normalizeNotificationLogRow({
    id: '2',
    scheme_id: 'pm-kisan',
    user_id: 'u1',
    channel: 'email',
    status: 'logged_provider_unconfigured',
    dispatched_at: '2026-12-09T12:00:00.000Z',
  });
  const rowC = normalizeNotificationLogRow({
    id: '3',
    scheme_id: 'niramaya',
    user_id: 'u1',
  });

  assert.equal(rowA.created_at, '2026-12-08T10:00:00.000Z');
  assert.equal(rowB.created_at, '2026-12-09T12:00:00.000Z');
  assert.equal(rowC.created_at, '');

  const sorted = sortNotificationLogsDesc([rowC, rowA, rowB]);
  assert.deepEqual(
    sorted.map((r) => r.id),
    ['2', '1', '3'],
  );
});

test('welcome_email_sent helpers trigger only once per user ID and skip returning logins', () => {
  const store = new Map<string, string>();
  const mockStorage: Pick<Storage, 'getItem' | 'setItem'> = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };

  const userA = { id: 'user-a-123', email: 'citizen.a@example.com' };
  const userB = { id: 'user-b-456', email: 'citizen.b@example.com' };

  assert.equal(shouldSendWelcomeEmailOnOtpVerify(userA, mockStorage), true);
  assert.equal(hasSentWelcomeEmail(userA.id, mockStorage), false);

  markWelcomeEmailSent(userA.id, mockStorage, '2026-12-12T10:00:00.000Z');
  assert.equal(hasSentWelcomeEmail(userA.id, mockStorage), true);
  assert.equal(shouldSendWelcomeEmailOnOtpVerify(userA, mockStorage), false);

  // Another user ID on the same browser should still receive the registration email
  assert.equal(shouldSendWelcomeEmailOnOtpVerify(userB, mockStorage), true);
  const parsed = readWelcomeEmailSentMap(mockStorage);
  assert.equal(parsed[userA.id], '2026-12-12T10:00:00.000Z');
  assert.ok(store.has(WELCOME_EMAIL_STORAGE_KEY));

  // Missing user ID or email never triggers
  assert.equal(shouldSendWelcomeEmailOnOtpVerify({ id: '', email: 'a@b.com' }, mockStorage), false);
  assert.equal(shouldSendWelcomeEmailOnOtpVerify({ id: 'u1', email: '' }, mockStorage), false);
  assert.equal(shouldSendWelcomeEmailOnOtpVerify(null, mockStorage), false);
});

test('extractMissingColumnName and omitOptionalRecordColumn handle missing provider and created_at schema drift', () => {
  assert.equal(
    extractMissingColumnName(
      "Could not find the 'provider' column of 'scheme_notifications_log' in the schema cache",
    ),
    'provider',
  );
  assert.equal(
    extractMissingColumnName('column scheme_notifications_log.created_at does not exist'),
    'created_at',
  );
  assert.equal(
    extractMissingColumnName('column "status_message" of relation "scheme_notifications_log" does not exist'),
    'status_message',
  );
  assert.equal(extractMissingColumnName('permission denied for table scheme_notifications_log'), null);

  const payload = {
    id: 'id-1',
    scheme_id: 'gruha-lakshmi',
    user_id: 'user-1',
    channel: 'email',
    provider: 'none',
    created_at: '2026-12-12T00:00:00.000Z',
  };

  const withoutProvider = omitOptionalRecordColumn(payload, 'provider');
  assert.ok(withoutProvider);
  assert.equal('provider' in withoutProvider, false);
  assert.equal(withoutProvider.scheme_id, 'gruha-lakshmi');

  // Required identity columns are never stripped
  assert.equal(omitOptionalRecordColumn(payload, 'scheme_id'), null);
  assert.equal(omitOptionalRecordColumn(payload, 'user_id'), null);
  // Unknown/already-absent column returns null to prevent infinite retry loops
  assert.equal(omitOptionalRecordColumn(withoutProvider, 'provider'), null);

  // Numeric bigint IDs returned by identity columns are converted cleanly to string IDs
  const bigintRow = normalizeNotificationLogRow({
    id: 42,
    scheme_id: 'gruha-lakshmi',
    user_id: 'user-1',
    status: 'sent',
  });
  assert.equal(bigintRow.id, '42');
  assert.equal(bigintRow.provider, 'none');
});

test('formatDispatchConfirmationMessage produces clean user-facing banners without raw database details', () => {
  const sentMsg = formatDispatchConfirmationMessage({
    schemeName: 'Mission Shakti',
    domain: 'Women & Child Welfare',
    level: 'central',
    matchedSubscribers: 2,
    dispatchedCount: 2,
    skippedDuplicates: 0,
    emailSent: 2,
    emailConfigured: true,
  });
  assert.match(sentMsg, /^Dispatched Mission Shakti alerts to matching subscribers/);
  assert.doesNotMatch(sentMsg, /scheme_notifications_log|postgres|bigint|column/i);

  const fallbackMsg = formatDispatchConfirmationMessage({
    schemeName: 'Mission Shakti',
    domain: 'Women & Child Welfare',
    level: 'central',
    matchedSubscribers: 1,
    dispatchedCount: 1,
    skippedDuplicates: 0,
    emailSent: 0,
    emailConfigured: true,
  });
  assert.equal(fallbackMsg, 'Dispatched Mission Shakti alerts to matching subscribers.');

  const noneMsg = formatDispatchConfirmationMessage({
    schemeName: 'Mission Shakti',
    domain: 'Women & Child Welfare',
    level: 'central',
    matchedSubscribers: 0,
    dispatchedCount: 0,
    skippedDuplicates: 0,
    emailSent: 0,
    emailConfigured: true,
  });
  assert.match(noneMsg, /No matching email subscribers/);
});




