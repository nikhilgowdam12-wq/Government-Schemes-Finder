import { useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  ChevronDown,
  ExternalLink,
  FileText,
  GraduationCap,
  HeartPulse,
  Landmark,
  Search,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import type { Language, Scheme } from '../types/scheme.ts';
import {
  computeSchemeReadiness,
  getEffectiveSchemeDocuments,
} from '../utils/documentChecklist.ts';
import {
  getLocalizedScheme,
  localizeDivisionName,
  localizeStateName,
  type UiDictionary,
} from '../utils/i18n.ts';
import { isSafePublicHttpUrl } from '../utils/circularParser.ts';
import {
  filterCatalogSchemes,
  getDivisionSummaries,
  getHighlightedDivisionForCitizenGroup,
  type CitizenGroupFilter,
  type GovernmentLevelFilter,
} from '../utils/schemeCatalogFilter.ts';
import { DocumentReadinessBar } from './DocumentReadinessBar.tsx';

interface SchemeDivisionsSectionProps {
  schemes: Scheme[];
  divisions: string[];
  selectedDivision: string;
  onSelectDivision: (division: string) => void;
  language: Language;
  t: UiDictionary;
  onViewSchemeDetails: (scheme: Scheme) => void;
  checkedDocs: Record<string, boolean>;
  onToggleDocument: (docKey: string) => void;
  onResetChecklist: (scheme: Scheme) => void;
  savedSchemeIds: string[];
  onToggleSaveScheme: (schemeId: string) => void;
}

const CITIZEN_GROUPS: Array<Exclude<CitizenGroupFilter, 'all'>> = [
  'students',
  'women',
  'farmers',
  'disability',
  'msme',
  'health',
];

function getDivisionIcon(division: string) {
  switch (division) {
    case 'Health':
      return HeartPulse;
    case 'Disability':
      return Accessibility;
    case 'Women & Child Welfare':
      return Users;
    case 'Agriculture & Rural Development':
      return Sprout;
    case 'Education & Scholarships':
      return GraduationCap;
    case 'MSME/Entrepreneurship':
      return Briefcase;
    default:
      return Landmark;
  }
}

function slugifyDivisionTestId(division: string): string {
  return division
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function SchemeDivisionsSection({
  schemes,
  divisions,
  selectedDivision,
  onSelectDivision,
  language,
  t,
  onViewSchemeDetails,
  checkedDocs,
  onToggleDocument,
  onResetChecklist,
  savedSchemeIds,
  onToggleSaveScheme,
}: SchemeDivisionsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [govLevelFilter, setGovLevelFilter] =
    useState<GovernmentLevelFilter>('all');
  const [citizenGroupFilter, setCitizenGroupFilter] =
    useState<CitizenGroupFilter>('all');

  const hasSearchQuery = searchQuery.trim().length > 0;
  const showDirectSearchResults =
    hasSearchQuery ||
    (govLevelFilter !== 'all' &&
      citizenGroupFilter === 'all' &&
      selectedDivision === 'ALL');

  const searchMatchingSchemes = showDirectSearchResults
    ? filterCatalogSchemes(schemes, {
        division: 'ALL',
        level: govLevelFilter,
        citizenGroup: citizenGroupFilter,
        query: searchQuery,
      })
    : [];

  const divisionSummaries = getDivisionSummaries(schemes, divisions);
  const highlightedGroupDivision =
    getHighlightedDivisionForCitizenGroup(citizenGroupFilter);
  const activeDivision =
    selectedDivision !== 'ALL'
      ? selectedDivision
      : highlightedGroupDivision ?? 'ALL';
  const activeDivisionSummary =
    divisionSummaries.find((d) => d.division === activeDivision) ?? null;
  const otherDivisionSummaries = divisionSummaries.filter(
    (d) => d.division !== activeDivision,
  );

  const expandedSchemes =
    activeDivision !== 'ALL'
      ? filterCatalogSchemes(schemes, {
          division: citizenGroupFilter !== 'all' ? 'ALL' : activeDivision,
          level: govLevelFilter,
          citizenGroup: citizenGroupFilter,
          query: '',
        })
      : [];

  const handleResetFilters = () => {
    setSearchQuery('');
    setGovLevelFilter('all');
    setCitizenGroupFilter('all');
    onSelectDivision('ALL');
  };

  const renderSchemeCard = (scheme: Scheme) => {
    const localized = getLocalizedScheme(scheme, language);
    const domainLabel = localizeDivisionName(scheme.domain, t.divisionLabels);
    const levelLabel = t.levelLabels[scheme.level];
    const stateLabel = localizeStateName(scheme.state, language);
    const safeUrl = isSafePublicHttpUrl(scheme.official_url)
      ? scheme.official_url
      : undefined;
    const isSaved = savedSchemeIds.includes(scheme.id);
    const effectiveDocs = getEffectiveSchemeDocuments(
      scheme,
      localized.required_documents,
      language,
    );

    return (
      <article
        key={scheme.id}
        data-testid={`scheme-card-${scheme.id}`}
        className="flex flex-col justify-between rounded-xl border border-[#E5E0D8] bg-white p-6 transition-colors hover:border-[#C7BEB0]"
      >
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#78716C]">
            <span
              className={
                scheme.level === 'state'
                  ? 'font-semibold text-[#9A3412]'
                  : 'font-semibold text-[#1E3A8A]'
              }
            >
              {levelLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{stateLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{domainLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {t.criteriaCountLabel(scheme.criteria.length)}
            </span>
          </div>

          <h4 className="font-display text-lg font-semibold leading-snug text-[#1C1917]">
            {localized.name}
          </h4>

          <p className="mt-2.5 text-sm leading-relaxed text-[#44403C]">
            {localized.summary}
          </p>

          {effectiveDocs.length > 0 && (() => {
            const readiness = computeSchemeReadiness(scheme, checkedDocs);
            return (
              <div className="mt-4 border-t border-[#F0ECE4] pt-3.5 space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.requiredDocsTitle}</span>
                </p>
                <DocumentReadinessBar
                  scheme={scheme}
                  readiness={readiness}
                  onResetChecklist={onResetChecklist}
                  t={t}
                  compact
                />
                <ul className="space-y-1.5 text-xs leading-relaxed text-[#57534E]">
                  {effectiveDocs.map((doc, idx) => {
                    const docKey = readiness.keys[idx];
                    const isChecked = readiness.checkedIndices[idx];
                    return (
                      <li key={idx}>
                        <label className="flex cursor-pointer items-start gap-2 rounded px-1 py-0.5 transition-colors hover:bg-[#FBF9F5]">
                          <input
                            type="checkbox"
                            data-testid={`card-doc-checkbox-${scheme.id}-${idx}`}
                            checked={isChecked}
                            onChange={() => onToggleDocument(docKey)}
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[#D6CEBE] accent-[#14532D]"
                          />
                          <span
                            className={
                              isChecked
                                ? 'text-[#14532D] line-through decoration-[#14532D]/40'
                                : ''
                            }
                          >
                            {doc}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })()}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0ECE4] pt-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onViewSchemeDetails(scheme)}
              className="text-xs font-semibold text-[#9A3412] hover:text-[#7C2D12] hover:underline whitespace-nowrap"
            >
              {t.viewDetailsDocsBtn}
            </button>

            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:text-[#172554] hover:underline whitespace-nowrap"
              >
                <span>{t.officialPortalCta}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>

          <button
            type="button"
            data-testid={`division-save-btn-${scheme.id}`}
            aria-pressed={isSaved}
            aria-label={`${isSaved ? t.savedSchemeBtn : t.saveSchemeBtn}: ${localized.name}`}
            onClick={() => onToggleSaveScheme(scheme.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
              isSaved
                ? 'border-[#14532D]/40 bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7]'
                : 'border-[#D6CEBE] bg-[#FBF9F5] text-[#44403C] hover:border-[#9A3412] hover:text-[#9A3412]'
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
      </article>
    );
  };

  return (
    <section
      id="divisions"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-8 border-b border-[#E5E0D8]"
    >
      <div className="mb-6 flex flex-col gap-2">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-3xl">
          {t.divisionsTitle}
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-[#57534E] sm:text-base">
          {t.divisionsSubtitle}
        </p>
      </div>

      {/* Instant Search Bar & Quick-Filter Chips */}
      <div className="mb-8 rounded-xl border border-[#DFD8CA] bg-[#FBF9F5] p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]"
            aria-hidden="true"
          />
          <input
            type="text"
            role="searchbox"
            data-testid="catalog-search-input"
            aria-label={t.catalogSearchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.catalogSearchPlaceholder}
            className="w-full rounded-lg border border-[#D6CEBE] bg-white py-2.5 pl-10 pr-10 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#9A3412] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.clearFiltersBtn}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#78716C] hover:bg-[#F3EFE8] hover:text-[#1C1917]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Government Level Quick-Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#57534E] mr-1">
              {t.catalogLevelFilterLabel}:
            </span>
            {(
              [
                { key: 'all', label: t.catalogLevelAll },
                { key: 'state', label: t.catalogLevelState },
                { key: 'central', label: t.catalogLevelCentral },
              ] as const
            ).map((opt) => {
              const active = govLevelFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  data-testid={`level-chip-${opt.key}`}
                  aria-pressed={active}
                  onClick={() => setGovLevelFilter(opt.key)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412] ${
                    active
                      ? opt.key === 'central'
                        ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                        : opt.key === 'state'
                          ? 'border-[#9A3412] bg-[#9A3412] text-white'
                          : 'border-[#1C1917] bg-[#1C1917] text-[#FBF9F5]'
                      : 'border-[#D6CEBE] bg-white text-[#44403C] hover:border-[#A89F91] hover:text-[#1C1917]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Citizen Group Quick-Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#57534E] mr-1">
              {t.catalogCitizenGroupLabel}:
            </span>
            {CITIZEN_GROUPS.map((group) => {
              const active = citizenGroupFilter === group;
              return (
                <button
                  key={group}
                  type="button"
                  data-testid={`group-chip-${group}`}
                  aria-pressed={active}
                  onClick={() => {
                    onSelectDivision('ALL');
                    setCitizenGroupFilter((prev) =>
                      prev === group ? 'all' : group,
                    );
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412] ${
                    active
                      ? 'border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]'
                      : 'border-[#D6CEBE] bg-white text-[#44403C] hover:border-[#A89F91] hover:text-[#1C1917]'
                  }`}
                >
                  {t.citizenGroupLabels[group]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mode 1: Direct Keyword Search or Level-Only Filter Results Across Divisions */}
      {showDirectSearchResults ? (
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
            <span data-testid="catalog-results-count" className="tabular-nums">
              {t.showingCountLabel(searchMatchingSchemes.length, schemes.length)}
            </span>
            <button
              type="button"
              data-testid="clear-catalog-filters-btn"
              onClick={handleResetFilters}
              className="font-semibold text-[#9A3412] hover:underline"
            >
              {t.clearFiltersBtn}
            </button>
          </div>

          {searchMatchingSchemes.length === 0 ? (
            <div className="rounded-xl border border-[#E5E0D8] bg-white p-8 text-center space-y-3">
              <p className="text-sm text-[#57534E]">{t.noMatchingSchemes}</p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center justify-center rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE8]"
              >
                {t.clearFiltersBtn}
              </button>
            </div>
          ) : (
            <div
              data-testid="scheme-cards-grid"
              className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {searchMatchingSchemes.map((scheme) => renderSchemeCard(scheme))}
            </div>
          )}
        </div>
      ) : activeDivision === 'ALL' ? (
        /* Mode 2: Clean Default State — Balanced 6-Card Welfare Divisions Grid (No Schemes Expanded) */
        <div
          data-testid="division-cards-grid"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 items-stretch"
        >
          {divisionSummaries.map((item) => {
            const Icon = getDivisionIcon(item.division);
            const label = localizeDivisionName(item.division, t.divisionLabels);
            const description = t.divisionDescriptions[item.division] ?? '';
            const slug = slugifyDivisionTestId(item.division);

            return (
              <button
                key={item.division}
                type="button"
                data-testid={`division-card-${slug}`}
                aria-expanded={false}
                onClick={() => {
                  setCitizenGroupFilter('all');
                  onSelectDivision(item.division);
                }}
                className="group flex h-full flex-col justify-between rounded-xl border border-[#DFD8CA] bg-white p-5 text-left transition-colors hover:border-[#9A3412]/70 hover:bg-[#FBF9F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412]"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E0D8] bg-[#FBF9F5] text-[#9A3412] transition-colors group-hover:border-[#9A3412]/30">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>

                    <span className="rounded-md border border-[#E5E0D8] bg-[#F3EFE8] px-2.5 py-1 text-xs font-semibold tabular-nums whitespace-nowrap text-[#44403C]">
                      {t.schemeCountBadge(item.count)}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-semibold leading-snug text-[#1C1917]">
                    {label}
                  </h3>

                  {description && (
                    <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">
                      {description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#F0ECE4] pt-3 text-xs font-semibold">
                  <span className="text-[#44403C] group-hover:text-[#9A3412]">
                    {t.divisionExpandCta}
                  </span>
                  <ChevronDown
                    className="h-4 w-4 text-[#78716C] group-hover:text-[#9A3412]"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        /* Mode 3: Focused Division Inline View — Compact Switcher + Highlighted Division + Schemes Underneath */
        <div
          data-testid="expanded-division-panel"
          className="space-y-5"
        >
          {/* Compact Horizontal Bar: "← All Divisions (6)" + Quick-Switch Pills for Other 5 Divisions */}
          <div
            data-testid="division-switcher-bar"
            className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E0D8] bg-[#FBF9F5] px-3.5 py-2.5"
          >
            <button
              type="button"
              data-testid="all-divisions-btn"
              onClick={() => {
                setCitizenGroupFilter('all');
                onSelectDivision('ALL');
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1C1917] bg-[#1C1917] px-3.5 py-1.5 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#292524] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C1917]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {t.allDivisionsBackBtn(divisionSummaries.length).replace(/^←\s*/, '')}
              </span>
            </button>

            <span
              aria-hidden="true"
              className="hidden xl:inline-block h-4 w-px bg-[#D6CEBE] mx-0.5"
            />

            <span className="sr-only">{t.switchDivisionLabel}</span>

            {otherDivisionSummaries.map((item) => {
              const OtherIcon = getDivisionIcon(item.division);
              const otherLabel = localizeDivisionName(
                item.division,
                t.divisionLabels,
              );
              const slug = slugifyDivisionTestId(item.division);
              return (
                <button
                  key={item.division}
                  type="button"
                  data-testid={`quick-switch-${slug}`}
                  onClick={() => {
                    setCitizenGroupFilter('all');
                    onSelectDivision(item.division);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CEBE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#44403C] transition-colors hover:border-[#9A3412] hover:bg-[#FFF7ED]/70 hover:text-[#9A3412] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412]"
                >
                  <OtherIcon className="h-3.5 w-3.5 text-[#9A3412]" aria-hidden="true" />
                  <span>{otherLabel}</span>
                  <span className="font-mono text-[11px] text-[#78716C] tabular-nums">
                    ({item.count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Highlighted Selected Division Header Banner */}
          {(() => {
            const ActiveIcon = getDivisionIcon(activeDivision);
            const activeLabel = localizeDivisionName(
              activeDivision,
              t.divisionLabels,
            );
            const activeDescription =
              t.divisionDescriptions[activeDivision] ?? '';
            const activeSlug = slugifyDivisionTestId(activeDivision);

            return (
              <div
                data-testid={`focused-division-card-${activeSlug}`}
                data-highlighted="true"
                className="rounded-xl border border-[#9A3412] bg-[#FFF7ED]/75 p-5 sm:p-6 ring-1 ring-[#9A3412]/20"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#9A3412]/30 bg-[#9A3412] text-white">
                      <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-semibold leading-snug text-[#1C1917] sm:text-2xl">
                        {activeLabel}
                      </h3>
                      {activeDescription && (
                        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[#44403C]">
                          {activeDescription}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <span
                      data-testid="catalog-results-count"
                      className="rounded-md border border-[#9A3412]/30 bg-white px-3 py-1 text-xs font-semibold tabular-nums text-[#9A3412]"
                    >
                      {citizenGroupFilter !== 'all'
                        ? t.showingCountLabel(
                            expandedSchemes.length,
                            schemes.length,
                          )
                        : govLevelFilter !== 'all'
                          ? t.showingCountLabel(
                              expandedSchemes.length,
                              activeDivisionSummary?.count ?? schemes.length,
                            )
                          : t.schemeCountBadge(expandedSchemes.length)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* All Schemes Belonging to the Selected Division Directly Underneath */}
          {expandedSchemes.length === 0 ? (
            <div className="rounded-xl border border-[#E5E0D8] bg-white p-8 text-center space-y-3">
              <p className="text-sm text-[#57534E]">{t.noSchemesInDivision}</p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center justify-center rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#F3EFE8]"
              >
                {t.clearFiltersBtn}
              </button>
            </div>
          ) : (
            <div
              data-testid="scheme-cards-grid"
              className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {expandedSchemes.map((scheme) => renderSchemeCard(scheme))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
