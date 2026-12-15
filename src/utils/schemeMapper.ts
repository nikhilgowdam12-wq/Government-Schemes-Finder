import { STANDARD_DIVISIONS } from '../data/seedSchemes.ts';
import {
  SUPPORTED_CRITERION_FIELDS,
  SUPPORTED_CRITERION_OPERATORS,
  type CriterionField,
  type CriterionOperator,
  type CriterionValue,
  type Scheme,
  type SchemeCriterion,
  type SchemeLevel,
  type SchemeTranslation,
} from '../types/scheme.ts';

const VALID_FIELDS = new Set<string>(SUPPORTED_CRITERION_FIELDS);
const VALID_OPERATORS = new Set<string>(SUPPORTED_CRITERION_OPERATORS);

const CANONICAL_DIVISION_MAP = new Map<string, string>(
  STANDARD_DIVISIONS.map((d) => [d.toLowerCase().replace(/\s*\/\s*/g, '/'), d]),
);

function canonicalizeDomain(raw: unknown): string {
  if (typeof raw !== 'string') return 'General Welfare';
  const trimmed = raw.trim();
  if (!trimmed) return 'General Welfare';
  const normalizedKey = trimmed.toLowerCase().replace(/\s*\/\s*/g, '/');
  return CANONICAL_DIVISION_MAP.get(normalizedKey) ?? trimmed;
}

function parseJsonIfString(value: unknown, fieldName: string, rowId: string): unknown {
  let current: unknown = value;
  for (let depth = 0; depth < 3; depth++) {
    if (typeof current !== 'string') return current;
    const trimmed = current.trim();
    if (!trimmed) return null;
    try {
      current = JSON.parse(trimmed);
    } catch (err) {
      throw new Error(
        `Invalid JSON in "${fieldName}" for scheme "${rowId}": ${
          err instanceof Error ? err.message : 'parse error'
        }`,
      );
    }
  }
  return current;
}

function normalizeDocuments(raw: unknown, rowId: string): string[] {
  const parsed = parseJsonIfString(raw, 'required_documents', rowId);
  if (parsed === null || parsed === undefined) return [];
  if (Array.isArray(parsed)) {
    return parsed.map((d) => String(d ?? '').trim()).filter(Boolean);
  }
  if (typeof parsed === 'string') {
    const trimmed = parsed.trim();
    return trimmed ? [trimmed] : [];
  }
  if (typeof parsed === 'object') {
    const rec = parsed as Record<string, unknown>;
    for (const key of ['required_documents', 'documents', 'docs', 'items', 'list']) {
      if (Array.isArray(rec[key])) {
        return (rec[key] as unknown[]).map((d) => String(d ?? '').trim()).filter(Boolean);
      }
    }
    const vals = Object.values(rec)
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .map((v) => v.trim());
    return vals;
  }
  return [];
}

