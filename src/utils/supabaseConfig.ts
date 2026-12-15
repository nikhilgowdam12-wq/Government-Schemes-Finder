const PLACEHOLDER_VALUES = new Set([
  'my_supabase_url',
  'my_supabase_anon_key',
  'my_supabase_service_role_key',
  'your_supabase_url',
  'your-project.supabase.co',
  'https://your-project.supabase.co',
  'undefined',
  'null',
]);

function stripSurroundingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function parseValidSupabaseUrl(raw?: string): string | null {
  if (!raw) return null;
  let cleaned = stripSurroundingQuotes(raw);
  if (!cleaned) return null;

  const lower = cleaned.toLowerCase();
  if (PLACEHOLDER_VALUES.has(lower)) {
    return null;
  }

  // Convenience: if user pasted just `<project-ref>.supabase.co`, normalize to https://
  if (/^[a-z0-9-]+\.supabase\.(co|in|net)$/i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }

  if (!/^https?:\/\//i.test(cleaned)) {
    return null;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (!host || PLACEHOLDER_VALUES.has(host)) {
      return null;
    }
    if (host !== 'localhost' && !host.includes('.')) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function normalizeSupabaseKey(raw?: string): string {
  if (!raw) return '';
  const cleaned = stripSurroundingQuotes(raw);
  if (!cleaned || PLACEHOLDER_VALUES.has(cleaned.toLowerCase())) {
    return '';
  }
  return cleaned;
}
