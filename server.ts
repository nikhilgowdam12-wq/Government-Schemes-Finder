import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { GoogleGenAI, Type } from '@google/genai';
import { extractText, getDocumentProxy } from 'unpdf';
import { SEED_SCHEMES } from './src/data/seedSchemes.ts';
import { evaluateAllSchemes, normalizeProfile } from './src/utils/evaluator.ts';
import {
  isSafePublicHttpUrl,
  sanitizeExtractedScheme,
  stripHtmlToText,
} from './src/utils/circularParser.ts';
import {
  buildRagPromptContext,
  findMatchingProfilesForScheme,
  isValidEmailAddress,
  retrieveRelevantSchemes,
} from './src/utils/rag.ts';
import {
  createAdminSessionToken,
  hashAdminPassword,
  sanitizeSchemeUpdatePayload,
  verifyAdminSessionToken,
  verifyHashedAdminPassword,
  verifyPlaintextConstantTime,
} from './src/utils/adminAuth.ts';
import {
  normalizeSupabaseKey,
  parseValidSupabaseUrl,
} from './src/utils/supabaseConfig.ts';
import { mapSupabaseSchemeRowsResilient } from './src/utils/schemeMapper.ts';
import {
  buildLocalizedAlertText,
  extractMissingColumnName,
  formatDispatchConfirmationMessage,
  isMissingColumnError,
  normalizeNotificationLogRow,
  omitOptionalRecordColumn,
  planNotificationDispatches,
  sanitizeCitizenPreferencesInput,
  sanitizeNewSchemePayload,
  sortNotificationLogsDesc,
  type ExistingAlertLogKey,
} from './src/utils/citizenAlerts.ts';
import { sanitizeSavedSchemeIds } from './src/utils/savedSchemes.ts';
import {
  extractBasicProfileFromUser,
  isIgnorableProfilesSyncError,
  type SupabaseUserLike,
} from './src/utils/citizenProfileSync.ts';
import type {
  CitizenPreferenceRecord,
  CitizenProfileInput,
  Language,
  NotificationDispatchSummary,
  RagCitation,
  SavedCitizenProfile,
  Scheme,
  SchemeLevel,
  SchemeNotification,
  SchemeNotificationLogEntry,
} from './src/types/scheme.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const rawSupabaseUrl = process.env.SUPABASE_URL?.trim() || '';
const supabaseUrl = parseValidSupabaseUrl(rawSupabaseUrl);
const supabaseAnonKey = normalizeSupabaseKey(process.env.SUPABASE_ANON_KEY);
const supabaseServiceRoleKey = normalizeSupabaseKey(
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

if (rawSupabaseUrl && !supabaseUrl) {
  console.warn(
    'SUPABASE_URL is not a valid http:// or https:// URL; falling back to local seed catalog.',
  );
}

function createSafeSupabaseClient(
  url: string | null,
  key: string,
): SupabaseClient | null {
  if (!url || !key) return null;
  try {
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } catch (err) {
    console.warn(
      'Supabase client initialization failed; using local seed catalog:',
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}

const supabaseKey = supabaseAnonKey || supabaseServiceRoleKey;
const supabaseAdminKey = supabaseServiceRoleKey || supabaseAnonKey;

const supabase: SupabaseClient | null = createSafeSupabaseClient(
  supabaseUrl,
  supabaseKey,
);

const supabaseAdmin: SupabaseClient | null = createSafeSupabaseClient(
  supabaseUrl,
  supabaseAdminKey,
);

const supabaseConfigured = Boolean(supabase);
const serviceRoleConfigured = Boolean(
  supabaseAdmin && supabaseUrl && supabaseServiceRoleKey,
);

// In-memory session signing key fallback when SESSION_SECRET env var is unset
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET?.trim() || randomBytes(32).toString('hex');
const revokedTokenJtis = new Set<string>();
let fallbackClaimedAdminHash: string | null = null;

// In-memory runtime catalog initialized from SEED_SCHEMES for zero-config fallback mode
const fallbackCatalog: Scheme[] = SEED_SCHEMES.map((s) => ({ ...s }));
const fallbackProfiles = new Map<string, SavedCitizenProfile>();
const fallbackNotifications: SchemeNotification[] = [];
const fallbackCitizenPreferences = new Map<string, CitizenPreferenceRecord>();
const fallbackSavedSchemes = new Map<string, string[]>();
const fallbackNotificationsLog: SchemeNotificationLogEntry[] = [];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getEmailProviderConfig(): {
  provider: 'resend' | 'sendgrid' | 'none';
  apiKey: string;
  from: string;
} {
  const resendKey = process.env.RESEND_API_KEY?.trim() || '';
  const sendgridKey = process.env.SENDGRID_API_KEY?.trim() || '';
  const from =
    process.env.EMAIL_FROM?.trim() || 'Vidhana Soudha Alerts <onboarding@resend.dev>';
  if (resendKey) {
    return { provider: 'resend', apiKey: resendKey, from };
  }
  if (sendgridKey) {
    return { provider: 'sendgrid', apiKey: sendgridKey, from };
  }
  return { provider: 'none', apiKey: '', from };
}

async function sendEmailViaProvider(params: {
  to: string;
  subject: string;
  text: string;
}): Promise<{
  status: 'sent' | 'logged_provider_unconfigured' | 'failed';
  provider: string;
  statusMessage: string;
}> {
  const cfg = getEmailProviderConfig();
  if (cfg.provider === 'none') {
    return {
      status: 'logged_provider_unconfigured',
      provider: 'none',
      statusMessage:
        'Logged in scheme_notifications_log; email not sent because RESEND_API_KEY / SENDGRID_API_KEY is not configured.',
    };
  }

  try {
    if (cfg.provider === 'resend') {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: cfg.from,
          to: [params.to],
          subject: params.subject,
          text: params.text,
        }),
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        return {
          status: 'failed',
          provider: 'resend',
          statusMessage: `Resend API error (${res.status}): ${errBody.slice(0, 160) || 'delivery failed'}`,
        };
      }
      return {
        status: 'sent',
        provider: 'resend',
        statusMessage: 'Email notification sent via Resend.',
      };
    }

    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: params.to }] }],
        from: { email: cfg.from.includes('<') ? cfg.from.replace(/.*<([^>]+)>.*/, '$1') : cfg.from },
        subject: params.subject,
        content: [{ type: 'text/plain', value: params.text }],
      }),
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      return {
        status: 'failed',
        provider: 'sendgrid',
        statusMessage: `SendGrid API error (${res.status}): ${errBody.slice(0, 160) || 'delivery failed'}`,
      };
    }
    return {
      status: 'sent',
      provider: 'sendgrid',
      statusMessage: 'Email notification sent via SendGrid.',
    };
  } catch (err) {
    return {
      status: 'failed',
      provider: cfg.provider,
      statusMessage: `Email dispatch error: ${err instanceof Error ? err.message : 'network failure'}`,
    };
  }
}

async function verifyCitizenUser(req: express.Request): Promise<{
  user: { id: string; email: string; full_name: string | null } | null;
  token: string;
  error?: string;
}> {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      user: null,
      token: '',
      error: 'Citizen sign-in required. Please sign in via Citizen Alerts / Login.',
    };
  }
  const authClient = supabaseAdmin ?? supabase;
  if (!authClient) {
    console.error('[CitizenAuth] Auth client unavailable: Supabase credentials missing.');
    return {
      user: null,
      token,
      error: 'Citizen sign-in is temporarily unavailable. Please try again shortly.',
    };
  }

  try {
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data?.user) {
      if (error) {
        console.error('[CitizenAuth] Session verification failed:', error.message);
      }
      return {
        user: null,
        token,
        error: 'Your session has expired or could not be verified. Please sign in again.',
      };
    }
    const extracted = extractBasicProfileFromUser(data.user as SupabaseUserLike);
    return {
      user: {
        id: data.user.id,
        email: extracted?.email || data.user.email || '',
        full_name: extracted?.full_name ?? null,
      },
      token,
    };
  } catch (err) {
    console.error(
      '[CitizenAuth] Unexpected verification error:',
      err instanceof Error ? err.message : err,
    );
    return {
      user: null,
      token,
      error: 'Unable to verify your sign-in session right now. Please try again shortly.',
    };
  }
}

