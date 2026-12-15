import type { Language } from '../types/scheme.ts';

export interface BasicUserProfile {
  id: string;
  email: string | null;
  full_name: string | null;
}

export interface SupabaseUserLike {
  id?: string | null;
  email?: string | null;
  app_metadata?: {
    provider?: string | null;
    providers?: string[] | null;
  } | null;
  user_metadata?: {
    full_name?: unknown;
    name?: unknown;
    given_name?: unknown;
    family_name?: unknown;
  } | null;
  identities?: Array<{
    provider?: string | null;
    identity_data?: {
      full_name?: unknown;
      name?: unknown;
      given_name?: unknown;
      family_name?: unknown;
      email?: unknown;
    } | null;
  }> | null;
}

function cleanString(value: unknown, maxLen = 160): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/\s+/g, ' ').trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

export function extractFullNameFromUser(
  user: SupabaseUserLike | null | undefined,
): string | null {
  if (!user) return null;

  const meta = user.user_metadata;
  const directMeta =
    cleanString(meta?.full_name) ?? cleanString(meta?.name);
  if (directMeta) return directMeta;

  const given = cleanString(meta?.given_name, 80);
  const family = cleanString(meta?.family_name, 80);
  if (given || family) {
    return cleanString([given, family].filter(Boolean).join(' '));
  }

  if (Array.isArray(user.identities)) {
    for (const identity of user.identities) {
      const idData = identity?.identity_data;
      if (!idData) continue;
      const fromIdentity =
        cleanString(idData.full_name) ?? cleanString(idData.name);
      if (fromIdentity) return fromIdentity;
      const idGiven = cleanString(idData.given_name, 80);
      const idFamily = cleanString(idData.family_name, 80);
      if (idGiven || idFamily) {
        return cleanString([idGiven, idFamily].filter(Boolean).join(' '));
      }
    }
  }

  return null;
}

export function extractBasicProfileFromUser(
  user: SupabaseUserLike | null | undefined,
): BasicUserProfile | null {
  const id = cleanString(user?.id, 128);
  if (!id) return null;

  let email = cleanString(user?.email, 160);
  if (!email && Array.isArray(user?.identities)) {
    for (const identity of user.identities) {
      const idEmail = cleanString(identity?.identity_data?.email, 160);
      if (idEmail) {
        email = idEmail;
        break;
      }
    }
  }

  const fullName = extractFullNameFromUser(user);

  return {
    id,
    email,
    full_name: fullName,
  };
}

export function detectCitizenAuthMethod(
  user: SupabaseUserLike | null | undefined,
): 'google' | 'otp' {
  const provider = cleanString(user?.app_metadata?.provider, 40)?.toLowerCase();
  if (provider === 'google') return 'google';
  const providers = user?.app_metadata?.providers;
  if (
    Array.isArray(providers) &&
    providers.some((p) => String(p).toLowerCase() === 'google')
  ) {
    return 'google';
  }
  if (
    Array.isArray(user?.identities) &&
    user.identities.some(
      (i) => String(i?.provider || '').toLowerCase() === 'google',
    )
  ) {
    return 'google';
  }
  return 'otp';
}

export function isIgnorableProfilesSyncError(err: unknown): boolean {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message || '')
        : String(err ?? '');
  const lower = msg.toLowerCase();

  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '42703' ||
    code === '42501' ||
    lower.includes('profiles') ||
    lower.includes('does not exist') ||
    lower.includes('schema cache') ||
    lower.includes('permission denied') ||
    lower.includes('row-level security')
  );
}

export function formatCitizenSignedInHeaderLabel(
  email: string | null | undefined,
  activeShortLabel: string,
): { stateLabel: string; identifier: string } {
  const cleanEmail = cleanString(email, 160) || '';
  return {
    stateLabel: activeShortLabel,
    identifier: cleanEmail,
  };
}

export function formatCitizenOAuthErrorMessage(
  raw: unknown,
  language: Language,
): string {
  const fallbackByLang: Record<Language, string> = {
    en: 'Google sign-in is unavailable right now. Please use Email OTP below or try again shortly.',
    kn: 'Google ಸೈನ್-ಇನ್ ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಇಮೇಲ್ OTP ಬಳಸಿ ಅಥವಾ ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.',
    hi: 'Google साइन-इन अभी उपलब्ध नहीं है। कृपया नीचे ईमेल OTP का उपयोग करें या थोड़ी देर बाद पुनः प्रयास करें।',
  };
  const msg =
    raw instanceof Error
      ? raw.message
      : raw && typeof raw === 'object' && 'message' in raw
        ? String((raw as { message?: unknown }).message || '')
        : '';
  const lower = msg.toLowerCase();
  if (
    lower.includes('provider is not enabled') ||
    lower.includes('unsupported provider') ||
    lower.includes('oauth')
  ) {
    return fallbackByLang[language];
  }
  return fallbackByLang[language];
}

const syncedProfileFingerprints = new Set<string>();

export async function syncCitizenBasicProfile(
  user: SupabaseUserLike | null | undefined,
  accessToken: string | null | undefined,
  cache: Set<string> = syncedProfileFingerprints,
): Promise<boolean> {
  const profile = extractBasicProfileFromUser(user);
  if (!profile || !accessToken) return false;

  const fingerprint = `${profile.id}:${profile.email ?? ''}:${profile.full_name ?? ''}`;
  if (cache.has(fingerprint)) {
    return true;
  }

  try {
    const res = await fetch('/api/citizen/profile-sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        email: profile.email,
        full_name: profile.full_name,
      }),
    });

    if (res.ok) {
      cache.add(fingerprint);
      return true;
    }
    console.warn('[CitizenProfile] Background profile sync returned HTTP', res.status);
    return false;
  } catch (err) {
    console.warn(
      '[CitizenProfile] Background profile sync skipped:',
      err instanceof Error ? err.message : err,
    );
    return false;
  }
}
