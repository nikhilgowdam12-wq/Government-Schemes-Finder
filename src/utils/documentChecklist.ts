import type { Language, Scheme } from '../types/scheme.ts';
import { localizeDocumentLabel } from './schemeLocalization.ts';

export const DOCUMENT_CHECKLIST_STORAGE_KEY = 'vs_checked_documents_v1';

/**
 * Normalizes a document requirement string into a canonical key so that
 * commonly shared documents (e.g., Aadhaar Card, Ration Card, Income Certificate,
 * Caste Certificate, UDID, Bank Passbook, Land RTC) stay synchronized across schemes.
 */
export function getCanonicalDocumentKey(rawDoc: string): string {
  const normalized = rawDoc.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) return 'doc:empty';

  // Distinguish combined Caste & Income Certificate before individual checks
  if (
    /\bcaste\b/.test(normalized) &&
    /\bincome\b/.test(normalized)
  ) {
    return 'doc:caste-and-income-certificate';
  }

  // Applicant Aadhaar Card (exclude relative Aadhaar, PAN bundle, and bank account items)
  const isBankPrimary =
    /\b(?:aadhaar[-\s]*(?:linked|seeded)\s*bank|bank\s*(?:account|passbook))\b/.test(
      normalized,
    ) && !/^aadhaar\s*card\b/.test(normalized);
  if (
    /\baadhaar\b/.test(normalized) &&
    !isBankPrimary &&
    !/\bhusband\b|\bfather\b|\bmother\b|\bparent\b|\bpassbook\b|\bnpci\b|\bpan\b/.test(
      normalized,
    )
  ) {
    return 'doc:aadhaar-card';
  }

  // Ration Card (BPL / APL / Antyodaya)
  if (/\bration\s*card\b/.test(normalized)) {
    return 'doc:ration-card';
  }

  // UDID / Medical Disability Certificate
  if (/\budid\b|\bdisability\s*certificate\b/.test(normalized)) {
    return 'doc:udid-disability-certificate';
  }

  // Income Certificate
  if (/\bincome\s*certificate\b/.test(normalized)) {
    return 'doc:income-certificate';
  }

  // Caste Certificate
  if (/\bcaste\s*certificate\b/.test(normalized)) {
    return 'doc:caste-certificate';
  }

  // Bank Account / Passbook / Bank Details
  if (/\bbank\s*(?:account|passbook|details)\b/.test(normalized)) {
    return 'doc:bank-account';
  }

  // Land records (RTC / Pahani / Khata)
  if (/\b(?:rtc|pahani|khata|landholding|land\s*records?)\b/.test(normalized)) {
    return 'doc:land-record-rtc';
  }

  // Passport photograph
  if (/\bpassport\b.*\bphoto/.test(normalized)) {
    return 'doc:passport-photo';
  }

  // Udyam Registration
  if (/\budyam\b/.test(normalized)) {
    return 'doc:udyam-registration';
  }

  // Fallback unique slug preserving document specificity
  const slug = normalized
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `doc:item:${slug || 'unknown'}`;
}

export function getDefaultCommonDocumentsForScheme(scheme: Scheme): string[] {
  const baseDocs = [
    'Aadhaar Card',
    'Ration Card (BPL / APL)',
    'Income & Caste Certificate',
    'Bank Passbook (NPCI / Aadhaar-linked)',
    'Passport-size Photograph',
  ];
  const textBlob = `${scheme.domain} ${scheme.name} ${scheme.summary}`.toLowerCase();
  const hasLandCriterion = (scheme.criteria || []).some(
    (c) => c.field === 'land_acres',
  );
  if (
    hasLandCriterion ||
    /\b(agriculture|farmer|farmers|rural|crop|land|rtc|pahani|irrigation|borewell)\b/.test(
      textBlob,
    )
  ) {
    baseDocs.push('Land Ownership Records (RTC / Pahani)');
  }
  if (
    scheme.domain === 'Disability' ||
    (scheme.criteria || []).some((c) => c.field === 'has_disability')
  ) {
    baseDocs.push('UDID / Medical Disability Certificate');
  }
  return baseDocs;
}

