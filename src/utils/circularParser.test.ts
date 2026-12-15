import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafePublicHttpUrl,
  sanitizeExtractedScheme,
  slugifySchemeId,
  stripHtmlToText,
} from './circularParser.ts';

test('isSafePublicHttpUrl blocks loopback, private IPs, metadata endpoints, and non-http schemes', () => {
  assert.equal(isSafePublicHttpUrl('https://karnataka.gov.in/scheme.pdf'), true);
  assert.equal(isSafePublicHttpUrl('http://pmkisan.gov.in/circular'), true);
  assert.equal(isSafePublicHttpUrl('http://localhost:3000/api'), false);
  assert.equal(isSafePublicHttpUrl('http://127.0.0.1:8080/'), false);
  assert.equal(isSafePublicHttpUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafePublicHttpUrl('http://10.0.0.5/internal'), false);
  assert.equal(isSafePublicHttpUrl('http://192.168.1.1/admin'), false);
  assert.equal(isSafePublicHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafePublicHttpUrl('file:///etc/passwd'), false);
});

test('sanitizeExtractedScheme filters unsupported fields/operators and normalizes slug + translations', () => {
  const cleaned = sanitizeExtractedScheme({
    name: 'Karnataka Yuva Nidhi Scheme 2026!',
    level: 'state',
    state: 'Karnataka',
    domain: 'Education & Scholarships',
    summary: 'Monthly unemployment stipend for graduates.',
    official_url: 'javascript:alert(1)',
    required_documents: ['Degree Certificate', 'Aadhaar Card'],
    criteria: [
      {
        criterion_id: 'yn-state',
        field: 'state',
        operator: 'eq',
        value: 'Karnataka',
        clause_ref: 'GO SD-2024 §1',
      },
      {
        criterion_id: 'invalid-field',
        field: 'caste', // unsupported field must be dropped
        operator: 'eq',
        value: 'any',
        clause_ref: '§2',
      },
      {
        criterion_id: 'invalid-op',
        field: 'age',
        operator: 'regex', // unsupported operator must be dropped
        value: '18',
        clause_ref: '§3',
      },
      {
        criterion_id: 'yn-age',
        field: 'age',
        operator: 'gte',
        value: '21',
        clause_ref: 'GO SD-2024 §2',
      },
    ],
    translations: {
      kn: { name: 'ಯುವ ನಿಧಿ ಯೋಜನೆ', summary: 'ಪದವೀಧರರಿಗೆ ಮಾಸಿಕ ಭತ್ಯೆ.' },
      hi: { name: 'युवा निधि योजना', summary: 'स्नातकों के लिए मासिक भत्ता।' },
    },
  });

  assert.equal(cleaned.id, slugifySchemeId('Karnataka Yuva Nidhi Scheme 2026!'));
  assert.equal(cleaned.official_url, 'https://sevasindhu.karnataka.gov.in/');
  assert.equal(cleaned.criteria.length, 2);
  assert.equal(cleaned.criteria[1].value, 21);
  assert.equal(cleaned.translations.kn?.name, 'ಯುವ ನಿಧಿ ಯೋಜನೆ');
  assert.equal(cleaned.translations.hi?.name, 'युवा निधि योजना');
});

test('stripHtmlToText removes scripts, styles, and tags cleanly', () => {
  const text = stripHtmlToText(
    '<html><head><style>.a{color:red}</style><script>alert(1)</script></head><body><h1>Scheme Circular</h1><p>Income &amp; Age rules.</p></body></html>',
  );
  assert.equal(text, 'Scheme Circular Income & Age rules.');
});
