import { AlertTriangle, ArrowLeft, Database, HardDrive, LogOut, ShieldCheck } from 'lucide-react';
import type { Language, Scheme, SchemeNotification } from '../types/scheme.ts';
import type { UiDictionary } from '../utils/i18n.ts';
import { CircularReaderPanel } from './CircularReaderPanel.tsx';
import { AdminSchemeTable } from './AdminSchemeTable.tsx';
import { CriteriaReferenceSection } from './CriteriaReferenceSection.tsx';

interface AdminPortalViewProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: UiDictionary;
  dbSource: 'supabase' | 'fallback';
  supabaseConfigured: boolean;
  dbMessage?: string | null;
  schemes: Scheme[];
  adminToken: string;
  onCircularIngested: (
    ingestedScheme: Scheme,
    updatedSchemes: Scheme[],
    source: 'supabase' | 'fallback',
    matchedNotifications?: SchemeNotification[],
  ) => void;
  onSchemesChanged: (schemes: Scheme[], source: 'supabase' | 'fallback') => void;
  onReturnToPublic: () => void;
  onLogout: () => void;
  onUnauthorized: () => void;
}

const LANGUAGES: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिन्दी' },
];

export function AdminPortalView({
  language,
  onLanguageChange,
  t,
  dbSource,
  supabaseConfigured,
  dbMessage,
  schemes,
  adminToken,
  onCircularIngested,
  onSchemesChanged,
  onReturnToPublic,
  onLogout,
  onUnauthorized,
}: AdminPortalViewProps) {
  const isSupabaseLive = dbSource === 'supabase' && supabaseConfigured;

  return (
    <div lang={language} className="min-h-screen bg-[#F5F1EA] text-[#1C1917]">
      <header className="border-b border-[#DFD8CA] bg-[#FBF9F5]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-display text-lg font-semibold text-[#1C1917]">
              <ShieldCheck className="h-5 w-5 text-[#9A3412]" aria-hidden="true" />
              <span>Vidhana Soudha · {t.adminPortalBtn}</span>
            </span>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-medium ${
                isSupabaseLive ? 'text-[#14532D]' : 'text-[#78350F]'
              }`}
            >
              {isSupabaseLive ? (
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {isSupabaseLive
                  ? t.dbLiveLabel(schemes.length)
                  : t.dbFallbackLabel(schemes.length)}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label={t.languageLabel}
              className="inline-flex items-center rounded-lg border border-[#D6CEBE] bg-[#F3EFE8] p-1 shrink-0"
            >
              {LANGUAGES.map((item) => {
                const active = language === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => onLanguageChange(item.code)}
                    aria-pressed={active}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#1C1917] text-[#FBF9F5]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onReturnToPublic}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE8] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.adminReturnPublicBtn}</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#9A3412] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#7C2D12] whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.adminLogoutBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-8 sm:py-10">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#1C1917] sm:text-3xl">
            {t.adminPortalTitle}
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#57534E]">
            {t.adminPortalSubtitle}
          </p>
          {dbMessage && !isSupabaseLive && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#78350F]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
              <span>{dbMessage}</span>
            </div>
          )}
        </div>

        <CircularReaderPanel
          adminToken={adminToken}
          onCircularIngested={onCircularIngested}
          onUnauthorized={onUnauthorized}
          t={t}
        />

        <AdminSchemeTable
          schemes={schemes}
          adminToken={adminToken}
          onSchemesChanged={onSchemesChanged}
          onUnauthorized={onUnauthorized}
          t={t}
        />

        <CriteriaReferenceSection schemes={schemes} t={t} />
      </main>
    </div>
  );
}
