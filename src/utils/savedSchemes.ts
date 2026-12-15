export const SAVED_SCHEMES_STORAGE_KEY = 'vs_saved_schemes_v1';

const MAX_SAVED_SCHEMES = 100;
const MAX_SCHEME_ID_LENGTH = 160;

export function sanitizeSavedSchemeIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > MAX_SCHEME_ID_LENGTH) continue;
    if (seen.has(trimmed)) continue;
    seen.add(trimmed);
    cleaned.push(trimmed);
    if (cleaned.length >= MAX_SAVED_SCHEMES) break;
  }
  return cleaned;
}

export function loadSavedSchemesFromStorage(
  storage: Pick<Storage, 'getItem'> | null | undefined,
): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SAVED_SCHEMES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return sanitizeSavedSchemeIds(parsed);
  } catch {
    return [];
  }
}

export function saveSchemesToStorage(
  schemeIds: string[],
  storage: Pick<Storage, 'setItem'> | null | undefined,
): void {
  if (!storage) return;
  try {
    const clean = sanitizeSavedSchemeIds(schemeIds);
    storage.setItem(SAVED_SCHEMES_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore storage quota or restricted-iframe errors gracefully
  }
}

export function toggleSavedSchemeId(
  prevIds: string[],
  schemeId: string,
): string[] {
  const cleanId = schemeId.trim();
  if (!cleanId) return prevIds;
  const cleanPrev = sanitizeSavedSchemeIds(prevIds);
  if (cleanPrev.includes(cleanId)) {
    return cleanPrev.filter((id) => id !== cleanId);
  }
  return sanitizeSavedSchemeIds([cleanId, ...cleanPrev]);
}

export function mergeSavedSchemeIds(
  localIds: string[],
  remoteIds: string[],
): string[] {
  return sanitizeSavedSchemeIds([...localIds, ...remoteIds]);
}
