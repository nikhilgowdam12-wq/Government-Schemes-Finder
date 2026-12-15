import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAdminSessionToken,
  hashAdminPassword,
  sanitizeSchemeUpdatePayload,
  verifyAdminSessionToken,
  verifyHashedAdminPassword,
  verifyPlaintextConstantTime,
} from './adminAuth.ts';
import { SEED_SCHEMES } from '../data/seedSchemes.ts';

test('hashAdminPassword and verifyHashedAdminPassword verify matching passcodes only', () => {
  const hash = hashAdminPassword('VidhanaSecret#2026');
  assert.equal(verifyHashedAdminPassword('VidhanaSecret#2026', hash), true);
  assert.equal(verifyHashedAdminPassword('WrongPassword', hash), false);
  assert.equal(verifyHashedAdminPassword('', hash), false);
});

test('verifyPlaintextConstantTime compares env passcodes accurately', () => {
  assert.equal(verifyPlaintextConstantTime('secret-123', 'secret-123'), true);
  assert.equal(verifyPlaintextConstantTime('secret-124', 'secret-123'), false);
  assert.equal(verifyPlaintextConstantTime('', 'secret-123'), false);
});

test('createAdminSessionToken and verifyAdminSessionToken enforce signature and expiry', () => {
  const secret = 'test-signing-secret-key';
  const token = createAdminSessionToken(secret, 120);
  const now = Math.floor(Date.now() / 1000);

  const verified = verifyAdminSessionToken(token, secret, now);
  assert.ok(verified);
  assert.equal(verified?.role, 'admin');

  // Tampered token must fail
  const tampered = token.slice(0, -3) + 'xyz';
  assert.equal(verifyAdminSessionToken(tampered, secret, now), null);

  // Wrong secret must fail
  assert.equal(verifyAdminSessionToken(token, 'other-secret', now), null);

  // Expired token must fail
  assert.equal(verifyAdminSessionToken(token, secret, now + 500), null);
});

test('sanitizeSchemeUpdatePayload validates official_url and normalizes criteria', () => {
  const base = SEED_SCHEMES[0];

  const badUrl = sanitizeSchemeUpdatePayload(base, {
    official_url: 'javascript:alert(1)',
  });
  assert.ok(badUrl.error);

  const badCrit = sanitizeSchemeUpdatePayload(base, {
    criteria: [
      {
        field: 'unknown_field',
        operator: 'eq',
        value: 'x',
      },
    ],
  });
  assert.ok(badCrit.error);

  const updated = sanitizeSchemeUpdatePayload(base, {
    name: 'Gruha Lakshmi Updated',
    level: 'state',
    state: 'Karnataka',
    criteria: [
      {
        criterion_id: 'gl-age',
        field: 'age',
        operator: 'gte',
        value: '21',
        clause_ref: 'Updated GO §1',
      },
      {
        criterion_id: 'gl-occ',
        field: 'occupation',
        operator: 'in',
        value: 'homemaker, artisan',
        clause_ref: 'Updated GO §2',
      },
    ],
  });

  assert.equal(updated.error, undefined);
  assert.equal(updated.scheme?.name, 'Gruha Lakshmi Updated');
  assert.equal(updated.scheme?.criteria.length, 2);
  assert.equal(updated.scheme?.criteria[0].value, 21);
  assert.deepEqual(updated.scheme?.criteria[1].value, ['homemaker', 'artisan']);
});