function getCitizenDbClient(accessToken: string): SupabaseClient | null {
  if (serviceRoleConfigured && supabaseAdmin) {
    return supabaseAdmin;
  }
  if (!supabaseUrl || !supabaseAnonKey || !accessToken) return null;
  try {
    return createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    });
  } catch {
    return null;
  }
}

function normalizePreferenceRow(
  row: Record<string, unknown>,
  fallbackUserId: string,
  fallbackEmail = '',
): CitizenPreferenceRecord {
  const domains = Array.isArray(row.domains)
    ? row.domains.map((d) => String(d)).filter(Boolean)
    : [];
  const levels = Array.isArray(row.levels)
    ? row.levels
        .map((l) => String(l).toLowerCase())
        .filter((l): l is SchemeLevel => l === 'state' || l === 'central')
    : (['state', 'central'] as SchemeLevel[]);
  const lang =
    row.preferred_language === 'kn' || row.preferred_language === 'hi'
      ? row.preferred_language
      : 'en';

  return {
    user_id: typeof row.user_id === 'string' ? row.user_id : fallbackUserId,
    email: typeof row.email === 'string' ? row.email : fallbackEmail,
    preferred_language: lang,
    domains,
    levels,
    email_enabled: Boolean(row.email_enabled),
    created_at: typeof row.created_at === 'string' ? row.created_at : undefined,
    updated_at:
      typeof row.updated_at === 'string'
        ? row.updated_at
        : new Date().toISOString(),
  };
}

async function dispatchCitizenAlertsForScheme(
  scheme: Scheme,
): Promise<NotificationDispatchSummary> {
  const emailCfg = getEmailProviderConfig();
  const providerStatus = {
    emailConfigured: emailCfg.provider !== 'none',
  };

  let allPreferences: CitizenPreferenceRecord[] = Array.from(
    fallbackCitizenPreferences.values(),
  );
  let existingLogKeys: ExistingAlertLogKey[] = fallbackNotificationsLog.map(
    (l) => ({
      scheme_id: l.scheme_id,
      user_id: l.user_id,
      channel: 'email',
    }),
  );

  if (serviceRoleConfigured && supabaseAdmin) {
    try {
      const { data: prefRows, error: prefError } = await supabaseAdmin
        .from('citizen_preferences')
        .select('*');

      if (prefError) {
        console.warn('[Dispatch] citizen_preferences query warning:', prefError.message);
      } else if (Array.isArray(prefRows)) {
        allPreferences = prefRows.map((row) =>
          normalizePreferenceRow(
            row as Record<string, unknown>,
            String((row as Record<string, unknown>).user_id || ''),
          ),
        );
      }

      let { data: logRows, error: logErr } = await supabaseAdmin
        .from('scheme_notifications_log')
        .select('scheme_id, user_id, channel')
        .eq('scheme_id', scheme.id)
        .eq('channel', 'email');

      if (logErr && extractMissingColumnName(logErr.message) === 'channel') {
        const legacyLogQuery = await supabaseAdmin
          .from('scheme_notifications_log')
          .select('scheme_id, user_id')
          .eq('scheme_id', scheme.id);
        logRows = Array.isArray(legacyLogQuery.data)
          ? legacyLogQuery.data.map((r) => ({ ...r, channel: 'email' }))
          : legacyLogQuery.data;
        logErr = legacyLogQuery.error;
      }

      if (logErr) {
        console.warn('[Dispatch] scheme_notifications_log query warning:', logErr.message);
      } else if (Array.isArray(logRows)) {
        existingLogKeys = logRows
          .filter(
            (r) =>
              r &&
              typeof r.scheme_id === 'string' &&
              typeof r.user_id === 'string' &&
              (r.channel === 'email' || r.channel === undefined),
          )
          .map((r) => ({
            scheme_id: r.scheme_id as string,
            user_id: r.user_id as string,
            channel: 'email' as const,
          }));
      }
    } catch (err) {
      console.warn(
        '[Dispatch] Notification DB lookup warning:',
        err instanceof Error ? err.message : err,
      );
    }
  }

  const plan = planNotificationDispatches(scheme, allPreferences, existingLogKeys);
  const createdLogs: SchemeNotificationLogEntry[] = [];
  let emailSent = 0;

  for (const item of plan.planned) {
    const content = buildLocalizedAlertText(scheme, item.preferred_language);
    const result = await sendEmailViaProvider({
      to: item.recipient,
      subject: content.subject,
      text: content.textBody,
    });

    if (result.status === 'sent') {
      emailSent += 1;
    }

    const logEntry: SchemeNotificationLogEntry = {
      id: randomUUID(),
      scheme_id: scheme.id,
      user_id: item.user_id,
      channel: 'email',
      recipient: item.recipient,
      status: result.status,
      provider: result.provider,
      status_message: result.statusMessage,
      created_at: new Date().toISOString(),
    };

    if (serviceRoleConfigured && supabaseAdmin) {
      let logPayload: Record<string, unknown> = {
        scheme_id: logEntry.scheme_id,
        user_id: logEntry.user_id,
        channel: logEntry.channel,
        recipient: logEntry.recipient,
        status: logEntry.status,
        provider: logEntry.provider,
        status_message: logEntry.status_message,
        created_at: logEntry.created_at,
      };
      let useUpsert = true;
      let insertedRow: Record<string, unknown> | null = null;
      let insertErr: { message: string } | null = null;

      for (let attempt = 0; attempt < 8; attempt += 1) {
        const query =
          useUpsert && 'channel' in logPayload
            ? supabaseAdmin
                .from('scheme_notifications_log')
                .upsert(logPayload, {
                  onConflict: 'scheme_id,user_id,channel',
                  ignoreDuplicates: true,
                })
                .select()
                .maybeSingle()
            : supabaseAdmin
                .from('scheme_notifications_log')
                .insert(logPayload)
                .select()
                .maybeSingle();

        const res = await query;
        insertedRow = (res.data as Record<string, unknown> | null) ?? null;
        insertErr = res.error;

        if (!insertErr) {
          break;
        }

        if (
          useUpsert &&
          /no unique or exclusion constraint matching the on conflict/i.test(
            insertErr.message,
          )
        ) {
          useUpsert = false;
          continue;
        }

        const missingCol = extractMissingColumnName(insertErr.message);
        const prunedPayload = omitOptionalRecordColumn(logPayload, missingCol, [
          'scheme_id',
          'user_id',
        ]);
        if (prunedPayload) {
          logPayload = prunedPayload;
          continue;
        }

        break;
      }

      if (insertErr) {
        console.warn('[Dispatch] scheme_notifications_log insert warning:', insertErr.message);
      } else {
        createdLogs.push(
          normalizeNotificationLogRow({
            ...logEntry,
            ...(insertedRow || {}),
          }),
        );
        continue;
      }
    }

    fallbackNotificationsLog.unshift(logEntry);
    createdLogs.push(logEntry);
  }

  const statusMessage = formatDispatchConfirmationMessage({
    schemeName: scheme.name,
    domain: scheme.domain,
    level: scheme.level,
    matchedSubscribers: plan.matchedSubscribers,
    dispatchedCount: createdLogs.length,
    skippedDuplicates: plan.skippedDuplicates,
    emailSent,
    emailConfigured: providerStatus.emailConfigured,
  });

  return {
    schemeId: scheme.id,
    schemeName: scheme.name,
    matchedSubscribers: plan.matchedSubscribers,
    dispatchedCount: createdLogs.length,
    skippedDuplicates: plan.skippedDuplicates,
    emailSent,
    providerStatus,
    statusMessage,
    logs: createdLogs,
  };
}

function sanitizeProfileInput(raw: unknown): CitizenProfileInput {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    state: typeof b.state === 'string' ? b.state.slice(0, 80) : '',
    age: typeof b.age === 'string' ? b.age.slice(0, 12) : '',
    annual_income:
      typeof b.annual_income === 'string' ? b.annual_income.slice(0, 16) : '',
    gender:
      b.gender === 'female' || b.gender === 'male' || b.gender === 'other'
        ? b.gender
        : '',
    occupation:
      typeof b.occupation === 'string' ? b.occupation.slice(0, 80) : '',
    land_acres:
      typeof b.land_acres === 'string' ? b.land_acres.slice(0, 12) : '',
    is_student:
      b.is_student === 'true' || b.is_student === 'false' ? b.is_student : '',
    has_disability:
      b.has_disability === 'true' || b.has_disability === 'false'
        ? b.has_disability
        : '',
  };
}

