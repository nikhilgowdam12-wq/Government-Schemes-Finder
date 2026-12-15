import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectCitizenAuthMethod,
  extractBasicProfileFromUser,
  extractFullNameFromUser,
  formatCitizenOAuthErrorMessage,
  formatCitizenSignedInHeaderLabel,
  isIgnorableProfilesSyncError,
} from './citizenProfileSync.ts';

test('extractBasicProfileFromUser extracts Google OAuth metadata cleanly', () => {
  const oauthUser = {
    id: 'user-oauth-123',
    email: 'asha.devi@example.com',
    app_metadata: { provider: 'google', providers: ['google'] },
    user_metadata: {
      full_name: '  Asha   Devi  ',
      name: 'Asha Devi',
    },
  };

  const profile = extractBasicProfileFromUser(oauthUser);
  assert.deepEqual(profile, {
    id: 'user-oauth-123',
    email: 'asha.devi@example.com',
    full_name: 'Asha Devi',
  });
  assert.equal(detectCitizenAuthMethod(oauthUser), 'google');
});

test('extractBasicProfileFromUser handles OTP users without full_name and identity fallbacks', () => {
  const otpUser = {
    id: 'user-otp-456',
    email: 'ravi.kumar@karnataka.in',
    app_metadata: { provider: 'email' },
    user_metadata: {},
  };

  assert.deepEqual(extractBasicProfileFromUser(otpUser), {
    id: 'user-otp-456',
    email: 'ravi.kumar@karnataka.in',
    full_name: null,
  });
  assert.equal(detectCitizenAuthMethod(otpUser), 'otp');

  const identityFallbackUser = {
    id: 'user-id-789',
    email: null,
    user_metadata: { given_name: 'Kiran', family_name: 'Rao' },
    identities: [
      {
        provider: 'google',
        identity_data: {
          email: 'kiran.rao@gmail.com',
        },
      },
    ],
  };

  assert.deepEqual(extractBasicProfileFromUser(identityFallbackUser), {
    id: 'user-id-789',
    email: 'kiran.rao@gmail.com',
    full_name: 'Kiran Rao',
  });
  assert.equal(detectCitizenAuthMethod(identityFallbackUser), 'google');
  assert.equal(extractFullNameFromUser(null), null);
  assert.equal(extractBasicProfileFromUser({ id: '   ' }), null);
});

test('isIgnorableProfilesSyncError recognizes missing public.profiles table and RLS errors', () => {
  assert.equal(
    isIgnorableProfilesSyncError({
      code: 'PGRST205',
      message: "Could not find the table 'public.profiles' in the schema cache",
    }),
    true,
  );
  assert.equal(
    isIgnorableProfilesSyncError({
      code: '42P01',
      message: 'relation "public.profiles" does not exist',
    }),
    true,
  );
  assert.equal(
    isIgnorableProfilesSyncError(new Error('new row violates row-level security policy')),
    true,
  );
  assert.equal(
    isIgnorableProfilesSyncError(new Error('network socket timeout')),
    false,
  );
});

test('formatCitizenSignedInHeaderLabel and OAuth error localization work cleanly', () => {
  const badge = formatCitizenSignedInHeaderLabel('citizen@example.com', 'Active');
  assert.deepEqual(badge, {
    stateLabel: 'Active',
    identifier: 'citizen@example.com',
  });

  const knMsg = formatCitizenOAuthErrorMessage(
    { message: 'Unsupported provider: provider is not enabled' },
    'kn',
  );
  assert.ok(knMsg.includes('Google'));
  assert.ok(/[\u0C80-\u0CFF]/.test(knMsg));
});
