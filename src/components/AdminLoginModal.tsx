import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, KeyRound, Loader2, ShieldCheck, X } from 'lucide-react';
import type { UiDictionary } from '../utils/i18n.ts';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (token: string) => void;
  t: UiDictionary;
}

type AdminStatusMode = 'env' | 'claimed' | 'unclaimed';

export function AdminLoginModal({
  isOpen,
  onClose,
  onAuthenticated,
  t,
}: AdminLoginModalProps) {
  const [statusLoading, setStatusLoading] = useState(false);
  const [mode, setMode] = useState<AdminStatusMode>('env');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setStatusLoading(true);
    setError(null);
    setPassword('');
    setConfirmPassword('');

    fetch('/api/admin/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (
          data.mode === 'unclaimed' ||
          data.mode === 'claimed' ||
          data.mode === 'env'
        ) {
          setMode(data.mode);
        }
      })
      .catch(() => {
        // Default to login mode if status check fails
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      active = false;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isSetup = mode === 'unclaimed';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSetup) {
      if (password.length < 8) {
        setError(t.adminPasscodeTooShortMsg);
        return;
      }
      if (password !== confirmPassword) {
        setError(t.adminPasscodesMismatchMsg);
        return;
      }
    } else if (!password.trim()) {
      setError(t.adminPasscodeRequiredMsg);
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isSetup ? '/api/admin/bootstrap' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        throw new Error(data?.error || t.adminAuthFailedMsg);
      }
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.adminAuthFailedMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        className="w-full max-w-md rounded-xl border border-[#DFD8CA] bg-[#FBF9F5] p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D6CEBE] bg-white text-[#9A3412]">
              {isSetup ? (
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="admin-modal-title"
                className="font-display text-lg font-semibold text-[#1C1917]"
              >
                {isSetup ? t.adminSetupTitle : t.adminLoginTitle}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.adminCancelBtn}
            className="rounded-lg p-1.5 text-[#57534E] hover:bg-[#EFE9DD] hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#57534E]">
          {isSetup ? t.adminSetupSubtitle : t.adminLoginSubtitle}
        </p>

        {statusLoading ? (
          <div className="mt-6 flex items-center justify-center gap-2 py-6 text-xs text-[#57534E]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{t.adminCheckingConfigMsg}</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-passcode-input"
                className="mb-1.5 block text-xs font-semibold text-[#44403C]"
              >
                {t.adminPasscodeLabel}
              </label>
              <input
                id="admin-passcode-input"
                type="password"
                autoFocus
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            {isSetup && (
              <div>
                <label
                  htmlFor="admin-passcode-confirm"
                  className="mb-1.5 block text-xs font-semibold text-[#44403C]"
                >
                  {t.adminPasscodeConfirmLabel}
                </label>
                <input
                  id="admin-passcode-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError(null);
                  }}
                  className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-medium text-[#44403C] hover:bg-[#F3EFE8]"
              >
                {t.adminCancelBtn}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7C2D12] disabled:opacity-60"
              >
                {submitting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {isSetup ? t.adminSetupSubmitBtn : t.adminLoginSubmitBtn}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