interface ProfileRow {
  id: string;
  state: string | null;
  age: number | null;
  annual_income: number | null;
  gender: string | null;
  occupation: string | null;
  land_acres: number | null;
  is_student: boolean | null;
  has_disability: boolean | null;
  email: string | null;
  notify_email: boolean;
  notify_browser: boolean;
  language: string | null;
  updated_at: string;
}

function rowToSavedProfile(row: ProfileRow): SavedCitizenProfile {
  return {
    id: row.id,
    profile: {
      state: row.state ?? '',
      age: row.age !== null && row.age !== undefined ? String(row.age) : '',
      annual_income:
        row.annual_income !== null && row.annual_income !== undefined
          ? String(row.annual_income)
          : '',
      gender:
        row.gender === 'female' ||
        row.gender === 'male' ||
        row.gender === 'other'
          ? row.gender
          : '',
      occupation: row.occupation ?? '',
      land_acres:
        row.land_acres !== null && row.land_acres !== undefined
          ? String(row.land_acres)
          : '',
      is_student:
        row.is_student === true
          ? 'true'
          : row.is_student === false
            ? 'false'
            : '',
      has_disability:
        row.has_disability === true
          ? 'true'
          : row.has_disability === false
            ? 'false'
            : '',
    },
    email: row.email ?? '',
    notifyEmail: Boolean(row.notify_email),
    notifyBrowser: Boolean(row.notify_browser),
    language:
      row.language === 'kn' || row.language === 'hi' ? row.language : 'en',
    updated_at: row.updated_at,
  };
}

async function listOptedInProfiles(): Promise<SavedCitizenProfile[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('citizen_profiles')
        .select('*')
        .or('notify_email.eq.true,notify_browser.eq.true');
      if (!error && data) {
        return (data as ProfileRow[]).map(rowToSavedProfile);
      }
    } catch {
      // Fall back to in-memory profiles
    }
  }
  return Array.from(fallbackProfiles.values()).filter(
    (p) => p.notifyEmail || p.notifyBrowser,
  );
}

async function dispatchNotificationsForScheme(
  scheme: Scheme,
): Promise<SchemeNotification[]> {
  const optedIn = await listOptedInProfiles();
  const matches = findMatchingProfilesForScheme(scheme, optedIn);
  const created: SchemeNotification[] = [];

  for (const match of matches) {
    const notification: SchemeNotification = {
      id: randomUUID(),
      profile_id: match.profile.id,
      scheme_id: scheme.id,
      scheme_name: scheme.name,
      channel: match.channel,
      status: match.profile.notifyEmail ? 'queued_email' : 'ready_browser',
      created_at: new Date().toISOString(),
    };

    if (supabase) {
      const { data, error } = await supabase
        .from('scheme_notifications')
        .upsert(notification, { onConflict: 'profile_id,scheme_id' })
        .select()
        .single();
      if (!error && data) {
        created.push(data as SchemeNotification);
        continue;
      }
    }

    const existingIdx = fallbackNotifications.findIndex(
      (n) =>
        n.profile_id === notification.profile_id &&
        n.scheme_id === notification.scheme_id,
    );
    if (existingIdx >= 0) {
      fallbackNotifications[existingIdx] = notification;
    } else {
      fallbackNotifications.unshift(notification);
    }
    created.push(notification);
  }

  return created;
}

function upsertFallbackScheme(scheme: Scheme): void {
  const idx = fallbackCatalog.findIndex((s) => s.id === scheme.id);
  if (idx >= 0) {
    fallbackCatalog[idx] = scheme;
  } else {
    fallbackCatalog.unshift(scheme);
  }
}

async function fetchActiveSchemes(): Promise<{
  schemes: Scheme[];
  source: 'supabase' | 'fallback';
  message?: string;
}> {
  if (!supabase) {
    const reason =
      rawSupabaseUrl && !supabaseUrl
        ? 'SUPABASE_URL is not a valid http:// or https:// URL; using Local Seed Fallback.'
        : 'SUPABASE_URL or SUPABASE_ANON_KEY is not configured; using Local Seed Fallback.';
    return {
      schemes: fallbackCatalog,
      source: 'fallback',
      message: reason,
    };
  }

  try {
    const { data, error } = await supabase
      .from('schemes')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) {
      const msg = `Supabase query failed (${error.message}); showing Local Seed Fallback.`;
      console.error('[Supabase] public.schemes query error:', error.message);
      return {
        schemes: fallbackCatalog,
        source: 'fallback',
        message: msg,
      };
    }

    if (!data || data.length === 0) {
      const msg =
        'Supabase public.schemes returned 0 rows; showing Local Seed Fallback.';
      console.warn('[Supabase]', msg);
      return {
        schemes: fallbackCatalog,
        source: 'fallback',
        message: msg,
      };
    }

    const { schemes: mapped, skippedErrors } = mapSupabaseSchemeRowsResilient(data);
    if (skippedErrors.length > 0) {
      console.warn(
        `[Supabase] Skipped ${skippedErrors.length} invalid scheme row(s):`,
        skippedErrors.join(' | '),
      );
    }
    if (mapped.length === 0) {
      const msg =
        skippedErrors[0]
          ? `Supabase row mapping failed (${skippedErrors[0]}); showing Local Seed Fallback.`
          : 'Supabase public.schemes returned 0 valid rows; showing Local Seed Fallback.';
      console.error('[Supabase] fetchActiveSchemes error:', msg);
      return {
        schemes: fallbackCatalog,
        source: 'fallback',
        message: msg,
      };
    }
    return { schemes: mapped, source: 'supabase' };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Unknown error';
    const msg = `Supabase fetch or row mapping failed (${detail}); showing Local Seed Fallback.`;
    console.error('[Supabase] fetchActiveSchemes error:', detail);
    return {
      schemes: fallbackCatalog,
      source: 'fallback',
      message: msg,
    };
  }
}

async function extractPdfTextFromBuffer(buffer: Buffer): Promise<string> {
  const uint8 = new Uint8Array(buffer);
  const pdf = await getDocumentProxy(uint8);
  const { text } = await extractText(pdf, { mergePages: true });
  return typeof text === 'string' ? text.trim() : '';
}

const SCHEME_EXTRACTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: {
      type: Type.STRING,
      description: 'Kebab-case slug identifier for the scheme.',
    },
    name: {
      type: Type.STRING,
      description: 'Official scheme name in English.',
    },
    level: {
      type: Type.STRING,
      description: "Either 'state' or 'central'.",
    },
    state: {
      type: Type.STRING,
      description: "Target state name (e.g., 'Karnataka') or 'All' for pan-India.",
    },
    domain: {
      type: Type.STRING,
      description:
        "Best matching division: 'Health', 'Disability', 'Women & Child Welfare', 'Agriculture & Rural Development', 'Education & Scholarships', 'MSME/Entrepreneurship', or a concise domain name.",
    },
    summary: {
      type: Type.STRING,
      description: 'Clear 1-2 sentence citizen-facing summary in English.',
    },
    official_url: {
      type: Type.STRING,
      description: 'Official government portal URL mentioned in the circular, if any.',
    },
    required_documents: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'List of required application documents in English.',
    },
    criteria: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          criterion_id: { type: Type.STRING },
          field: {
            type: Type.STRING,
            description:
              "Must be strictly one of: state, age, annual_income, gender, occupation, land_acres, is_student, has_disability.",
          },
          operator: {
            type: Type.STRING,
            description:
              "Must be strictly one of: eq, ne, in, gt, gte, lt, lte.",
          },
          value: {
            type: Type.STRING,
            description:
              "Criterion comparison value. Use numeric strings for numbers, 'true'/'false' for booleans, or comma-separated values for 'in'.",
          },
          clause_ref: {
            type: Type.STRING,
            description: 'Short section/clause reference from the circular.',
          },
        },
        required: ['criterion_id', 'field', 'operator', 'value', 'clause_ref'],
      },
    },
    translations: {
      type: Type.OBJECT,
      properties: {
        kn: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            summary: { type: Type.STRING },
            required_documents: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['name', 'summary', 'required_documents'],
        },
        hi: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            summary: { type: Type.STRING },
            required_documents: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['name', 'summary', 'required_documents'],
        },
      },
      required: ['kn', 'hi'],
    },
  },
  required: [
    'id',
    'name',
    'level',
    'state',
    'domain',
    'summary',
    'required_documents',
    'criteria',
    'translations',
  ],
};

function isTransientGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('high demand')
  );
}

