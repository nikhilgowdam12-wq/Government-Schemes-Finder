import { useEffect } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  Printer,
  Square,
  X,
} from 'lucide-react';
import type { EligibilityResult, Language, Scheme } from '../types/scheme.ts';
import { isSafePublicHttpUrl } from '../utils/circularParser.ts';
import { splitChecklistDocuments } from '../utils/documentChecklist.ts';
import {
  formatLocaleDate,
  getLocalizedScheme,
  localizeDivisionName,
  localizeStateName,
  type UiDictionary,
} from '../utils/i18n.ts';

interface PrintableChecklistModalProps {
  schemes: Scheme[] | null;
  onClose: () => void;
  language: Language;
  t: UiDictionary;
  checkedDocs: Record<string, boolean>;
  evaluationResults: EligibilityResult[] | null;
}

export function PrintableChecklistModal({
  schemes,
  onClose,
  language,
  t,
  checkedDocs,
  evaluationResults,
}: PrintableChecklistModalProps) {
  useEffect(() => {
    if (!schemes || schemes.length === 0) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [schemes, onClose]);

  if (!schemes || schemes.length === 0) return null;

  const evalBySchemeId = new Map<string, EligibilityResult>();
  if (evaluationResults) {
    for (const res of evaluationResults) {
      evalBySchemeId.set(res.scheme.id, res);
    }
  }

  const todayLabel = formatLocaleDate(new Date(), language) ?? '';

  return (
    <div
      className="print-only-sheet fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-[#1C1917]/55 p-3 sm:p-6 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="printable-checklist-title"
        data-testid="printable-checklist-view"
        className="print-only-sheet my-2 w-full max-w-4xl overflow-hidden rounded-xl border border-[#DFD8CA] bg-white shadow-xl"
      >
        {/* Screen-only Action Bar (hidden automatically when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] bg-[#FBF9F5] px-5 py-3.5 sm:px-8">
          <button
            type="button"
            data-testid="close-print-checklist-btn"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE8] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.closePrintPreviewBtn}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="trigger-browser-print-btn"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7C2D12] whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.printNowActionBtn}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.schemeDetailsCloseBtn}
              className="rounded-lg p-1.5 text-[#57534E] transition-colors hover:bg-[#F3EFE8] hover:text-[#1C1917]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Print-Ready Editorial Paper Body */}
        <div className="px-6 py-7 sm:px-10 sm:py-9 space-y-7 bg-white text-[#1C1917]">
          <div className="border-b border-[#D6CEBE] pb-5">
            <p className="text-xs font-semibold tracking-wide text-[#9A3412]">
              {t.printViewSubtitle}
            </p>
            <h2
              id="printable-checklist-title"
              className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-3xl"
            >
              {t.printViewTitle}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
              <span className="tabular-nums">
                {t.schemeCountBadge(schemes.length)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {t.printGeneratedOn} {todayLabel}
              </span>
            </div>
          </div>

          <div className="space-y-6">
            {schemes.map((scheme, idx) => {
              const localized = getLocalizedScheme(scheme, language);
              const split = splitChecklistDocuments(
                scheme,
                checkedDocs,
                localized.required_documents,
                language,
              );
              const domainLabel = localizeDivisionName(
                scheme.domain,
                t.divisionLabels,
              );
              const levelLabel =
                scheme.level === 'state'
                  ? t.catalogLevelState
                  : t.catalogLevelCentral;
              const stateLabel = localizeStateName(scheme.state, language);
              const safeUrl = isSafePublicHttpUrl(scheme.official_url)
                ? scheme.official_url
                : undefined;
              const evalResult = evalBySchemeId.get(scheme.id);

              return (
                <section
                  key={scheme.id}
                  data-testid={`print-scheme-block-${scheme.id}`}
                  className="print-scheme-block rounded-xl border border-[#DFD8CA] bg-[#FBF9F5]/40 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E0D8] pb-3.5">
                    <div>
                      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#57534E]">
                        <span className="font-mono text-[#78716C] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span>{levelLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{stateLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{domainLabel}</span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#1C1917] sm:text-xl">
                        {localized.name}
                      </h3>
                    </div>

                    <div className="text-right">
                      <span className="block text-[11px] font-medium text-[#78716C]">
                        {t.printEligibilityStatusLabel}
                      </span>
                      {evalResult ? (
                        <span
                          className={`mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${
                            evalResult.verdict === 'eligible'
                              ? 'text-[#14532D]'
                              : evalResult.verdict === 'needs_more_info'
                                ? 'text-[#78350F]'
                                : 'text-[#991B1B]'
                          }`}
                        >
                          {evalResult.verdict === 'eligible' && (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{t.verdictLabels[evalResult.verdict]}</span>
                        </span>
                      ) : (
                        <span className="mt-0.5 block text-xs font-medium text-[#57534E]">
                          {t.printEligibilityNotChecked}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#44403C]">
                    <span className="font-semibold tabular-nums">
                      {t.docsReadyProgressLabel(
                        split.readiness.ready,
                        split.readiness.total,
                      )}
                    </span>
                    <span className="font-mono tabular-nums text-[#78716C]">
                      {split.readiness.percentage}%
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-[#D8E7DC] bg-white p-3.5 space-y-2">
                      <h4 className="text-xs font-semibold text-[#14532D]">
                        {t.printCheckedDocsHeading} ({split.checkedDocsList.length})
                      </h4>
                      {split.checkedDocsList.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-[#1C1917]">
                          {split.checkedDocsList.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckSquare
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D]"
                                aria-hidden="true"
                              />
                              <span>{item.label}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-[#78716C]">{t.printNoneDocs}</p>
                      )}
                    </div>

                    <div className="rounded-lg border border-[#E5E0D8] bg-white p-3.5 space-y-2">
                      <h4 className="text-xs font-semibold text-[#9A3412]">
                        {t.printRemainingDocsHeading} ({split.remainingDocsList.length})
                      </h4>
                      {split.remainingDocsList.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-[#1C1917]">
                          {split.remainingDocsList.map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <Square
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#78716C]"
                                aria-hidden="true"
                              />
                              <span>{item.label}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs font-medium text-[#14532D]">
                          {t.readyToApplyBadge}
                        </p>
                      )}
                    </div>
                  </div>

                  {safeUrl && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E5E0D8] pt-3 text-xs text-[#1E3A8A]">
                      <span className="font-semibold">{t.officialPortalCta}:</span>
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 break-all underline"
                      >
                        <span>{safeUrl}</span>
                        <ExternalLink className="no-print h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#DFD8CA] bg-[#FBF9F5] p-5 space-y-1.5">
            <h3 className="text-xs font-semibold text-[#1C1917]">
              {t.printCenterNoteTitle}
            </h3>
            <p className="text-xs leading-relaxed text-[#44403C]">
              {t.printCenterNoteBody}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
