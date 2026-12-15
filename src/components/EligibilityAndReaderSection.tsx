import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Loader2,
  Save,
  XCircle,
} from 'lucide-react';
import type {
  CitizenProfileInput,
  CriterionEvaluation,
  CriterionField,
  EligibilityResult,
  Language,
  Scheme,
  SchemeLevel,
  SchemeNotification,
} from '../types/scheme.ts';
import {
  computeSchemeReadiness,
  getEffectiveSchemeDocuments,
} from '../utils/documentChecklist.ts';
import {
  formatInrAnnualReadout,
  getIneligibleMismatchesFromResults,
  getMissingFieldsFromResults,
  getOccupationSelectValue,
  groupEligibilityResultsByPriority,
  OCCUPATION_PRESET_VALUES,
  type EvaluationSummary,
} from '../utils/evaluator.ts';
import {
  getLocalizedScheme,
  localizeClauseReference,
  localizeDivisionName,
  localizeStateName,
  type UiDictionary,
} from '../utils/i18n.ts';
import { isSafePublicHttpUrl } from '../utils/circularParser.ts';
import { DocumentReadinessBar } from './DocumentReadinessBar.tsx';

const AGE_PRESETS = ['18', '25', '45', '60'] as const;

const INCOME_PRESETS = [
  { value: '100000', label: '₹1,00,000' },
  { value: '250000', label: '₹2,50,000' },
  { value: '500000', label: '₹5,00,000' },
  { value: '800000', label: '₹8,00,000' },
] as const;

const LAND_PRESETS = ['0', '1', '2.5', '5'] as const;

const FIELD_INPUT_IDS: Record<CriterionField, string> = {
  state: 'profile-state',
  age: 'profile-age',
  annual_income: 'profile-income',
  gender: 'profile-gender',
  occupation: 'profile-occupation',
  land_acres: 'profile-land',
  is_student: 'profile-student',
  has_disability: 'profile-disability',
};

function focusProfileField(field: CriterionField) {
  const el = document.getElementById(FIELD_INPUT_IDS[field]);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      (el as HTMLElement).focus({ preventScroll: true });
    }, 150);
  }
}

function formatCriterionValueForCitizen(
  val: CriterionEvaluation['expected'] | CriterionEvaluation['actual'],
  t: UiDictionary,
  language: Language,
): string {
  if (val === null || val === undefined) return '—';
  if (Array.isArray(val)) {
    return val
      .map((item) => formatCriterionValueForCitizen(item, t, language))
      .join(', ');
  }
  if (val === true) return t.booleanOptions.yes;
  if (val === false) return t.booleanOptions.no;
  if (typeof val === 'number') {
    return new Intl.NumberFormat('en-IN').format(val);
  }
  const str = String(val).trim();
  const lower = str.toLowerCase();
  if (lower === 'female') return t.genderOptions.female;
  if (lower === 'male') return t.genderOptions.male;
  if (lower === 'other') return t.genderOptions.other;
  if (lower in t.occupationOptions && lower !== 'otherplaceholder') {
    const mapped =
      t.occupationOptions[lower as keyof typeof t.occupationOptions];
    if (typeof mapped === 'string') return mapped;
  }
  if (
    lower === 'karnataka' ||
    lower === 'all' ||
    lower === 'all india' ||
    lower === 'all states' ||
    lower === 'pan india'
  ) {
    return localizeStateName(str, language);
  }
  return str;
}

function formatCitizenCriterionSummary(
  ev: CriterionEvaluation,
  t: UiDictionary,
  language: Language,
): string {
  const fieldLabel = t.fields[ev.field] ?? ev.field;
  const expectedText = formatCriterionValueForCitizen(
    ev.expected,
    t,
    language,
  );

  switch (ev.operator) {
    case 'eq':
      return `${fieldLabel} = ${expectedText}`;
    case 'ne':
      return `${fieldLabel} ≠ ${expectedText}`;
    case 'in':
      return `${fieldLabel}: ${expectedText}`;
    case 'gt':
      return `${fieldLabel} > ${expectedText}`;
    case 'gte':
      return `${fieldLabel} ≥ ${expectedText}`;
    case 'lt':
      return `${fieldLabel} < ${expectedText}`;
    case 'lte':
      return `${fieldLabel} ≤ ${expectedText}`;
  }
}

