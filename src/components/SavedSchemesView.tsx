import {
  ArrowLeft,
  BookmarkCheck,
  CheckCircle2,
  ExternalLink,
  FileText,
  Printer,
  Trash2,
} from 'lucide-react';
import type { EligibilityResult, Language, Scheme } from '../types/scheme.ts';
import { isSafePublicHttpUrl } from '../utils/circularParser.ts';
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
import { DocumentReadinessBar } from './DocumentReadinessBar.tsx';

interface SavedSchemesViewProps {
  savedSchemes: Scheme[];
  language: Language;
  t: UiDictionary;
  checkedDocs: Record<string, boolean>;
  onToggleDocument: (docKey: string) => void;
  onResetChecklist: (scheme: Scheme) => void;
  onToggleSaveScheme: (schemeId: string) => void;
  onClearAllSaved: () => void;
  onViewSchemeDetails: (scheme: Scheme) => void;
  onOpenPrintChecklist: (schemes: Scheme[]) => void;
  onBackToMain: () => void;
  onBrowseDivisions: () => void;
  onOpenEligibilityView: () => void;
  evaluationResults: EligibilityResult[] | null;
}

export function SavedSchemesView({
  savedSchemes,
  language,
  t,
  checkedDocs,
  onToggleDocument,
  onResetChecklist,
  onToggleSaveScheme,
  onClearAllSaved,
  onViewSchemeDetails,
  onOpenPrintChecklist,
  onBackToMain,
  onBrowseDivisions,
  onOpenEligibilityView,
  evaluationResults,
}: SavedSchemesViewProps) {
  const evalBySchemeId = new Map<string, EligibilityResult>();
  if (evaluationResults) {
    for (const res of evaluationResults) {
      evalBySchemeId.set(res.scheme.id, res);
    }
  }

  let aggregateReady = 0;
  let aggregateTotal = 0;
  for (const scheme of savedSchemes) {
    const summary = computeSchemeReadiness(scheme, checkedDocs);
    aggregateReady += summary.ready;
    aggregateTotal += summary.total;
  }

  return (
    <section
      id="saved"
      data-testid="saved-schemes-page"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10"
    >
      {/* Top Action Row: Back to Main Page */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          data-testid="saved-back-to-main-btn"
          onClick={onBackToMain}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.backToDivisionsBtn.replace(/^←\s*/, '')}</span>
        </button>

        {savedSchemes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="saved-clear-all-btn"
              onClick={onClearAllSaved}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-semibold text-[#57534E] transition-colors hover:border-[#991B1B]/40 hover:text-[#991B1B] whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.clearAllSavedBtn}</span>
            </button>

            <button
              type="button"
              data-testid="saved-print-all-btn"
              onClick={() => onOpenPrintChecklist(savedSchemes)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7C2D12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412] whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.printChecklistBtn}</span>
            </button>
          </div>
        )}
      </div>

      {/* Editorial Header */}
      <div className="mb-8 border-b border-[#E5E0D8] pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-3xl">
              {t.savedSchemesTitle}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#57534E] sm:text-base">
              {t.savedSchemesSubtitle}
            </p>
          </div>

          {savedSchemes.length > 0 && (
            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold text-[#1C1917] tabular-nums">
                {t.schemeCountBadge(savedSchemes.length)}
              </p>
              <p className="mt-0.5 text-xs text-[#57534E] tabular-nums">
                {t.overallDocsReadinessLabel(aggregateReady, aggregateTotal)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Empty State vs Saved Schemes List */}
      {savedSchemes.length === 0 ? (
        <div
          data-testid="saved-schemes-empty"
          className="rounded-xl border border-[#DFD8CA] bg-white p-8 sm:p-12 text-center space-y-4"
        >
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E0D8] bg-[#FBF9F5] text-[#9A3412]">
            <BookmarkCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-semibold text-[#1C1917]">
              {t.savedSchemesEmptyTitle}
            </h2>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#57534E]">
              {t.savedSchemesEmptyDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBrowseDivisions}
              className="inline-flex items-center justify-center rounded-lg bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7C2D12] whitespace-nowrap"
            >
              {t.browseDivisionsBtn}
            </button>
            <button
              type="button"
              onClick={onOpenEligibilityView}
              className="inline-flex items-center justify-center rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE8] whitespace-nowrap"
            >
              {t.checkEligibilityBtn}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {savedSchemes.map((scheme) => {
            const localized = getLocalizedScheme(scheme, language);
            const docs = getEffectiveSchemeDocuments(
              scheme,
              localized.required_documents,
              language,
            );
            const readiness = computeSchemeReadiness(scheme, checkedDocs);
            const domainLabel = localizeDivisionName(
              scheme.domain,
              t.divisionLabels,
            );
            const levelLabel = t.levelLabels[scheme.level];
            const stateLabel = localizeStateName(scheme.state, language);
            const safeUrl = isSafePublicHttpUrl(scheme.official_url)
              ? scheme.official_url
              : undefined;
            const evalResult = evalBySchemeId.get(scheme.id);

            return (
              <article
                key={scheme.id}
                data-testid={`saved-scheme-card-${scheme.id}`}
                className="rounded-xl border border-[#DFD8CA] bg-white p-6 space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#78716C]">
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
                    </div>

                    <h2 className="font-display text-xl font-semibold leading-snug text-[#1C1917]">
                      {localized.name}
                    </h2>

                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#44403C]">
                      {localized.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {evalResult ? (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                          evalResult.verdict === 'eligible'
                            ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]'
                            : evalResult.verdict === 'needs_more_info'
                              ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#78350F]'
                              : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                        }`}
                      >
                        {evalResult.verdict === 'eligible' && (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{t.verdictLabels[evalResult.verdict]}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenEligibilityView}
                        className="text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap"
                      >
                        {t.schemeDetailsCheckEligibility}
                      </button>
                    )}

                    <button
                      type="button"
                      data-testid={`saved-remove-btn-${scheme.id}`}
                      aria-label={`${t.removeSavedBtn} ${localized.name}`}
                      onClick={() => onToggleSaveScheme(scheme.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#14532D]/30 bg-[#F0FDF4] px-3 py-1.5 text-xs font-semibold text-[#14532D] transition-colors hover:border-[#991B1B]/40 hover:bg-[#FEF2F2] hover:text-[#991B1B] whitespace-nowrap shrink-0"
                    >
                      <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.removeSavedBtn}</span>
                    </button>
                  </div>
                </div>

                {/* Interactive Document Readiness Checklist */}
                <div className="border-t border-[#F0ECE4] pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
                      <FileText className="h-3.5 w-3.5 text-[#9A3412]" aria-hidden="true" />
                      <span>{t.requiredDocsTitle}</span>
                    </p>
                  </div>

                  <DocumentReadinessBar
                    scheme={scheme}
                    readiness={readiness}
                    onResetChecklist={onResetChecklist}
                    t={t}
                  />

                  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {docs.map((doc, idx) => {
                      const docKey = readiness.keys[idx];
                      const isChecked = readiness.checkedIndices[idx];
                      return (
                        <li key={idx}>
                          <label
                            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                              isChecked
                                ? 'border-[#BBF7D0] bg-[#F0FDF4]/60 text-[#14532D]'
                                : 'border-[#F0ECE4] bg-[#FBF9F5]/60 text-[#44403C] hover:border-[#D6CEBE]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              data-testid={`saved-doc-checkbox-${scheme.id}-${idx}`}
                              checked={isChecked}
                              onChange={() => onToggleDocument(docKey)}
                              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#D6CEBE] accent-[#14532D]"
                            />
                            <span
                              className={
                                isChecked
                                  ? 'line-through decoration-[#14532D]/40'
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

                <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-[#F0ECE4] pt-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onViewSchemeDetails(scheme)}
                      className="text-xs font-semibold text-[#9A3412] hover:underline whitespace-nowrap"
                    >
                      {t.viewDetailsDocsBtn}
                    </button>

                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap"
                      >
                        <span>{t.officialPortalCta}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid={`saved-print-single-${scheme.id}`}
                    onClick={() => onOpenPrintChecklist([scheme])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-1.5 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#9A3412] hover:bg-[#FFF7ED] hover:text-[#9A3412] whitespace-nowrap shrink-0"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.printChecklistBtn}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