function formatGeminiErrorMessage(err: unknown, fallbackMsg: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const trimmed = raw.trim();
  if (!trimmed) return fallbackMsg;
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: { message?: string; code?: number };
        message?: string;
      };
      const inner = parsed?.error?.message || parsed?.message;
      if (typeof inner === 'string' && inner.trim()) {
        return inner.trim();
      }
    } catch {
      // Fall through to raw string
    }
  }
  return trimmed;
}

async function generateGeminiWithFallback(
  ai: GoogleGenAI,
  buildRequest: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0],
) {
  const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastError: unknown;
  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    try {
      return await ai.models.generateContent(buildRequest(model));
    } catch (err) {
      lastError = err;
      if (i < models.length - 1 && isTransientGeminiError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function extractSchemeWithGemini(params: {
  text: string;
  pdfBuffer?: Buffer;
  sourceUrl?: string;
}): Promise<Scheme> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured in environment variables. Add it in Settings > Secrets to enable circular extraction.',
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const systemInstruction = [
    'You are an expert Indian government policy circular parser for Karnataka State and Central welfare schemes.',
    'Extract structured scheme metadata, eligibility criteria, and accurate Kannada (kn) and Hindi (hi) translations.',
    'STRICT RULES:',
    '- level must be "state" or "central".',
    '- domain should map to one of: "Health", "Disability", "Women & Child Welfare", "Agriculture & Rural Development", "Education & Scholarships", "MSME/Entrepreneurship" whenever applicable, or a concise domain label.',
    '- criteria must ONLY use supported fields: state, age, annual_income, gender, occupation, land_acres, is_student, has_disability.',
    '- criteria must ONLY use supported operators: eq, ne, in, gt, gte, lt, lte.',
    '- For annual_income, convert lakhs/crores to integer INR (e.g., 2 lakhs -> 200000).',
    '- Provide natural, accurate translations in Kannada (kn) and Hindi (hi) for name, summary, and required_documents.',
  ].join('\n');

  const trimmedText = params.text.slice(0, 45000);
  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (params.pdfBuffer && trimmedText.length < 120) {
    parts.push({
      inlineData: {
        mimeType: 'application/pdf',
        data: params.pdfBuffer.toString('base64'),
      },
    });
    parts.push({
      text: `Parse this attached government scheme PDF circular into structured JSON.${params.sourceUrl ? ` Source URL: ${params.sourceUrl}` : ''}`,
    });
  } else {
    parts.push({
      text: `Parse the following government scheme circular text into structured JSON.${params.sourceUrl ? `\nSource URL: ${params.sourceUrl}` : ''}\n\n---\n${trimmedText}`,
    });
  }

  const response = await generateGeminiWithFallback(ai, (model) => ({
    model,
    contents: { parts },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: SCHEME_EXTRACTION_SCHEMA,
    },
  }));

  const rawJson = (response.text ?? '').trim();
  if (!rawJson) {
    throw new Error('Gemini returned an empty extraction response.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawJson) as Record<string, unknown>;
  } catch {
    throw new Error('Failed to parse structured JSON from circular response.');
  }

  return sanitizeExtractedScheme(parsed, params.sourceUrl);
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

function getEnvAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || '';
}

async function getClaimedAdminHash(): Promise<string | null> {
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('app_admin_config')
        .select('password_hash')
        .eq('id', 'primary')
        .maybeSingle();
      if (!error && data && typeof data.password_hash === 'string') {
        return data.password_hash;
      }
    } catch {
      // Table may not exist yet; fall back to in-memory hash
    }
  }
  return fallbackClaimedAdminHash;
}