interface EligibilityAndReaderSectionProps {
  profile: CitizenProfileInput;
  onProfileChange: (next: CitizenProfileInput) => void;
  levelFilter: 'all' | SchemeLevel;
  onLevelFilterChange: (level: 'all' | SchemeLevel) => void;
  onCheckEligibility: () => void;
  onResetProfile: () => void;
  onBackToDivisions: () => void;
  evaluationResults: EligibilityResult[] | null;
  evaluationSummary: EvaluationSummary | null;
  isEvaluating: boolean;
  email: string;
  onEmailChange: (email: string) => void;
  notifyEmail: boolean;
  onNotifyEmailChange: (enabled: boolean) => void;
  notifyBrowser: boolean;
  onNotifyBrowserChange: (enabled: boolean) => void;
  browserPermission: NotificationPermission | 'unsupported';
  onSaveProfile: () => void;
  savingProfile: boolean;
  profileSaveMessage: string | null;
  profileSaveError: string | null;
  notifications: SchemeNotification[];
  language: Language;
  t: UiDictionary;
  checkedDocs: Record<string, boolean>;
  onToggleDocument: (docKey: string) => void;
  onResetChecklist: (scheme: Scheme) => void;
  savedSchemeIds: string[];
  onToggleSaveScheme: (schemeId: string) => void;
}

