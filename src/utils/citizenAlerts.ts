import type {
  AlertLogChannel,
  CitizenPreferenceRecord,
  CitizenPreferencesInput,
  Language,
  Scheme,
  SchemeLevel,
  SchemeNotificationLogEntry,
} from '../types/scheme.ts';
import { slugifySchemeId } from './circularParser.ts';
import { sanitizeSchemeUpdatePayload } from './adminAuth.ts';
import { isValidEmailAddress } from './rag.ts';

export function canonicalizeDomainKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s*\/\s*/g, '/');
}

export function sanitizeCitizenPreferencesInput(
  raw: unknown,
  fallbackEmail = '',
): { preferences?: CitizenPreferencesInput; error?: string } {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    unknown
  >;

  const rawEmail =
    typeof b.email === 'string' && b.email.trim()
      ? b.email.trim().slice(0, 160)
      : fallbackEmail.trim().slice(0, 160);

  const emailEnabled = Boolean(b.email_enabled);

  if (rawEmail && !isValidEmailAddress(rawEmail)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (emailEnabled && !rawEmail) {
    return { error: 'An email address is required when Email Alerts are enabled.' };
  }

  const preferredLanguage: Language =
    b.preferred_language === 'kn' || b.preferred_language === 'hi'
      ? b.preferred_language
      : 'en';

  const domains: string[] = Array.isArray(b.domains)
    ? Array.from(
        new Set(
          b.domains
            .map((d) => (typeof d === 'string' ? d.trim() : ''))
            .filter(Boolean),
        ),
      ).slice(0, 30)
    : [];

  const levelsRaw: SchemeLevel[] = Array.isArray(b.levels)
    ? Array.from(
        new Set(
          b.levels
            .map((l) => (typeof l === 'string' ? l.trim().toLowerCase() : ''))
            .filter((l): l is SchemeLevel => l === 'state' || l === 'central'),
        ),
      )
    : ['state', 'central'];

  if (emailEnabled && levelsRaw.length === 0) {
    return {
      error: 'Select at least one scheme level (State or Central) to receive alerts.',
    };
  }

  return {
    preferences: {
      email: rawEmail,
      preferred_language: preferredLanguage,
      domains,
      levels: levelsRaw,
      email_enabled: emailEnabled,
    },
  };
}

export function matchesCitizenPreference(
  scheme: Pick<Scheme, 'domain' | 'level'>,
  pref: Pick<CitizenPreferenceRecord, 'domains' | 'levels'>,
): boolean {
  const levels = Array.isArray(pref.levels) ? pref.levels : [];
  if (!levels.includes(scheme.level)) {
    return false;
  }

  const domains = Array.isArray(pref.domains) ? pref.domains : [];
  if (domains.length === 0) {
    return true;
  }

  const schemeDomainKey = canonicalizeDomainKey(scheme.domain || '');
  return domains.some((d) => canonicalizeDomainKey(d) === schemeDomainKey);
}

export interface ExistingAlertLogKey {
  scheme_id: string;
  user_id: string;
  channel: AlertLogChannel;
}

export interface PlannedNotificationDispatch {
  user_id: string;
  scheme_id: string;
  channel: AlertLogChannel;
  recipient: string;
  preferred_language: Language;
}

export interface DispatchPlanResult {
  matchedSubscribers: number;
  planned: PlannedNotificationDispatch[];
  skippedDuplicates: number;
}

export function planNotificationDispatches(
  scheme: Pick<Scheme, 'id' | 'domain' | 'level'>,
  preferences: CitizenPreferenceRecord[],
  existingLogs: ExistingAlertLogKey[],
): DispatchPlanResult {
  const existingKeys = new Set(
    existingLogs.map((l) => `${l.scheme_id}::${l.user_id}::${l.channel}`),
  );

  let matchedSubscribers = 0;
  let skippedDuplicates = 0;
  const planned: PlannedNotificationDispatch[] = [];

  for (const pref of preferences) {
    if (!matchesCitizenPreference(scheme, pref)) continue;

    const wantsEmail = Boolean(pref.email_enabled) && isValidEmailAddress(pref.email);
    if (!wantsEmail) continue;

    matchedSubscribers += 1;

    const key = `${scheme.id}::${pref.user_id}::email`;
    if (existingKeys.has(key)) {
      skippedDuplicates += 1;
    } else {
      existingKeys.add(key);
      planned.push({
        user_id: pref.user_id,
        scheme_id: scheme.id,
        channel: 'email',
        recipient: pref.email.trim(),
        preferred_language: pref.preferred_language,
      });
    }
  }

  return { matchedSubscribers, planned, skippedDuplicates };
}

export function buildLocalizedAlertText(
  scheme: Scheme,
  language: Language,
): { subject: string; textBody: string } {
  const loc = language === 'en' ? undefined : scheme.translations?.[language];
  const name = loc?.name?.trim() || scheme.name;
  const summary = loc?.summary?.trim() || scheme.summary;

  if (language === 'kn') {
    const levelLabel = scheme.level === 'state' ? 'ರಾಜ್ಯ' : 'ಕೇಂದ್ರ';
    return {
      subject: `ಹೊಸ ಯೋಜನೆ ಎಚ್ಚರಿಕೆ: ${name}`,
      textBody: `${name} (${levelLabel} · ${scheme.domain})\n\n${summary}\n\nಅಧಿಕೃತ ಪೋರ್ಟಲ್: ${scheme.official_url}`,
    };
  }

  if (language === 'hi') {
    const levelLabel = scheme.level === 'state' ? 'राज्य' : 'केंद्रीय';
    return {
      subject: `नई योजना अलर्ट: ${name}`,
      textBody: `${name} (${levelLabel} · ${scheme.domain})\n\n${summary}\n\nआधिकारिक पोर्टल: ${scheme.official_url}`,
    };
  }

  const levelLabel = scheme.level === 'state' ? 'State' : 'Central';
  return {
    subject: `New Scheme Alert: ${name}`,
    textBody: `${name} (${levelLabel} · ${scheme.domain})\n\n${summary}\n\nOfficial Portal: ${scheme.official_url}`,
  };
}

export function sanitizeNewSchemePayload(
  rawBody: Record<string, unknown>,
): { scheme?: Scheme; error?: string } {
  const rawName = typeof rawBody.name === 'string' ? rawBody.name.trim() : '';
  if (!rawName) {
    return { error: 'Scheme name is required.' };
  }

  const rawId =
    typeof rawBody.id === 'string' && rawBody.id.trim()
      ? slugifySchemeId(rawBody.id.trim())
      : slugifySchemeId(rawName);

  const seedStub: Scheme = {
    id: rawId,
    name: rawName,
    level: rawBody.level === 'central' ? 'central' : 'state',
    state:
      typeof rawBody.state === 'string' && rawBody.state.trim()
        ? rawBody.state.trim()
        : rawBody.level === 'central'
          ? 'All'
          : 'Karnataka',
    domain:
      typeof rawBody.domain === 'string' && rawBody.domain.trim()
        ? rawBody.domain.trim()
        : 'Health',
    summary: '',
    official_url: '',
    required_documents: [],
    criteria: [],
    translations: {},
  };

  return sanitizeSchemeUpdatePayload(seedStub, rawBody);
}

export function isMissingColumnError(
  errorMessage: string | undefined | null,
  columnName?: string,
): boolean {
  if (!errorMessage) return false;
  const msg = errorMessage.toLowerCase();
  const isMissingColShape =
    (msg.includes('column') && msg.includes('does not exist')) ||
    (msg.includes('could not find') && msg.includes('column'));
  if (!isMissingColShape) return false;
  if (!columnName) return true;
  return msg.includes(columnName.toLowerCase());
}

export function extractMissingColumnName(
  errorMessage: string | undefined | null,
): string | null {
  if (!errorMessage) return null;

  const postgrestMatch = errorMessage.match(
    /could not find the ['"]([a-zA-Z0-9_]+)['"] column/i,
  );
  if (postgrestMatch?.[1]) {
    return postgrestMatch[1].toLowerCase();
  }

  const pgQuotedMatch = errorMessage.match(
    /column\s+["']([a-zA-Z0-9_]+)["']\s+of\s+relation/i,
  );
  if (pgQuotedMatch?.[1]) {
    return pgQuotedMatch[1].toLowerCase();
  }

  const pgDottedMatch = errorMessage.match(
    /column\s+(?:[a-zA-Z0-9_]+\.)?([a-zA-Z0-9_]+)\s+does not exist/i,
  );
  if (pgDottedMatch?.[1]) {
    return pgDottedMatch[1].toLowerCase();
  }

  return null;
}

export function omitOptionalRecordColumn(
  payload: Record<string, unknown>,
  columnName: string | null,
  requiredColumns: readonly string[] = ['scheme_id', 'user_id'],
): Record<string, unknown> | null {
  if (!columnName) return null;
  const target = columnName.toLowerCase();
  if (requiredColumns.some((req) => req.toLowerCase() === target)) {
    return null;
  }

  const matchingKey = Object.keys(payload).find(
    (k) => k.toLowerCase() === target,
  );
  if (!matchingKey) return null;

  const next = { ...payload };
  delete next[matchingKey];
  return next;
}

export function normalizeNotificationLogRow(
  row: Record<string, unknown>,
): SchemeNotificationLogEntry {
  const status =
    row.status === 'sent' ||
    row.status === 'failed' ||
    row.status === 'logged_provider_unconfigured'
      ? row.status
      : 'logged_provider_unconfigured';

  const timestampCandidate =
    (typeof row.created_at === 'string' && row.created_at) ||
    (typeof row.sent_at === 'string' && row.sent_at) ||
    (typeof row.dispatched_at === 'string' && row.dispatched_at) ||
    (typeof row.logged_at === 'string' && row.logged_at) ||
    (typeof row.updated_at === 'string' && row.updated_at) ||
    '';

  return {
    id:
      typeof row.id === 'string' && row.id
        ? row.id
        : typeof row.id === 'number' && Number.isFinite(row.id)
          ? String(row.id)
          : `${String(row.scheme_id ?? '')}::${String(row.user_id ?? '')}::email`,
    scheme_id:
      typeof row.scheme_id === 'string'
        ? row.scheme_id
        : row.scheme_id != null
          ? String(row.scheme_id)
          : '',
    user_id: typeof row.user_id === 'string' ? row.user_id : '',
    channel: 'email',
    recipient: typeof row.recipient === 'string' ? row.recipient : '',
    status,
    provider: typeof row.provider === 'string' ? row.provider : 'none',
    status_message:
      typeof row.status_message === 'string' ? row.status_message : '',
    created_at: timestampCandidate,
  };
}

export function sortNotificationLogsDesc(
  logs: SchemeNotificationLogEntry[],
): SchemeNotificationLogEntry[] {
  return [...logs].sort((a, b) => {
    const tA = a.created_at ? Date.parse(a.created_at) : 0;
    const tB = b.created_at ? Date.parse(b.created_at) : 0;
    const nA = Number.isFinite(tA) ? tA : 0;
    const nB = Number.isFinite(tB) ? tB : 0;
    return nB - nA;
  });
}

export function formatDispatchConfirmationMessage(params: {
  schemeName: string;
  domain: string;
  level: SchemeLevel;
  matchedSubscribers: number;
  dispatchedCount: number;
  skippedDuplicates: number;
  emailSent: number;
  emailConfigured: boolean;
}): string {
  const {
    schemeName,
    domain,
    level,
    matchedSubscribers,
    dispatchedCount,
    skippedDuplicates,
    emailSent,
    emailConfigured,
  } = params;

  if (matchedSubscribers === 0) {
    return `No matching email subscribers found for ${domain} (${level}).`;
  }

  if (dispatchedCount === 0 && skippedDuplicates > 0) {
    return `All ${skippedDuplicates} matching ${schemeName} alert(s) were already dispatched previously.`;
  }

  if (emailSent > 0) {
    return `Dispatched ${schemeName} alerts to matching subscribers (${emailSent} email${emailSent === 1 ? '' : 's'} sent).`;
  }

  if (!emailConfigured) {
    return `Dispatched ${schemeName} alerts to ${dispatchedCount} matching subscriber(s) (email delivery provider not yet configured).`;
  }

  return `Dispatched ${schemeName} alerts to matching subscribers.`;
}