async function saveClaimedAdminHash(hash: string): Promise<void> {
  fallbackClaimedAdminHash = hash;
  if (supabaseAdmin) {
    try {
      await supabaseAdmin.from('app_admin_config').upsert(
        {
          id: 'primary',
          password_hash: hash,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      );
    } catch {
      // Keep in-memory hash when table is not yet provisioned
    }
  }
}

function extractBearerToken(req: express.Request): string {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  const token = extractBearerToken(req);
  const payload = verifyAdminSessionToken(token, SESSION_SIGNING_SECRET);
  if (!payload || revokedTokenJtis.has(payload.jti)) {
    return res.status(401).json({
      error: 'Admin authentication required. Please log in via the Admin Portal.',
    });
  }
  return next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/admin/status', async (_req, res) => {
    const envPass = getEnvAdminPassword();
    if (envPass) {
      return res.json({
        mode: 'env',
        adminConfigured: true,
        serviceRoleConfigured,
      });
    }
    const claimedHash = await getClaimedAdminHash();
    return res.json({
      mode: claimedHash ? 'claimed' : 'unclaimed',
      adminConfigured: Boolean(claimedHash),
      serviceRoleConfigured,
    });
  });

  app.post('/api/admin/bootstrap', async (req, res) => {
    const envPass = getEnvAdminPassword();
    const existingClaim = await getClaimedAdminHash();
    if (envPass || existingClaim) {
      return res.status(409).json({
        error: 'Admin passcode is already configured. Please log in instead.',
      });
    }

    const password =
      typeof (req.body as { password?: unknown })?.password === 'string'
        ? (req.body as { password: string }).password
        : '';

    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({
        error: 'Admin passcode must be between 8 and 128 characters.',
      });
    }

    const hash = hashAdminPassword(password);
    await saveClaimedAdminHash(hash);
    const token = createAdminSessionToken(SESSION_SIGNING_SECRET);
    return res.json({ token, mode: 'claimed' });
  });

  app.post('/api/admin/login', async (req, res) => {
    const password =
      typeof (req.body as { password?: unknown })?.password === 'string'
        ? (req.body as { password: string }).password
        : '';

    if (!password || password.length > 128) {
      return res.status(400).json({ error: 'Please enter the admin passcode.' });
    }

    const envPass = getEnvAdminPassword();
    if (envPass) {
      if (!verifyPlaintextConstantTime(password, envPass)) {
        return res.status(401).json({ error: 'Invalid admin passcode.' });
      }
      const token = createAdminSessionToken(SESSION_SIGNING_SECRET);
      return res.json({ token, mode: 'env' });
    }

    const claimedHash = await getClaimedAdminHash();
    if (!claimedHash) {
      return res.status(409).json({
        error:
          'No admin passcode configured yet. Complete first-run admin setup first.',
      });
    }

    if (!verifyHashedAdminPassword(password, claimedHash)) {
      return res.status(401).json({ error: 'Invalid admin passcode.' });
    }

    const token = createAdminSessionToken(SESSION_SIGNING_SECRET);
    return res.json({ token, mode: 'claimed' });
  });

  app.get('/api/admin/session', requireAdmin, (_req, res) => {
    return res.json({ authenticated: true });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    const payload = verifyAdminSessionToken(token, SESSION_SIGNING_SECRET);
    if (payload) {
      revokedTokenJtis.add(payload.jti);
    }
    return res.json({ ok: true });
  });

  // Public Supabase Auth configuration for Citizen Alerts sign-in (never returns service role key)
  app.get('/api/auth/config', (_req, res) => {
    const configured = Boolean(supabaseUrl && supabaseAnonKey);
    res.json({
      configured,
      supabaseUrl: configured ? supabaseUrl : null,
      supabaseAnonKey: configured ? supabaseAnonKey : null,
    });
  });

  const otpFallbackCooldown = new Map<string, number>();

  app.post('/api/citizen/otp/fallback', async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      email?: unknown;
      redirectTo?: unknown;
    };
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
    if (!email || !isValidEmailAddress(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    }

    const emailCfg = getEmailProviderConfig();
    if (!serviceRoleConfigured || !supabaseAdmin || emailCfg.provider === 'none') {
      return res.json({
        ok: false,
        delivered: false,
        error:
          'We could not deliver the verification email right now because the email service is temporarily unavailable or rate-limited. Please wait a few minutes and try again.',
      });
    }

    const key = email.toLowerCase();
    const now = Date.now();
    const lastSent = otpFallbackCooldown.get(key) ?? 0;
    if (now - lastSent < 30_000) {
      return res.json({
        ok: false,
        delivered: false,
        error: 'Too many verification requests right now. Please wait about a minute before trying again.',
      });
    }

    try {
      const redirectTo =
        typeof body.redirectTo === 'string' && isSafePublicHttpUrl(body.redirectTo)
          ? body.redirectTo
          : undefined;
      const { data, error } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email,
        ...(redirectTo ? { options: { redirectTo } } : {}),
      });

      const otpToken = data?.properties?.email_otp;
      if (error || !otpToken) {
        console.warn(
          '[CitizenAuth] OTP fallback generateLink failed:',
          error?.message || 'No OTP returned',
        );
        return res.json({
          ok: false,
          delivered: false,
          error:
            'We could not deliver the verification email right now because the email service is temporarily unavailable or rate-limited. Please wait a few minutes and try again.',
        });
      }

      const emailResult = await sendEmailViaProvider({
        to: email,
        subject: 'Vidhana Soudha Citizen Alerts — Your Verification Code',
        text: [
          `Your Vidhana Soudha Citizen Alerts verification code is: ${otpToken}`,
          '',
          'Enter this 6-digit code in the Citizen Sign-In modal to verify your email and manage your scheme alert preferences.',
          'If you did not request this sign-in code, you can safely ignore this message.',
        ].join('\n'),
      });

      if (emailResult.status !== 'sent') {
        console.warn('[CitizenAuth] OTP fallback email provider failed:', emailResult.statusMessage);
        return res.json({
          ok: false,
          delivered: false,
          error:
            'We could not deliver the verification email right now because the email service is temporarily unavailable or rate-limited. Please wait a few minutes and try again.',
        });
      }

      otpFallbackCooldown.set(key, now);
      return res.json({ ok: true, delivered: true });
    } catch (err) {
      console.warn(
        '[CitizenAuth] OTP fallback exception:',
        err instanceof Error ? err.message : err,
      );
      return res.json({
        ok: false,
        delivered: false,
        error: 'Unable to send verification code right now. Please try again shortly.',
      });
    }
  });

  app.get('/api/citizen/preferences', async (req, res) => {
    const verified = await verifyCitizenUser(req);
    if (!verified.user) {
      return res.status(401).json({ error: verified.error || 'Unauthorized.' });
    }

    const client = getCitizenDbClient(verified.token);
    if (client) {
      try {
        const { data, error } = await client
          .from('citizen_preferences')
          .select('*')
          .eq('user_id', verified.user.id)
          .maybeSingle();

        if (!error) {
          if (data) {
            return res.json({
              preferences: normalizePreferenceRow(
                data as Record<string, unknown>,
                verified.user.id,
                verified.user.email,
              ),
              storage: 'supabase',
            });
          }
          return res.json({
            preferences: {
              user_id: verified.user.id,
              email: verified.user.email,
              preferred_language: 'en',
              domains: [],
              levels: ['state', 'central'],
              email_enabled: true,
              updated_at: new Date().toISOString(),
            } satisfies CitizenPreferenceRecord,
            storage: 'supabase',
          });
        }

        console.error(
          '[CitizenPreferences] Failed to load preferences from database:',
          error.message,
        );
        const fallback = fallbackCitizenPreferences.get(verified.user.id);
        return res.json({
          preferences: fallback ?? {
            user_id: verified.user.id,
            email: verified.user.email,
            preferred_language: 'en',
            domains: [],
            levels: ['state', 'central'],
            email_enabled: true,
            updated_at: new Date().toISOString(),
          },
          storage: 'fallback',
          warning: 'Unable to load your saved alert preferences right now. Showing default settings.',
        });
      } catch (err) {
        console.error(
          '[CitizenPreferences] Unexpected load exception:',
          err instanceof Error ? err.message : err,
        );
        const fallback = fallbackCitizenPreferences.get(verified.user.id);
        return res.json({
          preferences: fallback ?? null,
          storage: 'fallback',
          warning: 'Unable to load your saved alert preferences right now. Please try again shortly.',
        });
      }
    }

    const fallback = fallbackCitizenPreferences.get(verified.user.id);
    return res.json({
      preferences: fallback ?? {
        user_id: verified.user.id,
        email: verified.user.email,
        preferred_language: 'en',
        domains: [],
        levels: ['state', 'central'],
        email_enabled: true,
        updated_at: new Date().toISOString(),
      },
      storage: 'fallback',
    });
  });

  app.put('/api/citizen/preferences', async (req, res) => {
    const verified = await verifyCitizenUser(req);
    if (!verified.user) {
      return res.status(401).json({ error: verified.error || 'Unauthorized.' });
    }

    const sanitized = sanitizeCitizenPreferencesInput(req.body, verified.user.email);
    if (sanitized.error || !sanitized.preferences) {
      return res
        .status(400)
        .json({ error: sanitized.error || 'Invalid alert preferences submitted.' });
    }

    const nowIso = new Date().toISOString();
    const record: CitizenPreferenceRecord = {
      user_id: verified.user.id,
      ...sanitized.preferences,
      updated_at: nowIso,
    };

    const client = getCitizenDbClient(verified.token);
    if (client) {
      try {
        const { data, error } = await client
          .from('citizen_preferences')
          .upsert(
            {
              user_id: record.user_id,
              email: record.email || null,
              preferred_language: record.preferred_language,
              domains: record.domains,
              levels: record.levels,
              email_enabled: record.email_enabled,
              updated_at: nowIso,
            },
            { onConflict: 'user_id' },
          )
          .select()
          .single();

        if (!error && data) {
          fallbackCitizenPreferences.set(record.user_id, record);
          return res.json({
            preferences: normalizePreferenceRow(
              data as Record<string, unknown>,
              verified.user.id,
              verified.user.email,
            ),
            storage: 'supabase',
          });
        }

        console.error(
          '[CitizenPreferences] Failed to save preferences to database:',
          error?.message || 'Unknown database error',
        );
        return res.status(500).json({
          error: 'Unable to save your alert preferences right now. Please try again shortly.',
        });
      } catch (err) {
        console.error(
          '[CitizenPreferences] Unexpected save exception:',
          err instanceof Error ? err.message : err,
        );
        return res.status(500).json({
          error: 'Unable to save your alert preferences right now. Please try again shortly.',
        });
      }
    }

    fallbackCitizenPreferences.set(record.user_id, record);
    return res.json({
      preferences: record,
      storage: 'fallback',
    });
  });

  app.get('/api/citizen/saved-schemes', async (req, res) => {
    const verified = await verifyCitizenUser(req);
    if (!verified.user) {
      return res.status(401).json({ error: verified.error || 'Unauthorized.' });
    }

    const client = getCitizenDbClient(verified.token);
    if (client) {
      try {
        const { data, error } = await client
          .from('citizen_preferences')
          .select('saved_scheme_ids')
          .eq('user_id', verified.user.id)
          .maybeSingle();

        if (!error) {
          const ids = sanitizeSavedSchemeIds(
            (data as Record<string, unknown> | null)?.saved_scheme_ids,
          );
          fallbackSavedSchemes.set(verified.user.id, ids);
          return res.json({
            savedSchemeIds: ids,
            storage: 'supabase',
          });
        }

        console.warn(
          '[CitizenSavedSchemes] Supabase load fallback:',
          error.message,
        );
      } catch (err) {
        console.warn(
          '[CitizenSavedSchemes] Supabase load exception:',
          err instanceof Error ? err.message : err,
        );
      }
    }

    return res.json({
      savedSchemeIds: fallbackSavedSchemes.get(verified.user.id) ?? [],
      storage: 'fallback',
    });
  });

  app.put('/api/citizen/saved-schemes', async (req, res) => {
    const verified = await verifyCitizenUser(req);
    if (!verified.user) {
      return res.status(401).json({ error: verified.error || 'Unauthorized.' });
    }

    const ids = sanitizeSavedSchemeIds(
      (req.body as Record<string, unknown> | null)?.savedSchemeIds,
    );
    fallbackSavedSchemes.set(verified.user.id, ids);

    const client = getCitizenDbClient(verified.token);
    if (client) {
      try {
        const nowIso = new Date().toISOString();
        const { error } = await client
          .from('citizen_preferences')
          .upsert(
            {
              user_id: verified.user.id,
              email: verified.user.email || null,
              saved_scheme_ids: ids,
              updated_at: nowIso,
            },
            { onConflict: 'user_id' },
          );

        if (!error) {
          return res.json({
            savedSchemeIds: ids,
            storage: 'supabase',
          });
        }

        console.warn(
          '[CitizenSavedSchemes] Supabase sync fallback:',
          error.message,
        );
      } catch (err) {
        console.warn(
          '[CitizenSavedSchemes] Supabase sync exception:',
          err instanceof Error ? err.message : err,
        );
      }
    }

    return res.json({
      savedSchemeIds: ids,
      storage: 'fallback',
    });
  });

  app.post('/api/citizen/profile-sync', async (req, res) => {
    const verified = await verifyCitizenUser(req);
    if (!verified.user) {
      return res.status(401).json({ error: verified.error || 'Unauthorized.' });
    }

    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as { full_name?: unknown })
        : {};
    const requestedFullName =
      typeof body.full_name === 'string' && body.full_name.trim()
        ? body.full_name.replace(/\s+/g, ' ').trim().slice(0, 160)
        : null;
    const effectiveFullName = verified.user.full_name ?? requestedFullName;
    const effectiveEmail = verified.user.email || null;

    const client = getCitizenDbClient(verified.token);
    if (!client) {
      return res.json({ ok: true, synced: false, skipped: true });
    }

    try {
      const payload = {
        id: verified.user.id,
        email: effectiveEmail,
        full_name: effectiveFullName,
      };
      const { error } = await client
        .from('profiles')
        .upsert(payload, { onConflict: 'id' });

      if (!error) {
        return res.json({
          ok: true,
          synced: true,
          profile: payload,
        });
      }

      if (!isIgnorableProfilesSyncError(error)) {
        console.warn('[CitizenProfile] public.profiles upsert skipped:', error.message);
      }
      return res.json({ ok: true, synced: false, skipped: true });
    } catch (err) {
      console.warn(
        '[CitizenProfile] public.profiles upsert exception:',
        err instanceof Error ? err.message : err,
      );
      return res.json({ ok: true, synced: false, skipped: true });
    }
  });

  app.get('/api/citizen/notifications', async (req, res) => {
    const verified = await verifyCitizenUser(req);
    if (!verified.user) {
      return res.status(401).json({ error: verified.error || 'Unauthorized.' });
    }

    const client = getCitizenDbClient(verified.token);
    if (client) {
      try {
        const { data, error } = await client
          .from('scheme_notifications_log')
          .select('*')
          .eq('user_id', verified.user.id)
          .order('created_at', { ascending: false })
          .limit(25);

        if (!error && Array.isArray(data)) {
          return res.json({
            logs: data.map((row) =>
              normalizeNotificationLogRow(row as Record<string, unknown>),
            ),
            storage: 'supabase',
          });
        }

        if (error && isMissingColumnError(error.message, 'created_at')) {
          const fallbackQuery = await client
            .from('scheme_notifications_log')
            .select('*')
            .eq('user_id', verified.user.id)
            .limit(100);

          if (!fallbackQuery.error && Array.isArray(fallbackQuery.data)) {
            const sortedLogs = sortNotificationLogsDesc(
              fallbackQuery.data.map((row) =>
                normalizeNotificationLogRow(row as Record<string, unknown>),
              ),
            ).slice(0, 25);
            return res.json({
              logs: sortedLogs,
              storage: 'supabase',
            });
          }

          if (fallbackQuery.error) {
            console.error(
              '[CitizenNotifications] Failed to load notification log:',
              fallbackQuery.error.message,
            );
          }
        } else if (error) {
          console.error(
            '[CitizenNotifications] Failed to load notification log:',
            error.message,
          );
        }
      } catch (err) {
        console.error(
          '[CitizenNotifications] Unexpected load exception:',
          err instanceof Error ? err.message : err,
        );
      }
      return res.json({
        logs: fallbackNotificationsLog.filter((l) => l.user_id === verified.user?.id),
        storage: 'fallback',
      });
    }

    return res.json({
      logs: fallbackNotificationsLog.filter((l) => l.user_id === verified.user?.id),
      storage: 'fallback',
    });
  });

  app.get('/api/health', async (_req, res) => {
    const { source, schemes, message } = await fetchActiveSchemes();
    res.json({
      ok: true,
      supabaseConfigured,
      source,
      schemeCount: schemes.length,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      ...(message ? { message } : {}),
    });
  });

  app.get('/api/schemes', async (_req, res) => {
    const { schemes, source, message } = await fetchActiveSchemes();
    res.json({
      schemes,
      source,
      supabaseConfigured,
      ...(message ? { message } : {}),
    });
  });

  app.post('/api/evaluate', async (req, res) => {
    const body = req.body as {
      profile?: unknown;
      level?: 'all' | SchemeLevel;
    };
    const profile = sanitizeProfileInput(body?.profile);

    const levelFilter: 'all' | SchemeLevel =
      body?.level === 'state' || body?.level === 'central' ? body.level : 'all';

    const { schemes, source, message } = await fetchActiveSchemes();
    const evaluation = evaluateAllSchemes(schemes, profile, levelFilter);
    res.json({
      ...evaluation,
      source,
      supabaseConfigured,
      ...(message ? { message } : {}),
    });
  });

  app.post('/api/profile', async (req, res) => {
    try {
      const body = req.body as {
        profileId?: unknown;
        profile?: unknown;
        email?: unknown;
        notifyEmail?: unknown;
        notifyBrowser?: unknown;
        language?: unknown;
      };

      const rawId = typeof body?.profileId === 'string' ? body.profileId.trim() : '';
      const profileId = rawId && UUID_REGEX.test(rawId) ? rawId : randomUUID();
      const profile = sanitizeProfileInput(body?.profile);
      const notifyEmail = Boolean(body?.notifyEmail);
      const notifyBrowser = Boolean(body?.notifyBrowser);
      const email = typeof body?.email === 'string' ? body.email.trim().slice(0, 160) : '';
      const language: Language =
        body?.language === 'kn' || body?.language === 'hi' ? body.language : 'en';

      if (notifyEmail && !isValidEmailAddress(email)) {
        return res.status(400).json({
          error: 'Please enter a valid email address to enable email notifications.',
        });
      }

      const normalized = normalizeProfile(profile);
      const nowIso = new Date().toISOString();

      const savedRecord: SavedCitizenProfile = {
        id: profileId,
        profile,
        email,
        notifyEmail,
        notifyBrowser,
        language,
        updated_at: nowIso,
      };

      let savedTo: 'supabase' | 'fallback' = 'fallback';
      let warning: string | undefined;

      if (supabase) {
        const { error } = await supabase.from('citizen_profiles').upsert(
          {
            id: profileId,
            state: normalized.state,
            age: normalized.age !== null ? Math.round(normalized.age) : null,
            annual_income:
              normalized.annual_income !== null
                ? Math.round(normalized.annual_income)
                : null,
            gender: normalized.gender,
            occupation: normalized.occupation,
            land_acres: normalized.land_acres,
            is_student: normalized.is_student,
            has_disability: normalized.has_disability,
            email: email || null,
            notify_email: notifyEmail,
            notify_browser: notifyBrowser,
            language,
            updated_at: nowIso,
          },
          { onConflict: 'id' },
        );

        if (!error) {
          savedTo = 'supabase';
        } else {
          warning = `Supabase profile upsert failed (${error.message}); saved in session storage.`;
          fallbackProfiles.set(profileId, savedRecord);
        }
      } else {
        fallbackProfiles.set(profileId, savedRecord);
      }

      const { schemes } = await fetchActiveSchemes();
      const evaluation = evaluateAllSchemes(schemes, profile, 'all');

      let notifications: SchemeNotification[] = [];
      if (savedTo === 'supabase' && supabase) {
        const { data: notifRows } = await supabase
          .from('scheme_notifications')
          .select('*')
          .eq('profile_id', profileId)
          .order('created_at', { ascending: false })
          .limit(20);
        if (notifRows) notifications = notifRows as SchemeNotification[];
      } else {
        notifications = fallbackNotifications.filter(
          (n) => n.profile_id === profileId,
        );
      }

      return res.json({
        profileId,
        savedTo,
        matchingSchemeCount: evaluation.summary.eligible,
        notifications,
        ...(warning ? { warning } : {}),
      });
    } catch (err) {
      return res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Unable to save profile preferences.',
      });
    }
  });

  app.get('/api/profile/:id', async (req, res) => {
    const profileId = req.params.id?.trim() ?? '';
    if (!UUID_REGEX.test(profileId)) {
      return res.status(400).json({ error: 'Invalid profile identifier.' });
    }

    if (supabase) {
      try {
        const { data: row, error } = await supabase
          .from('citizen_profiles')
          .select('*')
          .eq('id', profileId)
          .maybeSingle();

        if (!error && row) {
          const { data: notifRows } = await supabase
            .from('scheme_notifications')
            .select('*')
            .eq('profile_id', profileId)
            .order('created_at', { ascending: false })
            .limit(20);
          return res.json({
            profile: rowToSavedProfile(row as ProfileRow),
            notifications: (notifRows ?? []) as SchemeNotification[],
            source: 'supabase',
          });
        }
      } catch {
        // Fall through to in-memory lookup
      }
    }

    const fallback = fallbackProfiles.get(profileId);
    if (!fallback) {
      return res.status(404).json({ error: 'Saved profile not found.' });
    }

    return res.json({
      profile: fallback,
      notifications: fallbackNotifications.filter(
        (n) => n.profile_id === profileId,
      ),
      source: 'fallback',
    });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const body = req.body as {
        message?: unknown;
        language?: unknown;
        history?: unknown;
      };

      const message =
        typeof body?.message === 'string' ? body.message.trim() : '';
      if (!message || message.length > 2000) {
        return res.status(400).json({
          error: 'Please enter a valid question (1–2000 characters).',
        });
      }

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured in environment variables. Add it in Settings > Secrets to use the Scheme Assistant.',
        });
      }

      const language: Language =
        body?.language === 'kn' || body?.language === 'hi' ? body.language : 'en';

      const { schemes, source } = await fetchActiveSchemes();
      const retrieved = retrieveRelevantSchemes(message, schemes, 5);
      const contextBlock = buildRagPromptContext(retrieved, language);

      const historyText = Array.isArray(body?.history)
        ? body.history
            .slice(-6)
            .filter(
              (m): m is { role: string; text: string } =>
                Boolean(m) &&
                typeof m === 'object' &&
                typeof (m as Record<string, unknown>).text === 'string',
            )
            .map(
              (m) =>
                `${m.role === 'user' ? 'Citizen' : 'Assistant'}: ${m.text.slice(0, 600)}`,
            )
            .join('\n')
        : '';

      const langLabel =
        language === 'kn'
          ? 'Kannada (ಕನ್ನಡ)'
          : language === 'hi'
            ? 'Hindi (हिन्दी)'
            : 'English';

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'You are the Vidhana Soudha Scheme Assistant for Karnataka State and Central Government welfare schemes.',
        `Respond clearly in ${langLabel}.`,
        'Perform strict Retrieval-Augmented Generation (RAG) using ONLY the public.schemes database records provided below.',
        'RULES:',
        '- Cite exact scheme names, required documents, eligibility thresholds (income, age, land, occupation, etc.), and official portal URLs directly from the retrieved records.',
        '- If the user asks about a topic not explicitly covered by any record (e.g., a commercial bank loan when only input/enterprise subsidies exist), state honestly what is and is not in public.schemes and map your answer to the closest relevant schemes from the database.',
        '- Never invent documents, monetary amounts, or URLs that are not in the retrieved database context.',
        '- Keep answers well-structured with short bullet points for documents and eligibility.',
      ].join('\n');

      const prompt = [
        'RETRIEVED RECORDS FROM public.schemes:',
        contextBlock,
        historyText ? `\nRECENT CONVERSATION:\n${historyText}` : '',
        `\nCITIZEN QUESTION:\n${message}`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateGeminiWithFallback(ai, (model) => ({
        model,
        contents: prompt,
        config: {
          systemInstruction,
        },
      }));

      const answer = (response.text ?? '').trim();
      if (!answer) {
        return res.status(502).json({
          error: 'Assistant returned an empty response. Please try again.',
        });
      }

      const citations: RagCitation[] = retrieved
        .filter((r, idx) => r.score > 0 || idx < 2)
        .slice(0, 4)
        .map(({ scheme }) => ({
          id: scheme.id,
          name: scheme.name,
          level: scheme.level,
          domain: scheme.domain,
          official_url: scheme.official_url,
        }));

      return res.json({
        answer,
        citations,
        source,
      });
    } catch (err) {
      const status = isTransientGeminiError(err) ? 503 : 500;
      return res.status(status).json({
        error: formatGeminiErrorMessage(
          err,
          'Failed to generate scheme assistant response.',
        ),
      });
    }
  });

  const handleCircularIngest = async (
    req: express.Request,
    res: express.Response,
  ) => {
    try {
      const circularUrl =
        typeof req.body?.circularUrl === 'string'
          ? req.body.circularUrl.trim()
          : '';

      let extractedText = '';
      let pdfBuffer: Buffer | undefined;
      let sourceUrl: string | undefined;

      if (req.file) {
        const isPdfMime =
          req.file.mimetype === 'application/pdf' ||
          req.file.originalname.toLowerCase().endsWith('.pdf');
        const hasPdfHeader =
          req.file.buffer.subarray(0, 4).toString('utf8') === '%PDF';

        if (!isPdfMime && !hasPdfHeader) {
          return res.status(400).json({
            error: 'Uploaded file must be a valid PDF document.',
          });
        }

        pdfBuffer = req.file.buffer;
        try {
          extractedText = await extractPdfTextFromBuffer(req.file.buffer);
        } catch {
          extractedText = '';
        }
      } else if (circularUrl) {
        if (!isSafePublicHttpUrl(circularUrl)) {
          return res.status(400).json({
            error:
              'Please enter a valid public http:// or https:// circular URL.',
          });
        }
        sourceUrl = circularUrl;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        let fetched: Response;
        try {
          fetched = await fetch(circularUrl, {
            signal: controller.signal,
            headers: {
              'User-Agent': 'VidhanaSoudhaSchemeFinder/1.0',
              Accept: 'application/pdf,text/html,text/plain,*/*',
            },
          });
        } finally {
          clearTimeout(timer);
        }

        if (!fetched.ok) {
          return res.status(400).json({
            error: `Could not fetch circular URL (HTTP ${fetched.status}).`,
          });
        }

        const contentType = (
          fetched.headers.get('content-type') || ''
        ).toLowerCase();
        const arrayBuf = await fetched.arrayBuffer();
        if (arrayBuf.byteLength > MAX_UPLOAD_BYTES) {
          return res.status(400).json({
            error: 'Remote circular exceeds the 10 MB size limit.',
          });
        }

        const buf = Buffer.from(arrayBuf);
        const looksLikePdf =
          contentType.includes('application/pdf') ||
          circularUrl.toLowerCase().includes('.pdf') ||
          buf.subarray(0, 4).toString('utf8') === '%PDF';

        if (looksLikePdf) {
          pdfBuffer = buf;
          try {
            extractedText = await extractPdfTextFromBuffer(buf);
          } catch {
            extractedText = '';
          }
        } else {
          const rawHtml = buf.toString('utf8');
          extractedText = stripHtmlToText(rawHtml);
        }
      } else {
        return res.status(400).json({
          error:
            'Please upload a PDF circular or provide an official circular URL.',
        });
      }

      if (!pdfBuffer && extractedText.length < 40) {
        return res.status(400).json({
          error:
            'Not enough readable text could be extracted from the circular URL.',
        });
      }

      const scheme = await extractSchemeWithGemini({
        text: extractedText,
        pdfBuffer,
        sourceUrl,
      });

      let savedTo: 'supabase' | 'fallback' = 'fallback';
      let dbWarning: string | undefined;

      if (supabaseAdmin) {
        const { error: upsertError } = await supabaseAdmin
          .from('schemes')
          .upsert(
            {
              id: scheme.id,
              name: scheme.name,
              level: scheme.level,
              state: scheme.state,
              domain: scheme.domain,
              summary: scheme.summary,
              official_url: scheme.official_url,
              required_documents: scheme.required_documents,
              criteria: scheme.criteria,
              translations: scheme.translations,
              updated_at: scheme.updated_at || new Date().toISOString(),
            },
            { onConflict: 'id' },
          );

        if (!upsertError) {
          savedTo = 'supabase';
        } else {
          dbWarning = `Parsed scheme but Supabase upsert failed (${upsertError.message}); stored in session catalog.`;
          upsertFallbackScheme(scheme);
        }
      } else {
        upsertFallbackScheme(scheme);
      }

      const latest = await fetchActiveSchemes();
      const matchedNotifications = await dispatchNotificationsForScheme(scheme);
      const dispatchSummary = await dispatchCitizenAlertsForScheme(scheme);

      return res.json({
        scheme,
        savedTo,
        schemes: latest.schemes,
        source: latest.source,
        supabaseConfigured,
        matchedNotifications,
        dispatchSummary,
        ...(dbWarning ? { warning: dbWarning } : {}),
      });
    } catch (err) {
      const status = isTransientGeminiError(err) ? 503 : 500;
      const message = formatGeminiErrorMessage(
        err,
        'Unexpected error while ingesting government circular.',
      );
      return res.status(status).json({ error: message });
    }
  };

  app.post(
    '/api/ingest',
    requireAdmin,
    upload.single('circularPdf'),
    handleCircularIngest,
  );

  app.post(
    '/api/circulars/ingest',
    requireAdmin,
    upload.single('circularPdf'),
    handleCircularIngest,
  );

  app.put('/api/schemes/:id', requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id.length > 120) {
        return res.status(400).json({ error: 'Invalid scheme ID.' });
      }

      const current = await fetchActiveSchemes();
      const existing = current.schemes.find((s) => s.id === id);
      if (!existing) {
        return res.status(404).json({ error: 'Scheme not found.' });
      }

      const sanitized = sanitizeSchemeUpdatePayload(
        existing,
        (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >,
      );
      if (sanitized.error || !sanitized.scheme) {
        return res
          .status(400)
          .json({ error: sanitized.error || 'Invalid scheme update payload.' });
      }

      const updated = sanitized.scheme;
      let savedTo: 'supabase' | 'fallback' = 'fallback';
      let dbWarning: string | undefined;

      if (supabaseAdmin) {
        const { error: upsertError } = await supabaseAdmin
          .from('schemes')
          .upsert(
            {
              id: updated.id,
              name: updated.name,
              level: updated.level,
              state: updated.state,
              domain: updated.domain,
              summary: updated.summary,
              official_url: updated.official_url,
              required_documents: updated.required_documents,
              criteria: updated.criteria,
              translations: updated.translations,
              updated_at: updated.updated_at || new Date().toISOString(),
            },
            { onConflict: 'id' },
          );
        if (!upsertError) {
          savedTo = 'supabase';
        } else {
          dbWarning = `Supabase update failed (${upsertError.message}); updated in session catalog.`;
          upsertFallbackScheme(updated);
        }
      } else {
        upsertFallbackScheme(updated);
      }

      const latest = await fetchActiveSchemes();
      return res.json({
        scheme: updated,
        savedTo,
        schemes: latest.schemes,
        source: latest.source,
        supabaseConfigured,
        ...(dbWarning ? { warning: dbWarning } : {}),
      });
    } catch (err) {
      return res.status(500).json({
        error:
          err instanceof Error ? err.message : 'Failed to update scheme record.',
      });
    }
  });

  app.post('/api/schemes', requireAdmin, async (req, res) => {
    try {
      const sanitized = sanitizeNewSchemePayload(
        (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >,
      );
      if (sanitized.error || !sanitized.scheme) {
        return res
          .status(400)
          .json({ error: sanitized.error || 'Invalid new scheme payload.' });
      }

      const scheme = sanitized.scheme;
      let savedTo: 'supabase' | 'fallback' = 'fallback';
      let dbWarning: string | undefined;

      if (supabaseAdmin) {
        const { error: upsertError } = await supabaseAdmin
          .from('schemes')
          .upsert(
            {
              id: scheme.id,
              name: scheme.name,
              level: scheme.level,
              state: scheme.state,
              domain: scheme.domain,
              summary: scheme.summary,
              official_url: scheme.official_url,
              required_documents: scheme.required_documents,
              criteria: scheme.criteria,
              translations: scheme.translations,
              updated_at: scheme.updated_at || new Date().toISOString(),
            },
            { onConflict: 'id' },
          );
        if (!upsertError) {
          savedTo = 'supabase';
        } else {
          dbWarning = `Supabase create failed (${upsertError.message}); stored in session catalog.`;
          upsertFallbackScheme(scheme);
        }
      } else {
        upsertFallbackScheme(scheme);
      }

      const latest = await fetchActiveSchemes();
      const matchedNotifications = await dispatchNotificationsForScheme(scheme);
      const dispatchSummary = await dispatchCitizenAlertsForScheme(scheme);

      return res.status(201).json({
        scheme,
        savedTo,
        schemes: latest.schemes,
        source: latest.source,
        supabaseConfigured,
        matchedNotifications,
        dispatchSummary,
        ...(dbWarning ? { warning: dbWarning } : {}),
      });
    } catch (err) {
      return res.status(500).json({
        error:
          err instanceof Error ? err.message : 'Failed to publish new scheme.',
      });
    }
  });

  app.post('/api/notifications/dispatch', requireAdmin, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
        schemeId?: unknown;
        scheme?: unknown;
      };
      const schemeId =
        typeof body.schemeId === 'string' ? body.schemeId.trim() : '';

      let targetScheme: Scheme | undefined;
      if (schemeId) {
        const active = await fetchActiveSchemes();
        targetScheme = active.schemes.find((s) => s.id === schemeId);
      } else if (body.scheme && typeof body.scheme === 'object') {
        const parsed = sanitizeNewSchemePayload(
          body.scheme as Record<string, unknown>,
        );
        if (parsed.error || !parsed.scheme) {
          return res
            .status(400)
            .json({ error: parsed.error || 'Invalid scheme payload.' });
        }
        targetScheme = parsed.scheme;
      }

      if (!targetScheme) {
        return res.status(404).json({
          error: 'Target scheme not found for alert dispatch.',
        });
      }

      const dispatchSummary = await dispatchCitizenAlertsForScheme(targetScheme);
      return res.json({
        ok: true,
        ...dispatchSummary,
      });
    } catch (err) {
      console.warn(
        '[Dispatch] Unexpected alert dispatch warning:',
        err instanceof Error ? err.message : err,
      );
      return res.status(500).json({
        error: 'Failed to dispatch citizen scheme alerts.',
      });
    }
  });

  app.delete('/api/schemes/:id', requireAdmin, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id || id.length > 120) {
        return res.status(400).json({ error: 'Invalid scheme ID.' });
      }

      const current = await fetchActiveSchemes();
      const existing = current.schemes.find((s) => s.id === id);
      if (!existing) {
        return res.status(404).json({ error: 'Scheme not found.' });
      }

      let deletedFrom: 'supabase' | 'fallback' = 'fallback';
      let dbWarning: string | undefined;

      if (supabaseAdmin) {
        const { error: delError } = await supabaseAdmin
          .from('schemes')
          .delete()
          .eq('id', id);
        if (!delError) {
          deletedFrom = 'supabase';
        } else {
          dbWarning = `Supabase delete failed (${delError.message}); removed from session catalog.`;
        }
      }

      const idx = fallbackCatalog.findIndex((s) => s.id === id);
      if (idx >= 0) {
        fallbackCatalog.splice(idx, 1);
      }

      const latest = await fetchActiveSchemes();
      return res.json({
        deletedId: id,
        deletedFrom,
        schemes: latest.schemes,
        source: latest.source,
        supabaseConfigured,
        ...(dbWarning ? { warning: dbWarning } : {}),
      });
    } catch (err) {
      return res.status(500).json({
        error:
          err instanceof Error ? err.message : 'Failed to delete scheme record.',
      });
    }
  });

  // Multer file-size error handler
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: err.message });
      }
      return next(err);
    },
  );

  const httpServer = http.createServer(app);
  let viteInstance: { close: () => Promise<void> } | null = null;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    viteInstance = vite;
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  let listenAttempts = 0;
  const MAX_LISTEN_ATTEMPTS = 8;

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && listenAttempts < MAX_LISTEN_ATTEMPTS) {
      listenAttempts += 1;
      console.warn(
        `Port ${PORT} busy during restart; retrying listen (${listenAttempts}/${MAX_LISTEN_ATTEMPTS})...`,
      );
      setTimeout(() => {
        httpServer.listen(PORT, '0.0.0.0');
      }, 400);
      return;
    }
    console.error('HTTP server failed to bind port:', err);
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, closing HTTP server gracefully...`);
    httpServer.close(() => {
      if (viteInstance) {
        viteInstance
          .close()
          .catch(() => {})
          .finally(() => process.exit(0));
      } else {
        process.exit(0);
      }
    });
    httpServer.closeAllConnections?.();
    setTimeout(() => process.exit(0), 1500).unref();
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Vidhana Soudha Scheme Finder listening on http://localhost:${PORT}`,
    );
  });
}

startServer();
