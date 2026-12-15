import {
  SUPPORTED_CRITERION_FIELDS,
  SUPPORTED_CRITERION_OPERATORS,
  type CriterionField,
  type CriterionOperator,
  type CriterionValue,
  type Scheme,
  type SchemeCriterion,
  type SchemeLevel,
} from '../types/scheme.ts';

const ALLOWED_FIELDS = new Set<string>(SUPPORTED_CRITERION_FIELDS);
const ALLOWED_OPERATORS = new Set<string>(SUPPORTED_CRITERION_OPERATORS);

export function slugifySchemeId(name: string, fallbackPrefix = 'scheme'): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return base || `${fallbackPrefix}-${Date.now()}`;
}

export function isSafePublicHttpUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return false;
  }

  // Block IPv4 loopback, link-local (AWS/GCP metadata 169.254.169.254), and RFC1918 private ranges
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, aStr, bStr, cStr, dStr] = ipv4Match;
    const a = Number(aStr);
    const b = Number(bStr);
    const c = Number(cStr);
    const d = Number(dStr);
    if ([a, b, c, d].some((n) => n < 0 || n > 255)) return false;
    if (a === 127) return false;
    if (a === 10) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 169 && b === 254) return false;
    if (a === 0) return false;
  }

  // Block bracketed IPv6 private/loopback literals
  if (host.startsWith('[') && host.endsWith(']')) {
    const inner = host.slice(1, -1);
    if (
      inner === '::1' ||
      inner.startsWith('fc') ||
      inner.startsWith('fd') ||
      inner.startsWith('fe80')
    ) {
      return false;
    }
  }

  return true;
}

function coerceCriterionValue(
  field: CriterionField,
  operator: CriterionOperator,
  raw: unknown,
): CriterionValue | null {
  if (operator === 'in') {
    if (Array.isArray(raw)) {
      const cleaned = raw
        .map((v) => String(v).trim())
        .filter((v) => v.length > 0);
      return cleaned.length > 0 ? cleaned : null;
    }
    if (typeof raw === 'string' && raw.trim()) {
      const trimmed = raw.trim();
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          const parsedArr = JSON.parse(trimmed);
          if (Array.isArray(parsedArr)) {
            const cleaned = parsedArr
              .map((v) => String(v).trim())
              .filter((v) => v.length > 0);
            if (cleaned.length > 0) return cleaned;
          }
        } catch {
          // fall through to comma split
        }
      }
      const split = trimmed
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return split.length > 0 ? split : null;
    }
    return null;
  }

  if (field === 'age' || field === 'annual_income' || field === 'land_acres') {
    const n = typeof raw === 'number' ? raw : Number(String(raw ?? '').trim());
    return Number.isFinite(n) ? n : null;
  }

  if (field === 'is_student' || field === 'has_disability') {
    if (typeof raw === 'boolean') return raw;
    const lower = String(raw ?? '').trim().toLowerCase();
    if (lower === 'true' || lower === 'yes') return true;
    if (lower === 'false' || lower === 'no') return false;
    return null;
  }

  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim();
  }

  return null;
}

export function sanitizeExtractedScheme(
  raw: Record<string, unknown>,
  sourceUrl?: string,
): Scheme {
  const name =
    typeof raw.name === 'string' && raw.name.trim()
      ? raw.name.trim()
      : 'Extracted Government Welfare Scheme';

  const rawId =
    typeof raw.id === 'string' && raw.id.trim()
      ? slugifySchemeId(raw.id)
      : slugifySchemeId(name);

  const level: SchemeLevel =
    raw.level === 'central' || String(raw.level).toLowerCase() === 'central'
      ? 'central'
      : 'state';

  const state =
    typeof raw.state === 'string' && raw.state.trim()
      ? raw.state.trim()
      : level === 'central'
        ? 'All'
        : 'Karnataka';

  const domain =
    typeof raw.domain === 'string' && raw.domain.trim()
      ? raw.domain.trim()
      : 'Social Welfare';

  const summary =
    typeof raw.summary === 'string' && raw.summary.trim()
      ? raw.summary.trim()
      : 'Extracted from uploaded government circular.';

  const candidateUrl =
    typeof raw.official_url === 'string' && isSafePublicHttpUrl(raw.official_url)
      ? raw.official_url.trim()
      : sourceUrl && isSafePublicHttpUrl(sourceUrl)
        ? sourceUrl.trim()
        : 'https://sevasindhu.karnataka.gov.in/';

  const required_documents = Array.isArray(raw.required_documents)
    ? raw.required_documents
        .map((d) => String(d).trim())
        .filter((d) => d.length > 0)
    : [];

  const criteria: SchemeCriterion[] = [];
  if (Array.isArray(raw.criteria)) {
    raw.criteria.forEach((item, index) => {
      if (!item || typeof item !== 'object') return;
      const rec = item as Record<string, unknown>;
      const field = String(rec.field ?? '').trim();
      const operator = String(rec.operator ?? '').trim();
      if (!ALLOWED_FIELDS.has(field) || !ALLOWED_OPERATORS.has(operator)) {
        return;
      }
      const typedField = field as CriterionField;
      const typedOp = operator as CriterionOperator;
      const coerced = coerceCriterionValue(typedField, typedOp, rec.value);
      if (coerced === null) return;

      const criterion_id =
        typeof rec.criterion_id === 'string' && rec.criterion_id.trim()
          ? slugifySchemeId(rec.criterion_id)
          : `${rawId}-c${index + 1}`;
      const clause_ref =
        typeof rec.clause_ref === 'string' && rec.clause_ref.trim()
          ? rec.clause_ref.trim()
          : `Circular Clause ${index + 1}`;

      criteria.push({
        criterion_id,
        field: typedField,
        operator: typedOp,
        value: coerced,
        clause_ref,
      });
    });
  }

  const rawTranslations =
    raw.translations && typeof raw.translations === 'object'
      ? (raw.translations as Record<string, unknown>)
      : {};

  const normalizeLangBlock = (block: unknown) => {
    if (!block || typeof block !== 'object') return undefined;
    const b = block as Record<string, unknown>;
    const tName = typeof b.name === 'string' ? b.name.trim() : '';
    const tSummary = typeof b.summary === 'string' ? b.summary.trim() : '';
    const tDocs = Array.isArray(b.required_documents)
      ? b.required_documents.map((d) => String(d).trim()).filter(Boolean)
      : undefined;
    if (!tName && !tSummary && (!tDocs || tDocs.length === 0)) return undefined;
    return {
      ...(tName ? { name: tName } : {}),
      ...(tSummary ? { summary: tSummary } : {}),
      ...(tDocs && tDocs.length > 0 ? { required_documents: tDocs } : {}),
    };
  };

  const kn = normalizeLangBlock(rawTranslations.kn);
  const hi = normalizeLangBlock(rawTranslations.hi);

  return {
    id: rawId,
    name,
    level,
    state,
    domain,
    summary,
    official_url: candidateUrl,
    required_documents,
    criteria,
    translations: {
      ...(kn ? { kn } : {}),
      ...(hi ? { hi } : {}),
    },
    updated_at: new Date().toISOString(),
  };
}

export function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}
