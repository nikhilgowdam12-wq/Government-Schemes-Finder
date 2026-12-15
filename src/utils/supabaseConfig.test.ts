import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSupabaseKey,
  parseValidSupabaseUrl,
} from './supabaseConfig.ts';

test('parseValidSupabaseUrl accepts valid http/https URLs and normalizes bare supabase host', () => {
  assert.equal(
    parseValidSupabaseUrl('https://abcdefghij.supabase.co'),
    'https://abcdefghij.supabase.co',
  );
  assert.equal(
    parseValidSupabaseUrl('  "https://abcdefghij.supabase.co/"  '),
    'https://abcdefghij.supabase.co',
  );
  assert.equal(
    parseValidSupabaseUrl('http://localhost:54321'),
    'http://localhost:54321',
  );
  assert.equal(
    parseValidSupabaseUrl('abcdefghij.supabase.co'),
    'https://abcdefghij.supabase.co',
  );
});

test('parseValidSupabaseUrl rejects placeholders, empty strings, and non-HTTP URLs cleanly', () => {
  assert.equal(parseValidSupabaseUrl(''), null);
  assert.equal(parseValidSupabaseUrl(undefined), null);
  assert.equal(parseValidSupabaseUrl('MY_SUPABASE_URL'), null);
  assert.equal(parseValidSupabaseUrl('"MY_SUPABASE_URL"'), null);
  assert.equal(parseValidSupabaseUrl('https://your-project.supabase.co'), null);
  assert.equal(parseValidSupabaseUrl('ftp://example.com'), null);
  assert.equal(parseValidSupabaseUrl('not a url'), null);
});

test('normalizeSupabaseKey strips quotes and rejects placeholder strings', () => {
  assert.equal(normalizeSupabaseKey('MY_SUPABASE_ANON_KEY'), '');
  assert.equal(normalizeSupabaseKey('  "eyJhbGciOiJIUzI1NiJ9.abc.def"  '), 'eyJhbGciOiJIUzI1NiJ9.abc.def');
});
