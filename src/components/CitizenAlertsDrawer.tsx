import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  Send,
  X,
} from 'lucide-react';
import type { Session, User } from '@supabase/supabase-js';
import type {
  CitizenPreferenceRecord,
  Language,
  SchemeLevel,
  SchemeNotificationLogEntry,
} from '../types/scheme.ts';
import { getBrowserSupabaseClient } from '../utils/browserSupabase.ts';
import {
  detectCitizenAuthMethod,
  extractFullNameFromUser,
  formatCitizenOAuthErrorMessage,
  syncCitizenBasicProfile,
  type SupabaseUserLike,
} from '../utils/citizenProfileSync.ts';
import {
  formatCitizenOtpErrorMessage,
  isOtpEmailDeliveryError,
  markWelcomeEmailSent,
  sanitizeCitizenErrorMessage,
  shouldSendWelcomeEmailOnOtpVerify,
  validateEmailOtpCode,
} from '../utils/otpValidation.ts';
import { isValidEmailAddress } from '../utils/rag.ts';
import { localizeDivisionName, type UiDictionary } from '../utils/i18n.ts';

interface CitizenAlertsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  session: Session | null;
  user: User | null;
  authConfigured: boolean;
  divisions: string[];
  appLanguage: Language;
  onLanguageChange: (lang: Language) => void;
  t: UiDictionary;
  onSaveSuccess?: (message: string) => void;
  onSignInToast?: (message: string) => void;
}