export function getEffectiveSchemeDocuments(
  scheme: Scheme,
  localizedDocs?: string[],
  language: Language = 'en',
): string[] {
  const cleanLocalized = (localizedDocs || [])
    .map((d) => d.trim())
    .filter(Boolean);
  const rawDocs =
    cleanLocalized.length > 0
      ? cleanLocalized
      : (scheme.required_documents || []).map((d) => d.trim()).filter(Boolean);

  const effective =
    rawDocs.length > 0 ? rawDocs : getDefaultCommonDocumentsForScheme(scheme);

  if (language === 'en') {
    return effective;
  }
  return effective.map((doc) => localizeDocumentLabel(doc, language));
}

export function getSchemeDocumentKeys(scheme: Scheme): string[] {
  return getEffectiveSchemeDocuments(scheme).map((doc) =>
    getCanonicalDocumentKey(doc),
  );
}

export interface SchemeReadinessSummary {
  total: number;
  ready: number;
  percentage: number;
  isReadyToApply: boolean;
  checkedIndices: boolean[];
  keys: string[];
}

export interface ChecklistSplitItem {
  label: string;
  key: string;
}

export interface ChecklistSplitResult {
  docs: string[];
  readiness: SchemeReadinessSummary;
  checkedDocsList: ChecklistSplitItem[];
  remainingDocsList: ChecklistSplitItem[];
}

export function computeSchemeReadiness(
  scheme: Scheme,
  checkedDocs: Record<string, boolean>,
): SchemeReadinessSummary {
  const keys = getSchemeDocumentKeys(scheme);
  const checkedIndices = keys.map((key) => Boolean(checkedDocs[key]));
  const total = keys.length;
  const ready = checkedIndices.filter(Boolean).length;
  const percentage = total > 0 ? Math.round((ready / total) * 100) : 0;
  const isReadyToApply = total > 0 && ready === total;

  return {
    total,
    ready,
    percentage,
    isReadyToApply,
    checkedIndices,
    keys,
  };
}

export function splitChecklistDocuments(
  scheme: Scheme,
  checkedDocs: Record<string, boolean>,
  localizedDocs?: string[],
  language: Language = 'en',
): ChecklistSplitResult {
  const docs = getEffectiveSchemeDocuments(scheme, localizedDocs, language);
  const readiness = computeSchemeReadiness(scheme, checkedDocs);
  const checkedDocsList: ChecklistSplitItem[] = [];
  const remainingDocsList: ChecklistSplitItem[] = [];

  docs.forEach((label, idx) => {
    const key = readiness.keys[idx] ?? getCanonicalDocumentKey(label);
    const isChecked = Boolean(readiness.checkedIndices[idx]);
    if (isChecked) {
      checkedDocsList.push({ label, key });
    } else {
      remainingDocsList.push({ label, key });
    }
  });

  return {
    docs,
    readiness,
    checkedDocsList,
    remainingDocsList,
  };
}

export function loadCheckedDocumentsFromStorage(
  storage: Pick<Storage, 'getItem'> | null | undefined,
): Record<string, boolean> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(DOCUMENT_CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof k === 'string' && v === true) {
        clean[k] = true;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveCheckedDocumentsToStorage(
  checkedDocs: Record<string, boolean>,
  storage: Pick<Storage, 'setItem'> | null | undefined,
): void {
  if (!storage) return;
  try {
    const clean: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(checkedDocs)) {
      if (v === true) clean[k] = true;
    }
    storage.setItem(DOCUMENT_CHECKLIST_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota or restricted-iframe errors gracefully
  }
}

export function toggleDocumentCheckedState(
  prev: Record<string, boolean>,
  docKey: string,
): Record<string, boolean> {
  const next = { ...prev };
  if (next[docKey]) {
    delete next[docKey];
  } else {
    next[docKey] = true;
  }
  return next;
}

export function resetSchemeChecklistState(
  prev: Record<string, boolean>,
  scheme: Scheme,
): Record<string, boolean> {
  const next = { ...prev };
  for (const key of getSchemeDocumentKeys(scheme)) {
    delete next[key];
  }
  return next;
}
