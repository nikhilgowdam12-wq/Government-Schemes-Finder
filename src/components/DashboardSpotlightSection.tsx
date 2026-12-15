import { ArrowRight, Bookmark, BookmarkCheck, FileText } from 'lucide-react';
import type { Language, Scheme } from '../types/scheme.ts';
import {
  computeSchemeReadiness,
  getEffectiveSchemeDocuments,
} from '../utils/documentChecklist.ts';
import {
  formatLocaleDate,
  getLocalizedScheme,
  localizeDivisionName,
  type UiDictionary,
} from '../utils/i18n.ts';
import {
  computeCatalogStats,
  getRecentSchemes,
} from '../utils/schemeCatalogFilter.ts';
import { DocumentReadinessBar } from './DocumentReadinessBar.tsx';

interface DashboardSpotlightSectionProps {
  schemes: Scheme[];
  language: Language;
  t: UiDictionary;
  onViewSchemeDetails: (scheme: Scheme) => void;
  checkedDocs: Record<string, boolean>;
  onResetChecklist: (scheme: Scheme) => void;
  savedSchemeIds: string[];
  onToggleSaveScheme: (schemeId: string) => void;
}

export function DashboardSpotlightSection({
  schemes,
  language,
  t,
  onViewSchemeDetails,
  checkedDocs,
  onResetChecklist,
  savedSchemeIds,
  onToggleSaveScheme,
}: DashboardSpotlightSectionProps) {
  const stats = computeCatalogStats(schemes);
  const recentSchemes = getRecentSchemes(schemes, 3);

  const statItems = [
    {
      testId: 'stat-total-schemes',
      label: t.statsTotalSchemes,
      value: stats.totalSchemes,
      accentClass: 'text-[#1C1917]',
    },
    {
      testId: 'stat-state-schemes',
      label: t.statsStateSchemes,
      value: stats.stateSchemes,
      accentClass: 'text-[#9A3412]',
    },
    {
      testId: 'stat-central-schemes',
      label: t.statsCentralSchemes,
      value: stats.centralSchemes,
      accentClass: 'text-[#1E3A8A]',
    },
    {
      testId: 'stat-divisions-count',
      label: t.statsDivisions,
      value: stats.divisionsCount,
      accentClass: 'text-[#14532D]',
    },
  ];

  return (
    <>
      {/* 4-Column Live Stats Strip */}
      <section
        aria-label={t.statsTotalSchemes}
        data-testid="live-stats-strip"
        className="border-b border-[#E5E0D8] bg-white"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-[#E5E0D8] sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          {statItems.map((item) => (
            <div
              key={item.testId}
              data-testid={item.testId}
              className="flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-6"
            >
              <span className="text-xs font-medium text-[#57534E]">
                {item.label}
              </span>
              <span
                className={`mt-1.5 font-display text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${item.accentClass}`}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Recently Published Schemes Spotlight Row */}
      {recentSchemes.length > 0 && (
        <section
          aria-labelledby="recently-published-heading"
          data-testid="recent-schemes-spotlight"
          className="border-b border-[#E5E0D8] bg-[#FBF9F5]"
        >
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
            <div className="mb-6 flex flex-col gap-1.5">
              <h2
                id="recently-published-heading"
                className="font-display text-2xl font-semibold tracking-tight text-[#1C1917]"
              >
                {t.recentSchemesTitle}
              </h2>
              <p className="max-w-3xl text-sm leading-relaxed text-[#57534E]">
                {t.recentSchemesSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {recentSchemes.map((scheme) => {
                const localized = getLocalizedScheme(scheme, language);
                const domainLabel = localizeDivisionName(
                  scheme.domain,
                  t.divisionLabels,
                );
                const levelLabel =
                  scheme.level === 'state'
                    ? t.catalogLevelState
                    : t.catalogLevelCentral;
                const formattedDate = formatLocaleDate(scheme.updated_at, language);

                const effectiveDocs = getEffectiveSchemeDocuments(
                  scheme,
                  localized.required_documents,
                  language,
                );
                const isSaved = savedSchemeIds.includes(scheme.id);

                return (
                  <article
                    key={scheme.id}
                    data-testid={`recent-scheme-card-${scheme.id}`}
                    className="flex flex-col justify-between rounded-xl border border-[#DFD8CA] bg-white p-6 transition-colors hover:border-[#C7BEB0]"
                  >
                    <div>
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center rounded-md border border-[#E5E0D8] bg-[#F3EFE8] px-2.5 py-1 text-xs font-semibold text-[#44403C] whitespace-nowrap"
                        >
                          {domainLabel}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            scheme.level === 'state'
                              ? 'text-[#9A3412]'
                              : 'text-[#1E3A8A]'
                          }`}
                        >
                          {levelLabel}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-semibold leading-snug text-[#1C1917]">
                        {localized.name}
                      </h3>

                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#44403C]">
                        {localized.summary}
                      </p>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-[#F0ECE4] pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C]">
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="tabular-nums">
                            {effectiveDocs.length} {t.requiredDocsTitle}
                          </span>
                        </span>
                        {formattedDate && (
                          <span className="tabular-nums">
                            {t.updatedLabel} {formattedDate}
                          </span>
                        )}
                      </div>

                      <DocumentReadinessBar
                        scheme={scheme}
                        readiness={computeSchemeReadiness(scheme, checkedDocs)}
                        onResetChecklist={onResetChecklist}
                        t={t}
                        compact
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          data-testid={`spotlight-view-details-${scheme.id}`}
                          onClick={() => onViewSchemeDetails(scheme)}
                          className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#9A3412] hover:bg-[#FFF7ED] hover:text-[#9A3412] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412] whitespace-nowrap"
                        >
                          <span className="truncate">{t.viewDetailsDocsBtn}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          data-testid={`spotlight-save-btn-${scheme.id}`}
                          aria-pressed={isSaved}
                          aria-label={`${isSaved ? t.savedSchemeBtn : t.saveSchemeBtn}: ${localized.name}`}
                          onClick={() => onToggleSaveScheme(scheme.id)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                            isSaved
                              ? 'border-[#14532D]/40 bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7]'
                              : 'border-[#D6CEBE] bg-white text-[#44403C] hover:border-[#9A3412] hover:text-[#9A3412]'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{isSaved ? t.savedSchemeBtn : t.saveSchemeBtn}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
