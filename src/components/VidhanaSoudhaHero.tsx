import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bookmark,
  Database,
  HardDrive,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import vidhanaSoudhaFallbackImg from '../assets/images/vidhana_soudha_photo_1796844419088.jpg';
import type { Language } from '../types/scheme.ts';
import type { UiDictionary } from '../utils/i18n.ts';

const WIKIMEDIA_VIDHANA_SOUDHA_URL =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Vidhan_Soudha_-_Bangalore.jpg?width=1280';

interface VidhanaSoudhaHeroProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: UiDictionary;
  dbSource: 'supabase' | 'fallback';
  supabaseConfigured: boolean;
  dbMessage?: string | null;
  schemeCount: number;
  isAdminAuthenticated: boolean;
  onOpenAdminPortal: () => void;
  citizenUserEmail: string | null;
  onOpenCitizenAlerts: () => void;
  activeView: 'public' | 'eligibility' | 'saved';
  savedCount: number;
  onOpenSavedSchemesView: () => void;
  onOpenEligibilityView: () => void;
  onNavigatePublicSection: (sectionId?: 'divisions' | 'scheme-chat') => void;
}

const LANGUAGES: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिन्दी' },
];

export function VidhanaSoudhaHero({
  language,
  onLanguageChange,
  t,
  dbSource,
  supabaseConfigured,
  dbMessage,
  schemeCount,
  isAdminAuthenticated,
  onOpenAdminPortal,
  citizenUserEmail,
  onOpenCitizenAlerts,
  activeView,
  savedCount,
  onOpenSavedSchemesView,
  onOpenEligibilityView,
  onNavigatePublicSection,
}: VidhanaSoudhaHeroProps) {
  const [heroPhotoSrc, setHeroPhotoSrc] = useState(WIKIMEDIA_VIDHANA_SOUDHA_URL);
  const isSupabaseLive = dbSource === 'supabase' && supabaseConfigured;

  return (
    <div className="no-print border-b border-[#E5E0D8] bg-[#FBF9F5]">
      {/* Clean 3-zone top navigation bar */}
      <header className="mx-auto flex max-w-7xl flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 px-4 py-3.5 sm:px-6 xl:px-8 border-b border-[#E5E0D8]">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigatePublicSection();
          }}
          className="font-display text-lg font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
        >
          {t.brandTitle}
        </a>

        <nav
          aria-label={t.primaryNavAriaLabel}
          className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-[13px] xl:text-sm font-medium text-[#57534E]"
        >
          <a
            href="#divisions"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePublicSection('divisions');
            }}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'public'
                ? 'text-[#1C1917] font-semibold'
                : 'hover:text-[#1C1917]'
            }`}
          >
            {t.navDivisions}
          </a>
          <a
            href="#eligibility"
            data-testid="nav-check-eligibility"
            onClick={(e) => {
              e.preventDefault();
              onOpenEligibilityView();
            }}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'eligibility'
                ? 'text-[#9A3412] font-semibold'
                : 'hover:text-[#1C1917]'
            }`}
          >
            {t.navEligibility}
          </a>
          <a
            href="#saved"
            data-testid="nav-saved-schemes"
            onClick={(e) => {
              e.preventDefault();
              onOpenSavedSchemesView();
            }}
            className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'saved'
                ? 'text-[#9A3412] font-semibold'
                : 'hover:text-[#1C1917]'
            }`}
          >
            <span>{t.navSavedSchemes}</span>
            <span
              data-testid="nav-saved-count"
              className="font-mono text-xs tabular-nums text-[#78716C]"
            >
              ({savedCount})
            </span>
          </a>
          <a
            href="#scheme-chat"
            onClick={(e) => {
              e.preventDefault();
              onNavigatePublicSection('scheme-chat');
            }}
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            {t.navAssistant}
          </a>
        </nav>

        <div className="flex min-w-0 max-w-full flex-wrap lg:flex-nowrap items-center gap-2">
          <button
            type="button"
            data-testid="mobile-saved-schemes-btn"
            onClick={onOpenSavedSchemesView}
            className={`lg:hidden inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'saved'
                ? 'border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]'
                : 'border-[#D6CEBE] bg-white text-[#1C1917] hover:border-[#9A3412] hover:text-[#9A3412]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.navSavedSchemes}</span>
            <span className="font-mono tabular-nums">({savedCount})</span>
          </button>
          <div
            role="group"
            aria-label={t.languageLabel}
            className="inline-flex max-w-full items-center rounded-lg border border-[#D6CEBE] bg-[#F3EFE8] p-1"
          >
            {LANGUAGES.map((item) => {
              const active = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onLanguageChange(item.code)}
                  aria-pressed={active}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                    active
                      ? 'bg-[#1C1917] text-[#FBF9F5] shadow-xs'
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
            data-testid="citizen-alerts-btn"
            onClick={onOpenCitizenAlerts}
            title={
              citizenUserEmail
                ? `${t.citizenAccountActiveBadgeLabel}: ${citizenUserEmail}`
                : t.citizenAlertsBtn
            }
            aria-label={
              citizenUserEmail
                ? `${t.citizenAccountActiveBadgeLabel}: ${citizenUserEmail}`
                : t.citizenAlertsBtn
            }
            className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
              citizenUserEmail
                ? 'border-[#14532D]/35 bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7]'
                : 'border-[#D6CEBE] bg-white text-[#1C1917] hover:border-[#9A3412] hover:text-[#9A3412]'
            }`}
          >
            {citizenUserEmail ? (
              <>
                <span
                  className="h-2 w-2 rounded-full bg-[#16A34A] shrink-0"
                  aria-hidden="true"
                />
                <span
                  data-testid="citizen-session-status-badge"
                  className="font-semibold text-[#14532D]"
                >
                  {t.citizenAccountActiveShortLabel}
                </span>
                <span aria-hidden="true" className="text-[#14532D]/50">
                  ·
                </span>
                <span
                  data-testid="citizen-header-email"
                  className="max-w-[110px] xl:max-w-[140px] truncate text-[#1C1917]"
                >
                  {citizenUserEmail}
                </span>
              </>
            ) : (
              <>
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.citizenAlertsBtn}</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="admin-login-btn"
            onClick={onOpenAdminPortal}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
              isAdminAuthenticated
                ? 'border-[#9A3412] bg-[#9A3412]/10 text-[#9A3412] hover:bg-[#9A3412]/15'
                : 'border-[#D6CEBE] bg-white text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917]'
            }`}
          >
            {isAdminAuthenticated ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {isAdminAuthenticated ? t.adminPortalBtn : t.adminLoginBtn}
            </span>
          </button>
        </div>
      </header>

      {/* Full-width Vidhana Soudha Architectural Hero (landing view only) */}
      {activeView === 'public' && (
        <section
          id="top"
          className="relative overflow-hidden bg-gradient-to-b from-[#F4EFE6] via-[#F9F7F3] to-[#FBF9F5]"
        >
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-8 lg:grid-cols-12 lg:py-14">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#57534E]">
                <span className="tracking-wide text-[#9A3412] font-semibold">
                  {t.heroEyebrow}
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span
                  data-testid="db-status-badge"
                  className={`inline-flex items-center gap-1.5 font-medium ${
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
                      ? t.dbLiveLabel(schemeCount)
                      : t.dbFallbackLabel(schemeCount)}
                  </span>
                </span>
              </div>

              <h1 className="font-display text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12] [text-wrap:balance]">
                {t.heroTitle}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-[#44403C]">
                {t.heroSubtitle}
              </p>

              {dbMessage && !isSupabaseLive && (
                <div
                  role="alert"
                  data-testid="db-status-message"
                  className="flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs leading-relaxed text-[#78350F]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                  <span>{dbMessage}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#eligibility"
                  data-testid="hero-check-eligibility-btn"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenEligibilityView();
                  }}
                  className="inline-flex items-center justify-center rounded-lg bg-[#9A3412] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7C2D12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412] whitespace-nowrap shrink-0"
                >
                  {t.checkEligibilityBtn}
                </a>
                <a
                  href="#divisions"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePublicSection('divisions');
                  }}
                  className="inline-flex items-center justify-center rounded-lg border border-[#D6CEBE] bg-white px-5 py-2.5 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C1917] whitespace-nowrap shrink-0"
                >
                  {t.navDivisions}
                </a>
              </div>
            </div>

            {/* High-Resolution Photograph of Vidhana Soudha, Bengaluru */}
            <div className="lg:col-span-5">
              <figure className="overflow-hidden rounded-xl border border-[#DFD8CA] bg-white p-2.5 shadow-xs">
                <div className="overflow-hidden rounded-lg bg-[#EFE9DD]">
                  <img
                    src={heroPhotoSrc}
                    alt={t.heroPhotoAlt}
                    referrerPolicy="no-referrer"
                    onError={() => {
                      if (heroPhotoSrc !== vidhanaSoudhaFallbackImg) {
                        setHeroPhotoSrc(vidhanaSoudhaFallbackImg);
                      }
                    }}
                    data-testid="vidhana-soudha-hero-photo"
                    className="aspect-[16/10] w-full object-cover object-center"
                  />
                </div>
                <figcaption className="px-1.5 pt-2.5 pb-1 text-center font-sans text-[9.5px] sm:text-[10.5px] font-medium leading-tight tracking-[0.04em] sm:tracking-[0.065em] text-[#57534E]">
                  {t.heroPhotoCaption}
                </figcaption>
              </figure>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
