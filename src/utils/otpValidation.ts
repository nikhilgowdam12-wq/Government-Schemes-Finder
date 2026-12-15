export function validateEmailOtpCode(raw: string): {
  valid: boolean;
  token: string;
  error?: string;
} {
  const token = raw.trim();
  if (!/^\d{6,8}$/.test(token)) {
    return {
      valid: false,
      token,
      error: 'Please enter the 6 to 8 digit verification code from your email.',
    };
  }
  return { valid: true, token };
}

const INTERNAL_ERROR_PATTERN =
  /supabase|schema cache|schema\.sql|postgres|pgrst|sql|relation\b|column\b|bigint|invalid input syntax|violates .* constraint|citizen_preferences|scheme_notifications_log|service_role|econn|unexpected token|fetch failed|error sending.*email|smtp|gotrue/i;

function extractErrorText(raw: unknown): string {
  const text =
    raw instanceof Error
      ? raw.message
      : typeof raw === 'string'
        ? raw
        : raw &&
            typeof raw === 'object' &&
            typeof (raw as { message?: unknown }).message === 'string'
          ? (raw as { message: string }).message
          : '';
  return text.trim();
}

export function isOtpEmailDeliveryError(raw: unknown): boolean {
  const text = extractErrorText(raw).toLowerCase();
  if (!text) return false;
  return (
    text.includes('error sending magic link email') ||
    text.includes('error sending confirmation email') ||
    text.includes('error sending recovery email') ||
    text.includes('error sending email') ||
    text.includes('smtp')
  );
}

export function formatCitizenOtpErrorMessage(
  raw: unknown,
  phase: 'send' | 'verify',
): string {
  const text = extractErrorText(raw);
  const lower = text.toLowerCase();

  if (
    lower.includes('rate limit') ||
    lower.includes('over_email_send_rate_limit') ||
    lower.includes('security purposes, you can only request this after') ||
    lower.includes('429')
  ) {
    return 'Too many verification requests right now. Please wait about a minute before trying again.';
  }

  if (phase === 'send') {
    if (isOtpEmailDeliveryError(text)) {
      return 'We could not deliver the verification email right now because the email service is temporarily unavailable or rate-limited. Please wait a few minutes and try again.';
    }
    if (lower.includes('signups not allowed')) {
      return 'Email sign-in is currently restricted for new addresses. Please check with the administrator.';
    }
    if (lower.includes('invalid') && lower.includes('email')) {
      return 'Please enter a valid email address.';
    }
    return sanitizeCitizenErrorMessage(
      text,
      'Unable to send verification code right now. Please try again shortly.',
    );
  }

  if (
    lower.includes('expired') ||
    lower.includes('invalid') ||
    lower.includes('token') ||
    lower.includes('otp')
  ) {
    return 'That verification code is invalid or has expired. Please request a new code and try again.';
  }

  return sanitizeCitizenErrorMessage(
    text,
    'Unable to verify your code right now. Please request a new code and try again.',
  );
}

export function sanitizeCitizenErrorMessage(
  raw: unknown,
  fallbackMessage: string,
): string {
  const trimmed = extractErrorText(raw);
  if (!trimmed || INTERNAL_ERROR_PATTERN.test(trimmed)) {
    return fallbackMessage;
  }
  return trimmed;
}

export const WELCOME_EMAIL_STORAGE_KEY = 'welcome_email_sent';

function resolveBrowserStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return null;
}

export function readWelcomeEmailSentMap(
  storage: Pick<Storage, 'getItem'> | null = resolveBrowserStorage(),
): Record<string, string> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(WELCOME_EMAIL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (k && typeof v === 'string' && v.trim()) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function hasSentWelcomeEmail(
  userId: string,
  storage: Pick<Storage, 'getItem'> | null = resolveBrowserStorage(),
): boolean {
  const normalizedId = userId.trim();
  if (!normalizedId) return false;
  const map = readWelcomeEmailSentMap(storage);
  return Boolean(map[normalizedId]);
}

export function markWelcomeEmailSent(
  userId: string,
  storage: Pick<Storage, 'getItem' | 'setItem'> | null = resolveBrowserStorage(),
  timestamp = new Date().toISOString(),
): void {
  const normalizedId = userId.trim();
  if (!normalizedId || !storage) return;
  try {
    const map = readWelcomeEmailSentMap(storage);
    map[normalizedId] = timestamp;
    storage.setItem(WELCOME_EMAIL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage write errors (e.g., quota or private browsing)
  }
}

export function shouldSendWelcomeEmailOnOtpVerify(
  user: { id?: string | null; email?: string | null } | null | undefined,
  storage: Pick<Storage, 'getItem'> | null = resolveBrowserStorage(),
): boolean {
  const userId = typeof user?.id === 'string' ? user.id.trim() : '';
  const email = typeof user?.email === 'string' ? user.email.trim() : '';
  if (!userId || !email) return false;
  return !hasSentWelcomeEmail(userId, storage);
}