export function EligibilityAndReaderSection({
  profile,
  onProfileChange,
  levelFilter,
  onLevelFilterChange,
  onCheckEligibility,
  onResetProfile,
  onBackToDivisions,
  evaluationResults,
  evaluationSummary,
  isEvaluating,
  email,
  onEmailChange,
  notifyEmail,
  onNotifyEmailChange,
  notifyBrowser,
  onNotifyBrowserChange,
  browserPermission,
  onSaveProfile,
  savingProfile,
  profileSaveMessage,
  profileSaveError,
  notifications,
  language,
  t,
  checkedDocs,
  onToggleDocument,
  onResetChecklist,
  savedSchemeIds,
  onToggleSaveScheme,
}: EligibilityAndReaderSectionProps) {
  const [isCustomOccupation, setIsCustomOccupation] = useState(false);
  const [showIneligibleCards, setShowIneligibleCards] = useState(false);
  const resultsSummaryRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollRef = useRef(false);

  const occupationSelectValue = getOccupationSelectValue(
    profile.occupation,
    isCustomOccupation,
  );
  const incomeReadout = formatInrAnnualReadout(
    profile.annual_income,
    t.perYearSuffix,
  );

  const groupedResults = evaluationResults
    ? groupEligibilityResultsByPriority(evaluationResults)
    : null;

  const uniqueMissingFields = evaluationResults
    ? getMissingFieldsFromResults(evaluationResults)
    : [];
  const ineligibleMismatches = evaluationResults
    ? getIneligibleMismatchesFromResults(evaluationResults)
    : [];

  useEffect(() => {
    if (
      pendingScrollRef.current &&
      !isEvaluating &&
      evaluationResults &&
      resultsSummaryRef.current
    ) {
      pendingScrollRef.current = false;
      requestAnimationFrame(() => {
        resultsSummaryRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    }
  }, [isEvaluating, evaluationResults]);

  const handleProfileSubmit = (e: FormEvent) => {
    e.preventDefault();
    pendingScrollRef.current = true;
    setShowIneligibleCards(false);
    onCheckEligibility();
  };

  const handleOccupationSelectChange = (selected: string) => {
    if (selected === '__other__') {
      setIsCustomOccupation(true);
      const isCurrentlyPreset =
        OCCUPATION_PRESET_VALUES.includes(
          profile.occupation.trim().toLowerCase() as (typeof OCCUPATION_PRESET_VALUES)[number],
        ) || !profile.occupation.trim();
      onProfileChange({
        ...profile,
        occupation: isCurrentlyPreset ? '' : profile.occupation,
        is_student:
          profile.occupation.trim().toLowerCase() === 'student' &&
          profile.is_student === 'true'
            ? ''
            : profile.is_student,
      });
      return;
    }

    setIsCustomOccupation(false);
    if (selected === 'student') {
      onProfileChange({
        ...profile,
        occupation: 'student',
        is_student: 'true',
      });
      return;
    }

    const wasAutoStudent =
      profile.occupation.trim().toLowerCase() === 'student' &&
      profile.is_student === 'true';
    onProfileChange({
      ...profile,
      occupation: selected,
      is_student: wasAutoStudent ? '' : profile.is_student,
    });
  };

  const renderResultCard = (res: EligibilityResult) => {
    const localized = getLocalizedScheme(res.scheme, language);
    const domainLabel = localizeDivisionName(
      res.scheme.domain,
      t.divisionLabels,
    );
    const levelLabel = t.levelLabels[res.scheme.level];
    const safeUrl = isSafePublicHttpUrl(res.scheme.official_url)
      ? res.scheme.official_url
      : undefined;

    const verdictStyle =
      res.verdict === 'eligible'
        ? {
            cardBorder: 'border-[#BBF7D0] bg-white shadow-xs',
            text: 'text-[#14532D]',
            bg: 'bg-[#F0FDF4] border-[#86EFAC]',
            icon: (
              <CheckCircle2
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            ),
          }
        : res.verdict === 'needs_more_info'
          ? {
              cardBorder: 'border-[#E5E0D8] bg-white',
              text: 'text-[#78350F]',
              bg: 'bg-[#FFFBEB] border-[#FDE68A]',
              icon: (
                <HelpCircle
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              ),
            }
          : {
              cardBorder: 'border-[#E5E0D8] bg-white',
              text: 'text-[#991B1B]',
              bg: 'bg-[#FEF2F2] border-[#FECACA]',
              icon: (
                <XCircle
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              ),
            };

    return (
      <article
        key={res.scheme.id}
        data-testid={`result-card-${res.scheme.id}`}
        data-verdict={res.verdict}
        className={`rounded-xl border p-5 ${verdictStyle.cardBorder}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#78716C]">
              <span>{levelLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{domainLabel}</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-[#1C1917]">
              {localized.name}
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${verdictStyle.bg} ${verdictStyle.text}`}
          >
            {verdictStyle.icon}
            <span>{t.verdictLabels[res.verdict]}</span>
          </span>
        </div>

        {res.missing_fields.length > 0 && (
          <div className="mt-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#78350F]">
            <span className="font-semibold">
              {t.missingFieldsTitle}:{' '}
            </span>
            <span className="inline-flex flex-wrap gap-1.5 align-middle">
              {res.missing_fields.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => focusProfileField(f)}
                  className="underline decoration-[#D97706] underline-offset-2 hover:text-[#451A03]"
                >
                  {t.fields[f]}
                </button>
              ))}
            </span>
          </div>
        )}

        <div className="mt-3 border-t border-[#F0ECE4] pt-3">
          <p className="mb-1.5 text-xs font-semibold text-[#57534E]">
            {t.clauseCitationsTitle}
          </p>
          <ul className="space-y-1 text-xs text-[#44403C]">
            {res.evaluations.map((ev) => (
              <li
                key={ev.criterion_id}
                className="flex items-start gap-2"
              >
                <span
                  className={`mt-0.5 font-mono text-[11px] font-semibold ${
                    ev.status === 'passed'
                      ? 'text-[#14532D]'
                      : ev.status === 'failed'
                        ? 'text-[#991B1B]'
                        : 'text-[#78350F]'
                  }`}
                >
                  [{t.criterionStatusLabels[ev.status]}]
                </span>
                <span>
                  {localizeClauseReference(ev.clause_ref, language)} —{' '}
                  <span className="text-[#57534E]">
                    {formatCitizenCriterionSummary(ev, t, language)}
                    {ev.status === 'failed' && (
                      <span className="ml-1 font-medium text-[#991B1B]">
                        ({t.yoursLabel}:{' '}
                        {formatCriterionValueForCitizen(ev.actual, t, language)})
                      </span>
                    )}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        {(() => {
          const effectiveDocs = getEffectiveSchemeDocuments(
            res.scheme,
            localized.required_documents,
            language,
          );
          if (effectiveDocs.length === 0) return null;
          const readiness = computeSchemeReadiness(res.scheme, checkedDocs);
          return (
            <div className="mt-3 border-t border-[#F0ECE4] pt-3 space-y-2.5 text-xs text-[#57534E]">
              <p className="font-semibold text-[#44403C]">
                {t.requiredDocsTitle}
              </p>
              <DocumentReadinessBar
                scheme={res.scheme}
                readiness={readiness}
                onResetChecklist={onResetChecklist}
                t={t}
                compact
              />
              <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {effectiveDocs.map((doc, idx) => {
                  const docKey = readiness.keys[idx];
                  const isChecked = readiness.checkedIndices[idx];
                  return (
                    <li key={idx}>
                      <label className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 transition-colors hover:bg-[#FBF9F5]">
                        <input
                          type="checkbox"
                          data-testid={`eval-doc-checkbox-${res.scheme.id}-${idx}`}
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0ECE4] pt-3">
          {safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline"
            >
              <span>{t.officialPortalCta}</span>
              <ExternalLink
                className="h-3.5 w-3.5"
                aria-hidden="true"
              />
            </a>
          ) : (
            <span />
          )}

          {(() => {
            const isSaved = savedSchemeIds.includes(res.scheme.id);
            return (
              <button
                type="button"
                data-testid={`eval-save-btn-${res.scheme.id}`}
                aria-pressed={isSaved}
                aria-label={`${isSaved ? t.savedSchemeBtn : t.saveSchemeBtn}: ${localized.name}`}
                onClick={() => onToggleSaveScheme(res.scheme.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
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
            );
          })()}
        </div>
      </article>
    );
  };

  return (
    <section
      id="eligibility"
      data-testid="eligibility-page"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10"
    >
      {/* Back to Scheme Divisions Top Action */}
      <div className="mb-6">
        <button
          type="button"
          data-testid="back-to-divisions-btn"
          onClick={onBackToDivisions}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F3EFE8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.backToDivisionsBtn.replace(/^←\s*/, '')}</span>
        </button>
      </div>

      {/* Dedicated Page Header */}
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
          {t.heroEyebrow}
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl">
          {t.evaluatorTitle}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#57534E] sm:text-base">
          {t.evaluatorSubtitle}
        </p>
      </div>

      {/* Combined Top Form + Results Underneath Layout */}
      <div className="space-y-8">
        {/* Citizen Profile Form at Top */}
        <form
          onSubmit={handleProfileSubmit}
          data-testid="eligibility-form"
          className="rounded-xl border border-[#E5E0D8] bg-white p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* State of Residence */}
            <div>
              <label
                htmlFor="profile-state"
                className="mb-1.5 block text-xs font-semibold text-[#44403C]"
              >
                {t.fields.state}
              </label>
              <input
                id="profile-state"
                type="text"
                value={profile.state}
                onChange={(e) =>
                  onProfileChange({ ...profile, state: e.target.value })
                }
                placeholder={t.fieldPlaceholders.state}
                className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Gender */}
            <div>
              <label
                htmlFor="profile-gender"
                className="mb-1.5 block text-xs font-semibold text-[#44403C]"
              >
                {t.fields.gender}
              </label>
              <select
                id="profile-gender"
                value={profile.gender}
                onChange={(e) =>
                  onProfileChange({
                    ...profile,
                    gender: e.target.value as CitizenProfileInput['gender'],
                  })
                }
                className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              >
                <option value="">{t.genderOptions.unspecified}</option>
                <option value="female">{t.genderOptions.female}</option>
                <option value="male">{t.genderOptions.male}</option>
                <option value="other">{t.genderOptions.other}</option>
              </select>
            </div>

            {/* Age (No Number Spinners + Quick Preset Chips) */}
            <div>
              <label
                htmlFor="profile-age"
                className="mb-1.5 block text-xs font-semibold text-[#44403C]"
              >
                {t.fields.age}
              </label>
              <input
                id="profile-age"
                type="text"
                inputMode="numeric"
                value={profile.age}
                onChange={(e) =>
                  onProfileChange({ ...profile, age: e.target.value })
                }
                placeholder={t.fieldPlaceholders.age}
                className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono tabular-nums text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              />
              <div
                className="mt-1.5 flex flex-wrap gap-1.5"
                role="group"
                aria-label={`${t.fields.age} ${t.presetsAriaSuffix}`}
              >
                {AGE_PRESETS.map((preset) => {
                  const active = profile.age.trim() === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      data-testid={`age-preset-${preset}`}
                      onClick={() =>
                        onProfileChange({ ...profile, age: preset })
                      }
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-mono font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]'
                          : 'border-[#DFD8CA] bg-[#FBF9F5] text-[#57534E] hover:border-[#9A3412]/50 hover:text-[#1C1917]'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Currently a Student? */}
            <div>
              <label
                htmlFor="profile-student"
                className="mb-1.5 block text-xs font-semibold text-[#44403C]"
              >
                {t.fields.is_student}
              </label>
              <select
                id="profile-student"
                value={profile.is_student}
                onChange={(e) =>
                  onProfileChange({
                    ...profile,
                    is_student: e.target
                      .value as CitizenProfileInput['is_student'],
                  })
                }
                className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              >
                <option value="">{t.booleanOptions.unspecified}</option>
                <option value="true">{t.booleanOptions.yes}</option>
                <option value="false">{t.booleanOptions.no}</option>
              </select>
            </div>

            {/* Annual Household Income (No Spinners + Live INR Readout + Preset Chips) */}
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="profile-income"
                  className="text-xs font-semibold text-[#44403C]"
                >
                  {t.fields.annual_income}
                </label>
                {incomeReadout && (
                  <span
                    data-testid="income-inr-readout"
                    className="font-mono text-xs font-semibold tabular-nums text-[#9A3412]"
                  >
                    {incomeReadout}
                  </span>
                )}
              </div>
              <input
                id="profile-income"
                type="text"
                inputMode="numeric"
                value={profile.annual_income}
                onChange={(e) =>
                  onProfileChange({ ...profile, annual_income: e.target.value })
                }
                placeholder={t.fieldPlaceholders.annual_income}
                className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono tabular-nums text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              />
              <div
                className="mt-1.5 flex flex-wrap gap-1.5"
                role="group"
                aria-label={`${t.fields.annual_income} ${t.presetsAriaSuffix}`}
              >
                {INCOME_PRESETS.map((preset) => {
                  const normalizedCurrent = profile.annual_income
                    .replace(/,/g, '')
                    .trim();
                  const active = normalizedCurrent === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      data-testid={`income-preset-${preset.value}`}
                      onClick={() =>
                        onProfileChange({
                          ...profile,
                          annual_income: preset.value,
                        })
                      }
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-mono font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]'
                          : 'border-[#DFD8CA] bg-[#FBF9F5] text-[#57534E] hover:border-[#9A3412]/50 hover:text-[#1C1917]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Agricultural Land (No Number Spinners + Quick Preset Chips) */}
            <div className="sm:col-span-2">
              <label
                htmlFor="profile-land"
                className="mb-1.5 block text-xs font-semibold text-[#44403C]"
              >
                {t.fields.land_acres}
              </label>
              <input
                id="profile-land"
                type="text"
                inputMode="decimal"
                value={profile.land_acres}
                onChange={(e) =>
                  onProfileChange({ ...profile, land_acres: e.target.value })
                }
                placeholder={t.fieldPlaceholders.land_acres}
                className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm font-mono tabular-nums text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              />
              <div
                className="mt-1.5 flex flex-wrap gap-1.5"
                role="group"
                aria-label={`${t.fields.land_acres} ${t.presetsAriaSuffix}`}
              >
                {LAND_PRESETS.map((preset) => {
                  const active = profile.land_acres.trim() === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      data-testid={`land-preset-${preset}`}
                      onClick={() =>
                        onProfileChange({ ...profile, land_acres: preset })
                      }
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]'
                          : 'border-[#DFD8CA] bg-[#FBF9F5] text-[#57534E] hover:border-[#9A3412]/50 hover:text-[#1C1917]'
                      }`}
                    >
                      {t.landPresetLabel(preset)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Occupation Select Menu (+ Manual Input when "Other" selected) */}
            <div className="sm:col-span-2">
              <label
                htmlFor="profile-occupation"
                className="mb-1.5 block text-xs font-semibold text-[#44403C]"
              >
                {t.fields.occupation}
              </label>
              <select
                id="profile-occupation"
                value={occupationSelectValue}
                onChange={(e) => handleOccupationSelectChange(e.target.value)}
                className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              >
                <option value="">{t.occupationOptions.unspecified}</option>
                {OCCUPATION_PRESET_VALUES.map((val) => (
                  <option key={val} value={val}>
                    {t.occupationOptions[val]}
                  </option>
                ))}
                <option value="__other__">{t.occupationOptions.other}</option>
              </select>

              {occupationSelectValue === '__other__' && (
                <input
                  id="profile-occupation-other"
                  data-testid="occupation-other-input"
                  type="text"
                  value={profile.occupation}
                  onChange={(e) =>
                    onProfileChange({ ...profile, occupation: e.target.value })
                  }
                  placeholder={t.occupationOptions.otherPlaceholder}
                  className="mt-2 w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                />
              )}
            </div>

            {/* Person with Disability (PwD)? */}
            <div>
              <label
                htmlFor="profile-disability"
                className="mb-1.5 block text-xs font-semibold text-[#44403C]"
              >
                {t.fields.has_disability}
              </label>
              <select
                id="profile-disability"
                value={profile.has_disability}
                onChange={(e) =>
                  onProfileChange({
                    ...profile,
                    has_disability: e.target
                      .value as CitizenProfileInput['has_disability'],
                  })
                }
                className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              >
                <option value="">{t.booleanOptions.unspecified}</option>
                <option value="true">{t.booleanOptions.yes}</option>
                <option value="false">{t.booleanOptions.no}</option>
              </select>
            </div>

            {/* Scheme Level Filter */}
            <div>
              <label
                htmlFor="level-filter"
                className="mb-1.5 block text-xs font-semibold text-[#44403C]"
              >
                {t.levelFilterLabel}
              </label>
              <select
                id="level-filter"
                value={levelFilter}
                onChange={(e) =>
                  onLevelFilterChange(e.target.value as 'all' | SchemeLevel)
                }
                className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
              >
                <option value="all">{t.levelFilterAll}</option>
                <option value="state">{t.levelLabels.state}</option>
                <option value="central">{t.levelLabels.central}</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isEvaluating}
              data-testid="evaluator-submit-btn"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#9A3412] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7C2D12] disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A3412]"
            >
              {isEvaluating && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>{t.checkEligibilityBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsCustomOccupation(false);
                onResetProfile();
              }}
              className="rounded-lg border border-[#D6CEBE] bg-white px-5 py-2.5 text-sm font-medium text-[#44403C] transition-colors hover:bg-[#F3EFE8] whitespace-nowrap shrink-0"
            >
              {t.resetProfileBtn}
            </button>
          </div>

          {/* Saved Profile & Notification Opt-In Block */}
          <div className="mt-6 border-t border-[#E5E0D8] pt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
                <Bell className="h-3.5 w-3.5 text-[#9A3412]" aria-hidden="true" />
                <span>{t.profilePrefsTitle}</span>
              </div>

              <div className="space-y-2.5">
                <label className="flex items-start gap-2.5 text-xs text-[#44403C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyEmail}
                    onChange={(e) => onNotifyEmailChange(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D6CEBE] accent-[#9A3412]"
                  />
                  <span>{t.notifyEmailLabel}</span>
                </label>

                {notifyEmail && (
                  <div>
                    <label htmlFor="profile-notify-email" className="sr-only">
                      {t.notifyEmailLabel}
                    </label>
                    <input
                      id="profile-notify-email"
                      type="email"
                      value={email}
                      onChange={(e) => onEmailChange(e.target.value)}
                      placeholder={t.notifyEmailPlaceholder}
                      className="w-full max-w-md rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <label className="flex items-start gap-2.5 text-xs text-[#44403C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyBrowser}
                    onChange={(e) => onNotifyBrowserChange(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D6CEBE] accent-[#9A3412]"
                  />
                  <span>
                    {t.notifyBrowserLabel}
                    {notifyBrowser && browserPermission !== 'unsupported' && (
                      <>
                        {' '}
                        <span className="text-[11px] text-[#78716C]">
                          (
                          {browserPermission === 'granted'
                            ? t.browserPermissionGranted
                            : browserPermission === 'denied'
                              ? t.browserPermissionDenied
                              : t.browserPermissionDefault}
                          )
                        </span>
                      </>
                    )}
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onSaveProfile}
                  disabled={savingProfile}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#1C1917] bg-[#1C1917] px-4 py-2 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#292524] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {savingProfile ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {savingProfile ? t.savingProfileBtn : t.saveProfileBtn}
                  </span>
                </button>
              </div>

              {profileSaveError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{profileSaveError}</span>
                </div>
              )}

              {profileSaveMessage && (
                <div
                  role="status"
                  data-testid="profile-save-status"
                  className="flex items-start gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-2.5 text-xs text-[#14532D]"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{profileSaveMessage}</span>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-lg border border-[#E5E0D8] bg-[#FBF9F5] p-3.5">
              <p className="mb-1 text-[11px] font-semibold text-[#44403C]">
                {t.notificationsInboxTitle}
              </p>
              {notifications.length === 0 ? (
                <p className="text-[11px] leading-relaxed text-[#78716C]">
                  {t.noNotificationsYet}
                </p>
              ) : (
                <ul className="space-y-1 text-xs text-[#14532D]">
                  {notifications.map((n) => (
                    <li key={n.id}>
                      <span className="font-semibold">{n.scheme_name}</span>{' '}
                      <span className="font-mono text-[11px] text-[#57534E]">
                        ({n.channel} · {n.status})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </form>

        {/* Evaluation Results Directly Underneath Form */}
        <div className="space-y-6">
          {evaluationSummary && groupedResults ? (
            <>
              {/* Smooth-Scroll Target Summary Bar */}
              <div
                ref={resultsSummaryRef}
                data-testid="eligibility-summary"
                className="scroll-mt-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1C1917]">
                    {t.eligibilityResultsHeading}
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t.summaryEligible}</span>
                    </div>
                    <p
                      data-testid="count-eligible"
                      className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#14532D]"
                    >
                      {evaluationSummary.eligible}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#78350F]">
                      <HelpCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{t.summaryNeedsInfo}</span>
                    </div>
                    <p
                      data-testid="count-needs-info"
                      className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#78350F]"
                    >
                      {evaluationSummary.needs_more_info}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#991B1B]">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{t.summaryIneligible}</span>
                    </div>
                    <p
                      data-testid="count-ineligible"
                      className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#991B1B]"
                    >
                      {evaluationSummary.ineligible}
                    </p>
                  </div>
                </div>

                {/* Clickable Missing Fields & Exact Rule Mismatch Breakdown */}
                {(uniqueMissingFields.length > 0 ||
                  ineligibleMismatches.length > 0) && (
                  <div className="rounded-xl border border-[#E5E0D8] bg-white p-4 space-y-3">
                    {uniqueMissingFields.length > 0 && (
                      <div data-testid="summary-missing-fields">
                        <p className="mb-2 text-xs font-semibold text-[#78350F]">
                          {t.missingFieldsActionTitle}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {uniqueMissingFields.map((field) => (
                            <button
                              key={field}
                              type="button"
                              data-testid={`missing-field-btn-${field}`}
                              onClick={() => focusProfileField(field)}
                              className="inline-flex items-center rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-medium text-[#78350F] transition-colors hover:border-[#D97706] hover:bg-[#FEF3C7]"
                            >
                              {t.fields[field]}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {ineligibleMismatches.length > 0 && (
                      <div
                        data-testid="summary-ineligible-mismatches"
                        className={
                          uniqueMissingFields.length > 0
                            ? 'border-t border-[#F0ECE4] pt-3'
                            : ''
                        }
                      >
                        <p className="mb-2 text-xs font-semibold text-[#991B1B]">
                          {t.ineligibleMismatchesTitle}
                        </p>
                        <ul className="space-y-1.5 text-xs text-[#44403C]">
                          {ineligibleMismatches.map((item) => {
                            const localized = getLocalizedScheme(
                              item.scheme,
                              language,
                            );
                            const mismatchDetails = item.failedEvaluations
                              .map(
                                (ev) =>
                                  `${formatCitizenCriterionSummary(ev, t, language)} (${t.yoursLabel}: ${formatCriterionValueForCitizen(ev.actual, t, language)})`,
                              )
                              .join('; ');
                            return (
                              <li
                                key={item.scheme.id}
                                className="flex items-start gap-2"
                              >
                                <span
                                  aria-hidden="true"
                                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#991B1B]"
                                />
                                <span>
                                  <span className="font-semibold text-[#1C1917]">
                                    {localized.name}:
                                  </span>{' '}
                                  <span className="text-[#991B1B]">
                                    {mismatchDetails}
                                  </span>
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Priority 1: Eligible Schemes First */}
              {groupedResults.eligible.length > 0 && (
                <div
                  data-testid="results-group-eligible"
                  className="space-y-3"
                >
                  <div className="flex items-center gap-2 border-b border-[#BBF7D0] pb-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#86EFAC] bg-[#F0FDF4] px-2.5 py-1 text-xs font-semibold text-[#14532D]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.eligibleGroupTitle}</span>
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#14532D]">
                      ({groupedResults.eligible.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {groupedResults.eligible.map(renderResultCard)}
                  </div>
                </div>
              )}

              {/* Priority 2: Needs More Info Schemes Second */}
              {groupedResults.needs_more_info.length > 0 && (
                <div
                  data-testid="results-group-needs-more-info"
                  className="space-y-3 pt-2"
                >
                  <div className="flex items-center gap-2 border-b border-[#FDE68A] pb-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-semibold text-[#78350F]">
                      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.needsMoreInfoGroupTitle}</span>
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#78350F]">
                      ({groupedResults.needs_more_info.length})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {groupedResults.needs_more_info.map(renderResultCard)}
                  </div>
                </div>
              )}

              {/* Priority 3: Not Eligible Schemes Last (Collapsible) */}
              {groupedResults.ineligible.length > 0 && (
                <div
                  data-testid="results-group-ineligible"
                  className="space-y-3 pt-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-white px-2.5 py-1 text-xs font-semibold text-[#991B1B]">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.notEligibleGroupTitle}</span>
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#991B1B]">
                        ({groupedResults.ineligible.length})
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="toggle-ineligible-btn"
                      aria-expanded={showIneligibleCards}
                      onClick={() => setShowIneligibleCards((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-[#FEF2F2]"
                    >
                      <span>
                        {showIneligibleCards
                          ? t.hideIneligibleBtn(groupedResults.ineligible.length)
                          : t.showIneligibleBtn(groupedResults.ineligible.length)}
                      </span>
                      {showIneligibleCards ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {showIneligibleCards && (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      {groupedResults.ineligible.map(renderResultCard)}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-[#E5E0D8] bg-white p-8 text-center text-sm text-[#57534E]">
              {t.evaluatePromptHint}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