export function CitizenAlertsDrawer({
  isOpen,
  onClose,
  session,
  user,
  authConfigured,
  divisions,
  appLanguage,
  t,
  onSaveSuccess,
  onSignInToast,
}: CitizenAlertsDrawerProps) {
  // Email OTP Sign-In state
  const [loginEmail, setLoginEmail] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<string | null>(null);

  // Preferences state (Email-only alerts)
  const [loadingPrefs, setLoadingPrefs] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefEmail, setPrefEmail] = useState('');
  const [preferredLanguage, setPreferredLanguage] =
    useState<Language>(appLanguage);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [selectedLevels, setSelectedLevels] = useState<SchemeLevel[]>([
    'state',
    'central',
  ]);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [prefMessage, setPrefMessage] = useState<string | null>(null);
  const [prefError, setPrefError] = useState<string | null>(null);
  const [alertLogs, setAlertLogs] = useState<SchemeNotificationLogEntry[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !session?.access_token) return;
    let active = true;
    setLoadingPrefs(true);
    setPrefError(null);
    setPrefMessage(null);

    const headers = {
      Authorization: `Bearer ${session.access_token}`,
    };

    Promise.all([
      fetch('/api/citizen/preferences', { headers }).then((r) => r.json()),
      fetch('/api/citizen/notifications', { headers }).then((r) => r.json()),
    ])
      .then(([prefData, logData]) => {
        if (!active) return;
        const p = prefData?.preferences as CitizenPreferenceRecord | undefined;
        if (p) {
          setPrefEmail(p.email || user?.email || '');
          setPreferredLanguage(p.preferred_language || appLanguage);
          setSelectedDomains(Array.isArray(p.domains) ? p.domains : []);
          setSelectedLevels(
            Array.isArray(p.levels) && p.levels.length > 0
              ? p.levels
              : ['state', 'central'],
          );
          setEmailEnabled(
            typeof p.email_enabled === 'boolean' ? p.email_enabled : true,
          );
        } else {
          setPrefEmail(user?.email || '');
          setEmailEnabled(true);
        }

        if (prefData?.warning) {
          console.error('[CitizenAlerts] Preference load warning:', prefData.warning);
          setPrefError(
            sanitizeCitizenErrorMessage(prefData.warning, t.citizenPrefLoadErrorMsg),
          );
        }

        if (Array.isArray(logData?.logs)) {
          setAlertLogs(logData.logs);
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('[CitizenAlerts] Failed to load citizen preferences:', err);
        setPrefError(t.citizenPrefLoadErrorMsg);
      })
      .finally(() => {
        if (active) setLoadingPrefs(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, session?.access_token, user?.email, appLanguage, t.citizenPrefLoadErrorMsg]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthStatus(null);
    try {
      const { client } = await getBrowserSupabaseClient();
      if (!client) {
        console.warn('[CitizenAlerts] Auth client unavailable for Google sign-in.');
        setAuthError(t.citizenAuthUnavailableMsg);
        return;
      }

      const redirectTo =
        typeof window !== 'undefined' ? window.location.origin : undefined;

      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          ...(redirectTo ? { redirectTo } : {}),
        },
      });

      if (error) {
        console.warn('[CitizenAlerts] Google OAuth start failed:', error.message);
        setAuthError(formatCitizenOAuthErrorMessage(error, appLanguage));
      }
    } catch (err) {
      console.warn('[CitizenAlerts] Google OAuth exception:', err);
      setAuthError(formatCitizenOAuthErrorMessage(err, appLanguage));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim();
    if (!email) {
      setAuthError(t.citizenAuthEmailRequiredMsg);
      return;
    }

    setAuthBusy(true);
    setAuthError(null);
    setAuthStatus(null);
    try {
      const { client } = await getBrowserSupabaseClient();
      if (!client) {
        console.warn('[CitizenAlerts] Auth client unavailable for OTP request.');
        setAuthError(t.citizenAuthUnavailableMsg);
        return;
      }

      const redirectTo =
        typeof window !== 'undefined' ? window.location.origin : undefined;

      const { error } = await client.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          ...(redirectTo ? { emailRedirectTo: redirectTo } : {}),
        },
      });

      if (!error) {
        setOtpRequested(true);
        setAuthStatus(t.citizenOtpSentHint);
        return;
      }

      console.warn('[CitizenAlerts] signInWithOtp failed:', error.message);

      if (isOtpEmailDeliveryError(error.message)) {
        try {
          const fallbackRes = await fetch('/api/citizen/otp/fallback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, redirectTo }),
          });
          const fallbackData = (await fallbackRes.json().catch(() => null)) as {
            delivered?: boolean;
            error?: string;
          } | null;

          if (fallbackRes.ok && fallbackData?.delivered) {
            setOtpRequested(true);
            setAuthStatus(t.citizenOtpSentHint);
            return;
          }

          setAuthError(
            fallbackData?.error || formatCitizenOtpErrorMessage(error, 'send'),
          );
          return;
        } catch {
          setAuthError(formatCitizenOtpErrorMessage(error, 'send'));
          return;
        }
      }

      setAuthError(formatCitizenOtpErrorMessage(error, 'send'));
    } catch (err) {
      console.warn('[CitizenAlerts] OTP request exception:', err);
      setAuthError(formatCitizenOtpErrorMessage(err, 'send'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim();
    const check = validateEmailOtpCode(otpCode);
    if (!email || !check.valid) {
      setAuthError(check.error || t.citizenOtpInvalidMsg);
      return;
    }

    setAuthBusy(true);
    setAuthError(null);
    try {
      const { client } = await getBrowserSupabaseClient();
      if (!client) {
        console.warn('[CitizenAlerts] Auth client unavailable for OTP verification.');
        setAuthError(t.citizenAuthUnavailableMsg);
        return;
      }
      const { data, error } = await client.auth.verifyOtp({
        email,
        token: check.token,
        type: 'email',
      });
      if (error) {
        console.warn('[CitizenAlerts] verifyOtp failed:', error.message);
        setAuthError(formatCitizenOtpErrorMessage(error, 'verify'));
        return;
      }

      const verifiedUser = data?.user ?? null;
      const verifiedEmail = (verifiedUser?.email || email).trim();
      if (verifiedUser) {
        void syncCitizenBasicProfile(
          verifiedUser as SupabaseUserLike,
          data?.session?.access_token,
        );
      }

      const isFirstTimeWelcome = shouldSendWelcomeEmailOnOtpVerify({
        id: verifiedUser?.id,
        email: verifiedEmail,
      });

      if (isFirstTimeWelcome && verifiedUser?.id && verifiedEmail) {
        markWelcomeEmailSent(verifiedUser.id);

        if (typeof client.functions?.invoke === 'function') {
          try {
            void client.functions
              .invoke('send-registration-email', {
                body: { email: verifiedEmail },
              })
              .then(({ error: fnError }) => {
                if (fnError) {
                  console.warn(
                    '[CitizenAlerts] Registration email background invocation failed:',
                    fnError.message || fnError,
                  );
                }
              })
              .catch((fnErr: unknown) => {
                console.warn(
                  '[CitizenAlerts] Registration email background exception:',
                  fnErr,
                );
              });
          } catch (fnSyncErr) {
            console.warn(
              '[CitizenAlerts] Registration email background invocation skipped:',
              fnSyncErr,
            );
          }
        }

        onSignInToast?.(t.citizenSignedInWelcomeToast(verifiedEmail));
      } else if (verifiedEmail) {
        onSignInToast?.(t.citizenSignedInReturningToast(verifiedEmail));
      }

      setOtpRequested(false);
      setOtpCode('');
      setAuthStatus(null);
    } catch (err) {
      console.warn('[CitizenAlerts] OTP verification exception:', err);
      setAuthError(formatCitizenOtpErrorMessage(err, 'verify'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const { client } = await getBrowserSupabaseClient();
      if (client) {
        await client.auth.signOut();
      }
      setOtpRequested(false);
      setOtpCode('');
      setAuthStatus(null);
      setPrefMessage(null);
      setPrefError(null);
      setAlertLogs([]);
    } catch (err) {
      console.error('[CitizenAlerts] Sign-out error:', err);
      setAuthError(t.citizenSignOutErrorMsg);
    } finally {
      setAuthBusy(false);
    }
  };

  const toggleDomain = (domain: string) => {
    setSelectedDomains((prev) =>
      prev.includes(domain)
        ? prev.filter((d) => d !== domain)
        : [...prev, domain],
    );
  };

  const toggleLevel = (level: SchemeLevel) => {
    setSelectedLevels((prev) =>
      prev.includes(level)
        ? prev.filter((l) => l !== level)
        : [...prev, level],
    );
  };

  const handleSavePreferences = async (e: FormEvent) => {
    e.preventDefault();
    if (!session?.access_token) return;

    const effectiveEmail = (prefEmail.trim() || user?.email || '').trim();
    if (prefEmail.trim() && !isValidEmailAddress(prefEmail.trim())) {
      setPrefMessage(null);
      setPrefError(t.citizenPrefInvalidEmailMsg);
      return;
    }
    if (emailEnabled && !effectiveEmail) {
      setPrefMessage(null);
      setPrefError(t.citizenPrefEmailRequiredMsg);
      return;
    }
    if (emailEnabled && selectedLevels.length === 0) {
      setPrefMessage(null);
      setPrefError(t.citizenPrefLevelRequiredMsg);
      return;
    }

    setSavingPrefs(true);
    setPrefError(null);
    setPrefMessage(null);

    try {
      const res = await fetch('/api/citizen/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          email: prefEmail,
          preferred_language: preferredLanguage,
          domains: selectedDomains,
          levels: selectedLevels,
          email_enabled: emailEnabled,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const rawErr = data?.error || `HTTP ${res.status}`;
        if (res.status >= 500) {
          console.error('[CitizenAlerts] Save preferences failed:', rawErr);
        } else {
          console.warn('[CitizenAlerts] Save preferences rejected:', rawErr);
        }
        setPrefError(
          sanitizeCitizenErrorMessage(rawErr, t.citizenPrefSaveErrorMsg),
        );
        return;
      }

      if (data?.warning) {
        console.warn('[CitizenAlerts] Save preferences warning:', data.warning);
        setPrefError(
          sanitizeCitizenErrorMessage(data.warning, t.citizenPrefSaveErrorMsg),
        );
      } else {
        setPrefMessage(null);
        setPrefError(null);
        if (onSaveSuccess) {
          onSaveSuccess(t.citizenPrefSavedToast);
        }
        onClose();
      }
    } catch (err) {
      console.error('[CitizenAlerts] Save preferences exception:', err);
      setPrefError(
        sanitizeCitizenErrorMessage(err, t.citizenPrefSaveErrorMsg),
      );
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/50 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="citizen-alerts-drawer-title"
        data-testid="citizen-alerts-drawer"
        className="flex h-full w-full max-w-lg flex-col border-l border-[#DFD8CA] bg-[#FBF9F5] shadow-xl"
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] bg-white px-6 py-4">
          <div className="flex items-start gap-2.5">
            <Bell className="mt-1 h-5 w-5 shrink-0 text-[#9A3412]" aria-hidden="true" />
            <div>
              <h2
                id="citizen-alerts-drawer-title"
                className="font-display text-lg font-semibold text-[#1C1917]"
              >
                {t.citizenDrawerTitle}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#57534E]">
                {t.citizenDrawerSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.adminCancelBtn}
            className="rounded-lg p-1.5 text-[#57534E] hover:bg-[#F3EFE8] hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {!session || !user ? (
            <div className="rounded-xl border border-[#DFD8CA] bg-white p-5 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#1C1917]">
                  {t.citizenSignInTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                  {t.citizenSignInSubtitle}
                </p>
              </div>

              {!authConfigured && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#78350F]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.citizenAuthUnavailableMsg}</span>
                </div>
              )}

              {!otpRequested ? (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={authBusy || !authConfigured}
                    data-testid="citizen-google-signin-btn"
                    className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#D6CEBE] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE8] disabled:opacity-50"
                  >
                    <svg
                      className="h-4 w-4 shrink-0"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>{t.citizenContinueGoogleBtn}</span>
                  </button>

                  <div className="flex items-center gap-3 text-[11px] font-medium text-[#78716C]">
                    <span className="h-px flex-1 bg-[#E5E0D8]" />
                    <span>{t.citizenAuthOrDivider}</span>
                    <span className="h-px flex-1 bg-[#E5E0D8]" />
                  </div>

                  <form onSubmit={handleSendOtp} className="space-y-3">
                    <div>
                      <label
                        htmlFor="citizen-login-email"
                        className="mb-1 block text-xs font-semibold text-[#44403C]"
                      >
                        {t.citizenAuthEmailLabel}
                      </label>
                      <input
                        id="citizen-login-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="citizen@example.com"
                        className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#9A3412] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={authBusy || !authConfigured}
                      data-testid="citizen-send-otp-btn"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#9A3412] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7C2D12] disabled:opacity-50"
                    >
                      {authBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{t.citizenSendOtpBtn}</span>
                    </button>
                  </form>
                </div>
              ) : (
                <form
                  onSubmit={handleVerifyOtp}
                  className="space-y-3"
                  data-testid="citizen-otp-verify-form"
                >
                  {authStatus && (
                    <div
                      role="status"
                      className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs leading-relaxed text-[#1E3A8A]"
                    >
                      <p>{authStatus}</p>
                      <p className="mt-0.5 font-semibold">{loginEmail.trim()}</p>
                    </div>
                  )}
                  <div>
                    <label
                      htmlFor="citizen-otp-code"
                      className="mb-1 block text-xs font-semibold text-[#44403C]"
                    >
                      {t.citizenOtpCodeLabel}
                    </label>
                    <input
                      id="citizen-otp-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      minLength={6}
                      maxLength={8}
                      pattern="[0-9]{6,8}"
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8))
                      }
                      placeholder="123456"
                      className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 font-mono text-sm tracking-widest text-[#1C1917] focus:border-[#9A3412] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="submit"
                      disabled={authBusy}
                      data-testid="citizen-verify-otp-btn"
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#1C1917] px-4 py-2 text-xs font-semibold text-white hover:bg-[#292524] disabled:opacity-50"
                    >
                      {authBusy && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>{t.citizenVerifyOtpBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpRequested(false);
                        setOtpCode('');
                        setAuthStatus(null);
                        setAuthError(null);
                      }}
                      className="rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#F3EFE8]"
                    >
                      {t.citizenUseAnotherEmailBtn}
                    </button>
                  </div>
                </form>
              )}

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Signed-In Citizen Status Banner */}
              {(() => {
                const userLike = user as SupabaseUserLike;
                const fullName = extractFullNameFromUser(userLike);
                const authMethod = detectCitizenAuthMethod(userLike);
                const authMethodLabel =
                  authMethod === 'google'
                    ? t.citizenAuthMethodGoogle
                    : t.citizenAuthMethodOtp;

                return (
                  <div
                    data-testid="citizen-drawer-status-card"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3.5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          data-testid="citizen-drawer-account-state"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#14532D]"
                        >
                          <span
                            className="h-2 w-2 rounded-full bg-[#16A34A]"
                            aria-hidden="true"
                          />
                          <span>{t.citizenAccountActiveBadgeLabel}</span>
                        </span>
                        <span className="text-[11px] font-medium text-[#166534]">
                          {authMethodLabel}
                        </span>
                      </div>
                      {fullName && (
                        <p
                          data-testid="citizen-signed-in-name"
                          className="truncate text-xs font-medium text-[#14532D]"
                        >
                          {fullName}
                        </p>
                      )}
                      <p
                        data-testid="citizen-signed-in-email"
                        className="truncate text-sm font-semibold text-[#1C1917]"
                      >
                        {user.email || user.id}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="citizen-signout-btn"
                      onClick={handleSignOut}
                      disabled={authBusy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE8]"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.citizenSignOutBtn}</span>
                    </button>
                  </div>
                );
              })()}

              {loadingPrefs ? (
                <div className="flex items-center gap-2 text-xs text-[#57534E]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{t.citizenPrefLoadingMsg}</span>
                </div>
              ) : (
                <form
                  onSubmit={handleSavePreferences}
                  className="rounded-xl border border-[#DFD8CA] bg-white p-5 space-y-5"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="citizen-pref-email"
                        className="mb-1 block text-xs font-semibold text-[#44403C]"
                      >
                        {t.citizenPrefEmailLabel}
                      </label>
                      <input
                        id="citizen-pref-email"
                        type="email"
                        value={prefEmail}
                        onChange={(e) => setPrefEmail(e.target.value)}
                        placeholder="citizen@example.com"
                        className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#9A3412] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="citizen-pref-lang"
                        className="mb-1 block text-xs font-semibold text-[#44403C]"
                      >
                        {t.citizenPrefLangLabel}
                      </label>
                      <select
                        id="citizen-pref-lang"
                        value={preferredLanguage}
                        onChange={(e) =>
                          setPreferredLanguage(e.target.value as Language)
                        }
                        className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#9A3412] focus:outline-none"
                      >
                        <option value="en">English (en)</option>
                        <option value="kn">ಕನ್ನಡ (kn)</option>
                        <option value="hi">हिन्दी (hi)</option>
                      </select>
                    </div>
                  </div>

                  {/* Scheme Divisions Multi-Select */}
                  <div>
                    <p className="text-xs font-semibold text-[#44403C]">
                      {t.citizenPrefDomainsLabel}
                    </p>
                    <p className="mt-0.5 mb-2 text-[11px] text-[#78716C]">
                      {t.citizenPrefDomainsHint}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {divisions.map((division) => {
                        const checked = selectedDomains.includes(division);
                        const label = localizeDivisionName(
                          division,
                          t.divisionLabels,
                        );
                        return (
                          <label
                            key={division}
                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                              checked
                                ? 'border-[#9A3412] bg-[#FFF7ED] font-semibold text-[#9A3412]'
                                : 'border-[#E5E0D8] bg-[#FBF9F5] text-[#44403C] hover:border-[#D6CEBE]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleDomain(division)}
                              className="h-3.5 w-3.5 rounded border-[#D6CEBE] text-[#9A3412]"
                            />
                            <span className="leading-snug">{label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scheme Levels */}
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[#44403C]">
                      {t.citizenPrefLevelsLabel}
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {(['state', 'central'] as const).map((lvl) => {
                        const checked = selectedLevels.includes(lvl);
                        return (
                          <label
                            key={lvl}
                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs ${
                              checked
                                ? 'border-[#1E3A8A] bg-[#EFF6FF] font-semibold text-[#1E3A8A]'
                                : 'border-[#E5E0D8] bg-[#FBF9F5] text-[#44403C]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleLevel(lvl)}
                              className="h-3.5 w-3.5 rounded border-[#D6CEBE] text-[#1E3A8A]"
                            />
                            <span>{t.levelLabels[lvl]}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Email Notification Toggle */}
                  <div className="border-t border-[#F0ECE4] pt-4">
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#E5E0D8] bg-[#FBF9F5] px-3.5 py-2.5">
                      <span className="flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
                        <Mail className="h-4 w-4 text-[#9A3412]" aria-hidden="true" />
                        <span>{t.citizenPrefEmailToggle}</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={emailEnabled}
                        onChange={(e) => setEmailEnabled(e.target.checked)}
                        className="h-4 w-4 rounded border-[#D6CEBE] text-[#9A3412]"
                      />
                    </label>
                  </div>

                  {prefError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{prefError}</span>
                    </div>
                  )}

                  {prefMessage && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#14532D]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{prefMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={savingPrefs}
                    data-testid="citizen-save-prefs-btn"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#9A3412] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7C2D12] disabled:opacity-50"
                  >
                    {savingPrefs && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>{t.citizenPrefSaveBtn}</span>
                  </button>
                </form>
              )}

              {/* Dispatched Alert History */}
              <div className="rounded-xl border border-[#DFD8CA] bg-white p-5 space-y-3">
                <h3 className="font-display text-sm font-semibold text-[#1C1917]">
                  {t.citizenAlertHistoryTitle}
                </h3>
                {alertLogs.length === 0 ? (
                  <p className="text-xs text-[#78716C]">
                    {t.citizenAlertHistoryEmpty}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {alertLogs.map((log) => (
                      <li
                        key={log.id}
                        className="rounded-lg border border-[#E5E0D8] bg-[#FBF9F5] p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#1C1917]">
                            {log.scheme_id}
                          </span>
                          <span className="rounded bg-[#F3EFE8] px-2 py-0.5 font-mono text-[11px] uppercase text-[#44403C]">
                            {log.channel}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#57534E]">
                          {t.citizenAlertStatusLabels[log.status] ??
                            t.citizenAlertStatusLabels.logged_provider_unconfigured}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
