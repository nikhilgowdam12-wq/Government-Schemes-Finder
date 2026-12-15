import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import type {
  CriterionField,
  CriterionOperator,
  Scheme,
  SchemeCriterion,
  SchemeLevel,
} from '../types/scheme.ts';
import { isSafePublicHttpUrl } from './circularParser.ts';

const VALID_FIELDS = new Set<CriterionField>([
  'state',
  'age',
  'annual_income',
  'gender',
  'occupation',
  'land_acres',
  'is_student',
  'has_disability',
]);

const VALID_OPERATORS = new Set<CriterionOperator>([
  'eq',
  'ne',
  'in',
  'gt',
  'gte',
  'lt',
  'lte',
]);

export function verifyPlaintextConstantTime(
  provided: string,
  expected: string,
): boolean {
  if (!provided || !expected) return false;
  const a = createHash('sha256').update(provided, 'utf8').digest();
  const b = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(a, b);
}

export function hashAdminPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyHashedAdminPassword(
  password: string,
  storedHash: string,
): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  try {
    const keyBuf = Buffer.from(hexKey, 'hex');
    const derived = scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

export interface AdminTokenPayload {
  role: 'admin';
  iat: number;
  exp: number;
  jti: string;
}

export function createAdminSessionToken(
  secret: string,
  ttlSeconds = 8 * 60 * 60,
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminTokenPayload = {
    role: 'admin',
    iat: now,
    exp: now + ttlSeconds,
    jti: randomBytes(12).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  );
  const sig = createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): AdminTokenPayload | null {
  if (!token || !secret) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as AdminTokenPayload;
    if (
      parsed?.role !== 'admin' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= nowSeconds
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function normalizeCriterionValue(
  field: CriterionField,
  operator: CriterionOperator,
  raw: unknown,
): SchemeCriterion['value'] | null {
  if (operator === 'in') {
    const list = Array.isArray(raw)
      ? raw.map((v) => String(v).trim()).filter(Boolean)
      : typeof raw === 'string'
        ? raw
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
        : [];
    return list.length > 0 ? list : null;
  }

  if (field === 'age' || field === 'annual_income' || field === 'land_acres') {
    const num = Number(raw);
    return Number.isFinite(num) ? num : null;
  }

  if (field === 'is_student' || field === 'has_disability') {
    if (typeof raw === 'boolean') return raw;
    if (typeof raw === 'string') {
      const s = raw.trim().toLowerCase();
      if (s === 'true' || s === 'yes') return true;
      if (s === 'false' || s === 'no') return false;
    }
    return null;
  }

  const text = typeof raw === 'string' ? raw.trim() : String(raw ?? '').trim();
  return text ? text : null;
}

export function sanitizeSchemeUpdatePayload(
  existing: Scheme,
  body: Record<string, unknown>,
): { scheme?: Scheme; error?: string } {
  const name =
    typeof body.name === 'string' ? body.name.trim().slice(0, 200) : existing.name;
  if (!name) {
    return { error: 'Scheme name is required.' };
  }

  const level: SchemeLevel =
    body.level === 'central'
      ? 'central'
      : body.level === 'state'
        ? 'state'
        : existing.level;

  const state =
    typeof body.state === 'string' && body.state.trim()
      ? body.state.trim().slice(0, 80)
      : level === 'central'
        ? 'All'
        : 'Karnataka';

  const domain =
    typeof body.domain === 'string' && body.domain.trim()
      ? body.domain.trim().slice(0, 100)
      : existing.domain;

  const summary =
    typeof body.summary === 'string'
      ? body.summary.trim().slice(0, 1500)
      : existing.summary;
  if (!summary) {
    return { error: 'Scheme summary is required.' };
  }

  let official_url = existing.official_url;
  if (typeof body.official_url === 'string') {
    const trimmed = body.official_url.trim();
    if (!trimmed) {
      return { error: 'Official portal URL is required.' };
    }
    if (!isSafePublicHttpUrl(trimmed)) {
      return {
        error: 'Official portal URL must be a valid public http:// or https:// link.',
      };
    }
    official_url = trimmed;
  }

  const required_documents = Array.isArray(body.required_documents)
    ? body.required_documents
        .map((d) => String(d ?? '').trim())
        .filter(Boolean)
        .slice(0, 25)
    : existing.required_documents;

  let criteria: SchemeCriterion[] = existing.criteria;
  if (Array.isArray(body.criteria)) {
    const cleaned: SchemeCriterion[] = [];
    for (let i = 0; i < body.criteria.length; i++) {
      const item = body.criteria[i];
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const field = rec.field as CriterionField;
      const operator = rec.operator as CriterionOperator;
      if (!VALID_FIELDS.has(field) || !VALID_OPERATORS.has(operator)) {
        return {
          error: `Unsupported criterion field or operator at row ${i + 1}.`,
        };
      }
      const value = normalizeCriterionValue(field, operator, rec.value);
      if (value === null) {
        return {
          error: `Invalid criterion value for "${field}" at row ${i + 1}.`,
        };
      }
      const criterion_id =
        typeof rec.criterion_id === 'string' && rec.criterion_id.trim()
          ? rec.criterion_id.trim().slice(0, 64)
          : `${existing.id}-c${i + 1}`;
      const clause_ref =
        typeof rec.clause_ref === 'string' && rec.clause_ref.trim()
          ? rec.clause_ref.trim().slice(0, 180)
          : `Policy Clause ${i + 1}`;
      cleaned.push({
        criterion_id,
        field,
        operator,
        value,
        clause_ref,
      });
    }
    criteria = cleaned;
  }

  const translations: Scheme['translations'] = { ...(existing.translations || {}) };
  if (body.translations && typeof body.translations === 'object') {
    const tr = body.translations as Record<string, unknown>;
    for (const lang of ['kn', 'hi'] as const) {
      const block = tr[lang];
      if (block && typeof block === 'object') {
        const b = block as Record<string, unknown>;
        const tName = typeof b.name === 'string' ? b.name.trim() : '';
        const tSummary = typeof b.summary === 'string' ? b.summary.trim() : '';
        const tDocs = Array.isArray(b.required_documents)
          ? b.required_documents
              .map((d) => String(d ?? '').trim())
              .filter(Boolean)
          : translations[lang]?.required_documents ?? [];
        if (tName || tSummary || tDocs.length > 0) {
          translations[lang] = {
            name: tName || translations[lang]?.name || name,
            summary: tSummary || translations[lang]?.summary || summary,
            required_documents: tDocs,
          };
        }
      }
    }
  }

  return {
    scheme: {
      ...existing,
      name,
      level,
      state,
      domain,
      summary,
      official_url,
      required_documents,
      criteria,
      translations,
      updated_at: new Date().toISOString(),
    },
  };
}