function normalizeCriterionValue(
  field: CriterionField,
  operator: CriterionOperator,
  raw: unknown,
): CriterionValue | null {
  if (operator === 'in') {
    const arr = Array.isArray(raw)
      ? raw.map((v) => String(v).trim()).filter(Boolean)
      : typeof raw === 'string'
        ? raw
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
        : [];
    return arr.length > 0 ? arr : null;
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

function coerceCriteriaObjectToItems(
  obj: Record<string, unknown>,
  rowId: string,
): unknown[] {
  // 1. Wrapped array under common container keys
  for (const key of ['criteria', 'rules', 'clauses', 'items', 'conditions', 'eligibility', 'requirements']) {
    if (Array.isArray(obj[key])) {
      return obj[key] as unknown[];
    }
  }

  // 2. Single criterion object: { field, operator, value }
  if (typeof obj.field === 'string' && typeof obj.operator === 'string') {
    return [obj];
  }

  // 3. Numeric-keyed object: { "0": {...}, "1": {...} }
  const keys = Object.keys(obj);
  if (keys.length > 0 && keys.every((k) => /^\d+$/.test(k))) {
    return Object.values(obj);
  }

  // 4. Key-value criteria map: e.g. { state: "Karnataka", occupation: "farmer", max_income: 200000 }
  const extracted: Array<Record<string, unknown>> = [];
  const pushRule = (field: CriterionField, operator: CriterionOperator, rawValue: unknown, clauseHint: string) => {
    extracted.push({
      criterion_id: `${rowId}-${field}-${operator}`,
      field,
      operator,
      value: rawValue,
      clause_ref: clauseHint,
    });
  };

  for (const [rawKey, rawVal] of Object.entries(obj)) {
    if (rawVal === null || rawVal === undefined) continue;
    const key = rawKey.trim().toLowerCase();

    if (key === 'min_age') {
      pushRule('age', 'gte', rawVal, 'Minimum age criterion');
      continue;
    }
    if (key === 'max_age') {
      pushRule('age', 'lte', rawVal, 'Maximum age criterion');
      continue;
    }
    if (key === 'max_income' || key === 'income_limit' || key === 'income') {
      pushRule('annual_income', 'lte', rawVal, 'Annual income limit');
      continue;
    }
    if (key === 'min_land' || key === 'min_land_acres') {
      pushRule('land_acres', 'gte', rawVal, 'Minimum landholding criterion');
      continue;
    }
    if (key === 'max_land' || key === 'max_land_acres') {
      pushRule('land_acres', 'lte', rawVal, 'Maximum landholding criterion');
      continue;
    }

    const mappedField = key === 'land' ? 'land_acres' : key;
    if (!VALID_FIELDS.has(mappedField)) continue;
    const field = mappedField as CriterionField;

    if (Array.isArray(rawVal)) {
      pushRule(field, 'in', rawVal, `${field} eligibility`);
    } else if (typeof rawVal === 'object') {
      const sub = rawVal as Record<string, unknown>;
      if (typeof sub.operator === 'string' && 'value' in sub) {
        pushRule(
          field,
          sub.operator as CriterionOperator,
          sub.value,
          typeof sub.clause_ref === 'string' ? sub.clause_ref : `${field} eligibility`,
        );
      } else {
        for (const [opKey, opVal] of Object.entries(sub)) {
          const normalizedOp =
            opKey === 'min' ? 'gte' : opKey === 'max' ? 'lte' : opKey;
          if (VALID_OPERATORS.has(normalizedOp)) {
            pushRule(field, normalizedOp as CriterionOperator, opVal, `${field} (${normalizedOp})`);
          }
        }
      }
    } else {
      const defaultOp: CriterionOperator =
        field === 'annual_income' ? 'lte' : 'eq';
      pushRule(field, defaultOp, rawVal, `${field} eligibility`);
    }
  }

  return extracted;
}

function normalizeCriteria(raw: unknown, rowId: string): SchemeCriterion[] {
  const parsed = parseJsonIfString(raw, 'criteria', rowId);
  if (parsed === null || parsed === undefined) return [];

  let rawItems: unknown[];
  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (typeof parsed === 'object') {
    rawItems = coerceCriteriaObjectToItems(parsed as Record<string, unknown>, rowId);
  } else {
    return [];
  }

  const result: SchemeCriterion[] = [];
  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const fieldRaw = typeof rec.field === 'string' ? rec.field.trim() : '';
    const opRaw = typeof rec.operator === 'string' ? rec.operator.trim() : '';
    if (!VALID_FIELDS.has(fieldRaw) || !VALID_OPERATORS.has(opRaw)) {
      continue;
    }
    const field = fieldRaw as CriterionField;
    const operator = opRaw as CriterionOperator;
    const value = normalizeCriterionValue(field, operator, rec.value);
    if (value === null) continue;

    result.push({
      criterion_id:
        typeof rec.criterion_id === 'string' && rec.criterion_id.trim()
          ? rec.criterion_id.trim()
          : `${rowId}-c${i + 1}`,
      field,
      operator,
      value,
      clause_ref:
        typeof rec.clause_ref === 'string' && rec.clause_ref.trim()
          ? rec.clause_ref.trim()
          : `Clause ${i + 1}`,
    });
  }
  return result;
}

function normalizeTranslations(
  raw: unknown,
  rowId: string,
): Scheme['translations'] {
  const parsed = parseJsonIfString(raw, 'translations', rowId);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const rec = parsed as Record<string, unknown>;
  const out: Scheme['translations'] = {};

  for (const lang of ['kn', 'hi'] as const) {
    const block = rec[lang];
    if (block && typeof block === 'object' && !Array.isArray(block)) {
      const b = block as Record<string, unknown>;
      const tEntry: Partial<SchemeTranslation> = {};
      if (typeof b.name === 'string' && b.name.trim()) {
        tEntry.name = b.name.trim();
      }
      if (typeof b.summary === 'string' && b.summary.trim()) {
        tEntry.summary = b.summary.trim();
      }
      if (Array.isArray(b.required_documents)) {
        tEntry.required_documents = b.required_documents
          .map((d) => String(d ?? '').trim())
          .filter(Boolean);
      }
      if (
        tEntry.name ||
        tEntry.summary ||
        (tEntry.required_documents && tEntry.required_documents.length > 0)
      ) {
        out[lang] = tEntry;
      }
    }
  }
  return out;
}

export function mapSupabaseSchemeRow(row: unknown, index = 0): Scheme {
  if (!row || typeof row !== 'object' || Array.isArray(row)) {
    throw new Error(`Row ${index + 1} is not an object.`);
  }
  const r = row as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id.trim() : '';
  const name = typeof r.name === 'string' ? r.name.trim() : '';
  if (!id || !name) {
    throw new Error(
      `Row ${index + 1} (${id || 'unknown'}) is missing required "id" or "name".`,
    );
  }

  const levelRaw = typeof r.level === 'string' ? r.level.trim().toLowerCase() : '';
  const level: SchemeLevel = levelRaw === 'central' ? 'central' : 'state';
  const state =
    typeof r.state === 'string' && r.state.trim()
      ? r.state.trim()
      : level === 'central'
        ? 'All'
        : 'Karnataka';

  return {
    id,
    name,
    level,
    state,
    domain: canonicalizeDomain(r.domain),
    summary: typeof r.summary === 'string' ? r.summary.trim() : '',
    official_url: typeof r.official_url === 'string' ? r.official_url.trim() : '',
    required_documents: normalizeDocuments(r.required_documents, id),
    criteria: normalizeCriteria(r.criteria, id),
    translations: normalizeTranslations(r.translations, id),
    updated_at:
      typeof r.updated_at === 'string' && r.updated_at.trim()
        ? r.updated_at.trim()
        : undefined,
  };
}

export function mapSupabaseSchemeRows(rows: unknown[]): Scheme[] {
  return rows.map((row, idx) => mapSupabaseSchemeRow(row, idx));
}

export function mapSupabaseSchemeRowsResilient(rows: unknown[]): {
  schemes: Scheme[];
  skippedErrors: string[];
} {
  const schemes: Scheme[] = [];
  const skippedErrors: string[] = [];

  for (let i = 0; i < rows.length; i++) {
    try {
      schemes.push(mapSupabaseSchemeRow(rows[i], i));
    } catch (err) {
      skippedErrors.push(err instanceof Error ? err.message : `Row ${i + 1} invalid`);
    }
  }

  return { schemes, skippedErrors };
}
