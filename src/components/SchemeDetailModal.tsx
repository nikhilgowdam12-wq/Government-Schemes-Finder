import { useEffect } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import type { Language, Scheme } from '../types/scheme.ts';
import { isSafePublicHttpUrl } from '../utils/circularParser.ts';
import {
  computeSchemeReadiness,
  getEffectiveSchemeDocuments,
} from '../utils/documentChecklist.ts';
import {
  formatLocaleDate,
  getLocalizedScheme,
  localizeClauseReference,
  localizeDivisionName,
  localizeStateName,
  type UiDictionary,
} from '../utils/i18n.ts';
import { DocumentReadinessBar } from './DocumentReadinessBar.tsx';

interface SchemeDetailModalProps {
  scheme: Scheme | null;
  onClose: () => void;
  language: Language;
  t: UiDictionary;
  checkedDocs: Record<string, boolean>;
  onToggleDocument: (docKey: string) => void;
  onResetChecklist: (scheme: Scheme) => void;
  onCheckEligibility?: () => void;
  isSaved: boolean;
  onToggleSaveScheme: (schemeId: string) => void;
  onPrintChecklist: (scheme: Scheme) => void;
}

export function SchemeDetailModal({
  scheme,
  onClose,
  language,
  t,
  checkedDocs,
  onToggleDocument,
  onResetChecklist,
  onCheckEligibility,
  isSaved,
  onToggleSaveScheme,
  onPrintChecklist,
}: SchemeDetailModalProps) {
  useEffect(() => {
    if (!scheme) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [scheme, onClose]);

  if (!scheme) return null;

  const localized = getLocalizedScheme(scheme, language);
  const effectiveDocs = getEffectiveSchemeDocuments(
    scheme,
    localized.required_documents,
    language,
  );
  const domainLabel = localizeDivisionName(scheme.domain, t.divisionLabels);
  const levelLabel =
    scheme.level === 'state' ? t.catalogLevelState : t.catalogLevelCentral;
  const stateLabel = localizeStateName(scheme.state, language);
  const updatedLabel = formatLocaleDate(scheme.updated_at, language);
  const safeUrl = isSafePublicHttpUrl(scheme.official_url)
    ? scheme.official_url
    : undefined;
  const readiness = computeSchemeReadiness(scheme, checkedDocs);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scheme-detail-modal-title"
        data-testid="scheme-detail-modal"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#DFD8CA] bg-[#FBF9F5] shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] bg-white px-6 py-4">
          <div className="min-w-0">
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
              {updatedLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.updatedLabel} {updatedLabel}
                  </span>
                </>
              )}
            </div>
            <h2
              id="scheme-detail-modal-title"
              className="font-display text-xl font-semibold text-[#1C1917] sm:text-2xl"
            >
              {localized.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid={`modal-save-btn-${scheme.id}`}
              aria-pressed={isSaved}
              onClick={() => onToggleSaveScheme(scheme.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <p className="text-sm leading-relaxed text-[#44403C] sm:text-base">
            {localized.summary}
          </p>

          <div className="rounded-xl border border-[#E5E0D8] bg-white p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
              <FileText className="h-4 w-4 text-[#9A3412]" aria-hidden="true" />
              <h3>{t.requiredDocsTitle}</h3>
            </div>

            <DocumentReadinessBar
              scheme={scheme}
              readiness={readiness}
              onResetChecklist={onResetChecklist}
              t={t}
            />

            {effectiveDocs.length > 0 ? (
              <ul className="space-y-2 text-sm text-[#44403C] pt-1">
                {effectiveDocs.map((doc, idx) => {
                  const docKey = readiness.keys[idx];
                  const isChecked = readiness.checkedIndices[idx];
                  return (
                    <li key={idx}>
                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 transition-colors ${
                          isChecked
                            ? 'border-[#BBF7D0] bg-[#F0FDF4]/60 text-[#14532D]'
                            : 'border-[#F0ECE4] bg-[#FBF9F5]/60 hover:border-[#D6CEBE]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          data-testid={`modal-doc-checkbox-${idx}`}
                          checked={isChecked}
                          onChange={() => onToggleDocument(docKey)}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#D6CEBE] accent-[#14532D]"
                        />
                        <span
                          className={
                            isChecked ? 'line-through decoration-[#14532D]/40' : ''
                          }
                        >
                          {doc}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-[#78716C]">—</p>
            )}
          </div>

          {scheme.criteria.length > 0 && (
            <div className="rounded-xl border border-[#E5E0D8] bg-white p-5">
              <h3 className="mb-3 text-sm font-semibold text-[#1C1917]">
                {t.schemeDetailsClausesTitle}
              </h3>
              <ul className="space-y-2 text-xs leading-relaxed text-[#57534E]">
                {scheme.criteria.map((c) => (
                  <li
                    key={c.criterion_id}
                    className="flex items-start gap-2 border-b border-[#F3EFE8] pb-2 last:border-b-0 last:pb-0"
                  >
                    <span className="font-semibold text-[#1C1917]">
                      {t.fields[c.field] ?? c.field}:
                    </span>
                    <span>{localizeClauseReference(c.clause_ref, language)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E0D8] bg-white px-6 py-4">
          {safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1E3A8A] transition-colors hover:bg-[#F3EFE8] whitespace-nowrap shrink-0"
            >
              <span>{t.officialPortalCta}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid={`modal-print-checklist-btn-${scheme.id}`}
              onClick={() => onPrintChecklist(scheme)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#9A3412] hover:bg-[#FFF7ED] hover:text-[#9A3412] whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.printChecklistBtn}</span>
            </button>

            <a
              href="#eligibility"
              onClick={(e) => {
                if (onCheckEligibility) {
                  e.preventDefault();
                  onCheckEligibility();
                }
                onClose();
              }}
              className="inline-flex items-center justify-center rounded-lg bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7C2D12] whitespace-nowrap shrink-0"
            >
              {t.schemeDetailsCheckEligibility}
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-semibold text-[#44403C] transition-colors hover:bg-[#F3EFE8] whitespace-nowrap shrink-0"
            >
              {t.schemeDetailsCloseBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
