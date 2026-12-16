import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CriterionField,
  CriterionOperator,
  Scheme,
  SchemeCriterion,
  SchemeLevel,
} from '../types/scheme.ts';
import { isSafePublicHttpUrl } from '../utils/circularParser.ts';
import type { UiDictionary } from '../utils/i18n.ts';
import { sanitizeCitizenErrorMessage } from '../utils/otpValidation.ts';
import { getBrowserSupabaseClient } from '../utils/browserSupabase.ts';
import { isSafePublicHttpUrl } from '../utils/circularParser.ts';
import type { UiDictionary } from '../utils/i18n.ts';
import { sanitizeCitizenErrorMessage } from '../utils/otpValidation.ts';

interface AdminSchemeTableProps {
  schemes: Scheme[];
  adminToken: string;
  onSchemesChanged: (schemes: Scheme[], source: 'supabase' | 'fallback') => void;
  onUnauthorized: () => void;
  t: UiDictionary;
}

const CRITERION_FIELDS: CriterionField[] = [
  'state',
  'age',
  'annual_income',
  'gender',
  'occupation',
  'land_acres',
  'is_student',
  'has_disability',
];

const CRITERION_OPERATORS: CriterionOperator[] = [
  'eq',
  'ne',
  'in',
  'gt',
  'gte',
  'lt',
  'lte',
];

interface EditableCriterionRow {
  criterion_id: string;
  field: CriterionField;
  operator: CriterionOperator;
  valueText: string;
  clause_ref: string;
}

export function AdminSchemeTable({
  schemes,
  adminToken,
  onSchemesChanged,
  onUnauthorized,
  t,
}: AdminSchemeTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tableMessage, setTableMessage] = useState<string | null>(null);
  const [tableError, setTableError] = useState<string | null>(null);

  // Edit / Create modal state
  const [editingScheme, setEditingScheme] = useState<Scheme | null>(null);
  const [isCreatingScheme, setIsCreatingScheme] = useState(false);
  const [editName, setEditName] = useState('');
  const [editLevel, setEditLevel] = useState<SchemeLevel>('state');
  const [editState, setEditState] = useState('');
  const [editDomain, setEditDomain] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editDocsText, setEditDocsText] = useState('');
  const [editKnName, setEditKnName] = useState('');
  const [editHiName, setEditHiName] = useState('');
  const [editCriteria, setEditCriteria] = useState<EditableCriterionRow[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  const filteredSchemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return schemes;
    return schemes.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.domain.toLowerCase().includes(q) ||
        s.state.toLowerCase().includes(q),
    );
  }, [schemes, searchQuery]);

  const openEditor = (scheme: Scheme) => {
    setIsCreatingScheme(false);
    setEditingScheme(scheme);
    setEditName(scheme.name);
    setEditLevel(scheme.level);
    setEditState(scheme.state);
    setEditDomain(scheme.domain);
    setEditSummary(scheme.summary);
    setEditUrl(scheme.official_url);
    setEditDocsText(scheme.required_documents.join('\n'));
    setEditKnName(scheme.translations?.kn?.name || '');
    setEditHiName(scheme.translations?.hi?.name || '');
    setEditCriteria(
      scheme.criteria.map((c) => ({
        criterion_id: c.criterion_id,
        field: c.field,
        operator: c.operator,
        valueText: Array.isArray(c.value)
          ? c.value.join(', ')
          : String(c.value),
        clause_ref: c.clause_ref,
      })),
    );
    setEditError(null);
  };

  const openCreator = () => {
    setIsCreatingScheme(true);
    setEditingScheme(null);
    setEditName('');
    setEditLevel('state');
    setEditState('Karnataka');
    setEditDomain('Health');
    setEditSummary('');
    setEditUrl('https://sevasindhu.karnataka.gov.in/');
    setEditDocsText('Aadhaar Card\nRation Card');
    setEditKnName('');
    setEditHiName('');
    setEditCriteria([]);
    setEditError(null);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingScheme && !isCreatingScheme) return;
    setSavingEdit(true);
    setEditError(null);
    setTableMessage(null);
    setTableError(null);

    try {
      const payload = {
        name: editName.trim(),
        level: editLevel,
        state: editState.trim(),
        domain: editDomain.trim(),
        summary: editSummary.trim(),
        official_url: editUrl.trim(),
        required_documents: editDocsText
          .split('\n')
          .map((d) => d.trim())
          .filter(Boolean),
        criteria: editCriteria.map((c) => ({
          criterion_id: c.criterion_id,
          field: c.field,
          operator: c.operator,
          value: c.valueText,
          clause_ref: c.clause_ref,
        })),
        translations: {
          ...(editingScheme?.translations || {}),
          kn: {
            ...(editingScheme?.translations?.kn || {
              summary: editSummary.trim(),
              required_documents: [],
            }),
            name: editKnName.trim(),
          },
          hi: {
            ...(editingScheme?.translations?.hi || {
              summary: editSummary.trim(),
              required_documents: [],
            }),
            name: editHiName.trim(),
          },
        },
      };

      const targetUrl = isCreatingScheme
        ? '/api/schemes'
        : `/api/schemes/${encodeURIComponent(editingScheme!.id)}`;

      const res = await fetch(targetUrl, {
        method: isCreatingScheme ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to save scheme changes.');
      }

      onSchemesChanged(data.schemes, data.source);
      const rawDispatchStatus = data.dispatchSummary?.statusMessage;
      const cleanDispatchNote = rawDispatchStatus
        ? ` ${sanitizeCitizenErrorMessage(
            rawDispatchStatus,
            `Dispatched ${data.scheme.name} alerts to matching subscribers.`,
          )}`
        : '';
      setTableMessage(
        `${isCreatingScheme ? 'Published' : 'Updated'} "${data.scheme.name}" (${data.savedTo}).${data.warning ? ` ${data.warning}` : ''}${cleanDispatchNote}`,
      );
      setEditingScheme(null);
      setIsCreatingScheme(false);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to save scheme changes.',
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDispatchAlerts = async (scheme: Scheme) => {
    setDispatchingId(scheme.id);
    setTableError(null);
    setTableMessage(null);
    try {
      const res = await fetch('/api/notifications/dispatch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ schemeId: scheme.id }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to dispatch alerts.');
      }
      const fallbackBanner = `Dispatched ${scheme.name} alerts to matching subscribers.`;
      setTableMessage(
        sanitizeCitizenErrorMessage(data?.statusMessage, fallbackBanner),
      );
    } catch (err) {
      setTableError(
        err instanceof Error ? err.message : 'Failed to dispatch alerts.',
      );
    } finally {
      setDispatchingId(null);
    }
  };

  const handleDispatchAlerts = async (scheme: Scheme) => {
    setDispatchingId(scheme.id);
    setTableError(null);
    setTableMessage(null);
    try {
      const { client, configured } = await getBrowserSupabaseClient();
      if (!client || !configured) {
        throw new Error('Supabase client is not configured.');
      }

      const { data, error } = await client.functions.invoke(
        'dispatch-scheme-alerts',
        {
          body: {
            schemeId: scheme.id,
            schemeName: scheme.name,
            schemeSummary: scheme.summary,
            schemeDomain: scheme.domain,
            officialUrl: scheme.official_url,
          },
        },
      );

      if (error) {
        throw new Error(error.message || 'Failed to dispatch alerts.');
      }

      const fallbackBanner = `Dispatched ${scheme.name} alerts to matching subscribers.`;
      setTableMessage(
        sanitizeCitizenErrorMessage(data?.statusMessage, fallbackBanner),
      );
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : 'Failed to dispatch alerts.';
      const cleanMessage = /json\.parse|unexpected token|failed to fetch|edge function/i.test(
        rawMessage,
      )
        ? 'Alert dispatch service is unavailable right now. Ensure the dispatch-scheme-alerts Edge Function is deployed.'
        : rawMessage;
      setTableError(cleanMessage);
    } finally {
      setDispatchingId(null);
    }
  };

  const formatCriterionValue = (c: SchemeCriterion) =>
    Array.isArray(c.value) ? `[${c.value.join(', ')}]` : String(c.value);

  return (
    <section
      id="admin-scheme-table"
      className="rounded-xl border border-[#DFD8CA] bg-white p-6 sm:p-8"
    >
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#1C1917]">
            {t.adminSchemeTableTitle}{' '}
            <span className="font-mono text-base font-medium text-[#78716C]">
              ({schemes.length})
            </span>
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#57534E]">
            {t.adminSchemeTableSubtitle}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <button
            type="button"
            data-testid="admin-publish-scheme-btn"
            onClick={openCreator}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#9A3412] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#7C2D12] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.adminAddSchemeBtn}</span>
          </button>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]"
              aria-hidden="true"
            />
            <label htmlFor="admin-scheme-search" className="sr-only">
              {t.adminSearchPlaceholder}
            </label>
            <input
              id="admin-scheme-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.adminSearchPlaceholder}
              className="w-full rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] py-2 pl-8 pr-3 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {tableError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{tableError}</span>
        </div>
      )}

      {tableMessage && (
        <div
          role="status"
          data-testid="admin-table-status"
          className="mb-4 flex items-start gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#14532D]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{tableMessage}</span>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-[#E5E0D8]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E0D8] bg-[#F5F1EA] text-[#44403C]">
              <th className="px-4 py-3 font-semibold">Scheme &amp; ID</th>
              <th className="px-4 py-3 font-semibold">Level / State</th>
              <th className="px-4 py-3 font-semibold">Division</th>
              <th className="px-4 py-3 font-semibold">Criteria &amp; Portal</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE8DE] bg-white">
            {filteredSchemes.map((scheme) => {
              const isExpanded = expandedId === scheme.id;
              const isConfirmingDelete = confirmDeleteId === scheme.id;
              const safeUrl = isSafePublicHttpUrl(scheme.official_url)
                ? scheme.official_url
                : undefined;

              return (
                <tr key={scheme.id} className="align-top hover:bg-[#FAF8F4]">
                  <td className="px-4 py-3.5 max-w-xs">
                    <div className="font-semibold text-[#1C1917]">
                      {scheme.name}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#78716C]">
                      {scheme.id}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#57534E]">
                      {scheme.summary}
                    </p>
                  </td>

                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="font-medium text-[#1C1917]">
                      {t.levelLabels[scheme.level]}
                    </span>
                    <div className="text-[11px] text-[#78716C]">
                      {scheme.state}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-[#44403C]">
                    {t.divisionLabels[scheme.domain] ?? scheme.domain}
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : scheme.id)
                        }
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#1E3A8A] hover:underline"
                      >
                        <span>
                          {t.criteriaCountLabel(scheme.criteria.length)}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3 w-3" aria-hidden="true" />
                        )}
                      </button>

                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#57534E] hover:text-[#1C1917] hover:underline"
                        >
                          <span>Portal</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="mt-2.5 rounded-lg border border-[#E5E0D8] bg-[#FBF9F5] p-2.5">
                        <p className="mb-1.5 text-[11px] font-semibold text-[#44403C]">
                          {t.adminCriteriaReviewTitle}
                        </p>
                        {scheme.criteria.length === 0 ? (
                          <p className="text-[11px] text-[#78716C]">
                            No criteria rules attached.
                          </p>
                        ) : (
                          <ul className="space-y-1 text-[11px] text-[#44403C]">
                            {scheme.criteria.map((c) => (
                              <li key={c.criterion_id}>
                                <code className="font-mono text-[#9A3412]">
                                  {c.field} {c.operator} {formatCriterionValue(c)}
                                </code>{' '}
                                <span className="text-[#78716C]">
                                  — {c.clause_ref}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDeleteScheme(scheme)}
                          disabled={busyId === scheme.id}
                          className="inline-flex items-center gap-1 rounded-md bg-[#991B1B] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#7F1D1D] disabled:opacity-60"
                        >
                          {busyId === scheme.id && (
                            <Loader2
                              className="h-3 w-3 animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          <span>{t.adminConfirmDeleteBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-[#D6CEBE] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#44403C] hover:bg-[#F3EFE8]"
                        >
                          {t.adminCancelBtn}
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDispatchAlerts(scheme)}
                          disabled={dispatchingId === scheme.id}
                          aria-label={`${t.adminDispatchAlertsBtn} ${scheme.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1.5 text-[11px] font-semibold text-[#1E3A8A] hover:bg-[#DBEAFE] disabled:opacity-60"
                        >
                          {dispatchingId === scheme.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          ) : (
                            <Bell className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{t.adminDispatchAlertsBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditor(scheme)}
                          aria-label={`${t.adminEditBtn} ${scheme.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D6CEBE] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1C1917] hover:bg-[#F3EFE8]"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>{t.adminEditBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(scheme.id)}
                          aria-label={`${t.adminDeleteBtn} ${scheme.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>{t.adminDeleteBtn}</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Scheme Edit / Publish Modal */}
      {(editingScheme || isCreatingScheme) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1C1917]/50 p-4 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditingScheme(null);
              setIsCreatingScheme(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-scheme-modal-title"
            className="my-8 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#DFD8CA] bg-[#FBF9F5] p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E5E0D8] pb-4">
              <div>
                <h3
                  id="edit-scheme-modal-title"
                  className="font-display text-lg font-semibold text-[#1C1917]"
                >
                  {isCreatingScheme
                    ? t.adminPublishTitle
                    : `${t.adminEditBtn}: ${editingScheme?.name}`}
                </h3>
                <p className="font-mono text-xs text-[#78716C]">
                  {isCreatingScheme ? 'Auto-slug generated on publish' : editingScheme?.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingScheme(null);
                  setIsCreatingScheme(false);
                }}
                aria-label={t.adminCancelBtn}
                className="rounded-lg p-1.5 text-[#57534E] hover:bg-[#EFE9DD] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-scheme-name"
                    className="mb-1 block text-xs font-semibold text-[#44403C]"
                  >
                    Scheme Name (English)
                  </label>
                  <input
                    id="edit-scheme-name"
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-scheme-level"
                    className="mb-1 block text-xs font-semibold text-[#44403C]"
                  >
                    Level
                  </label>
                  <select
                    id="edit-scheme-level"
                    value={editLevel}
                    onChange={(e) =>
                      setEditLevel(e.target.value as SchemeLevel)
                    }
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                  >
                    <option value="state">State</option>
                    <option value="central">Central</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-scheme-state"
                    className="mb-1 block text-xs font-semibold text-[#44403C]"
                  >
                    State / Scope
                  </label>
                  <input
                    id="edit-scheme-state"
                    type="text"
                    required
                    value={editState}
                    onChange={(e) => setEditState(e.target.value)}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-scheme-domain"
                    className="mb-1 block text-xs font-semibold text-[#44403C]"
                  >
                    Division / Domain
                  </label>
                  <input
                    id="edit-scheme-domain"
                    type="text"
                    required
                    value={editDomain}
                    onChange={(e) => setEditDomain(e.target.value)}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-scheme-url"
                    className="mb-1 block text-xs font-semibold text-[#44403C]"
                  >
                    Official Portal URL
                  </label>
                  <input
                    id="edit-scheme-url"
                    type="url"
                    required
                    value={editUrl}
                    onChange={(e) => setEditUrl(e.target.value)}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-scheme-summary"
                    className="mb-1 block text-xs font-semibold text-[#44403C]"
                  >
                    Summary (English)
                  </label>
                  <textarea
                    id="edit-scheme-summary"
                    rows={2}
                    required
                    value={editSummary}
                    onChange={(e) => setEditSummary(e.target.value)}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-scheme-docs"
                    className="mb-1 block text-xs font-semibold text-[#44403C]"
                  >
                    Required Documents (one per line)
                  </label>
                  <textarea
                    id="edit-scheme-docs"
                    rows={3}
                    value={editDocsText}
                    onChange={(e) => setEditDocsText(e.target.value)}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-scheme-kn-name"
                    className="mb-1 block text-xs font-semibold text-[#44403C]"
                  >
                    Kannada Title (ಕನ್ನಡ)
                  </label>
                  <input
                    id="edit-scheme-kn-name"
                    type="text"
                    value={editKnName}
                    onChange={(e) => setEditKnName(e.target.value)}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-scheme-hi-name"
                    className="mb-1 block text-xs font-semibold text-[#44403C]"
                  >
                    Hindi Title (हिन्दी)
                  </label>
                  <input
                    id="edit-scheme-hi-name"
                    type="text"
                    value={editHiName}
                    onChange={(e) => setEditHiName(e.target.value)}
                    className="w-full rounded-lg border border-[#D6CEBE] bg-white px-3 py-2 text-xs text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>
              </div>

              {/* Criteria Editor */}
              <div className="rounded-lg border border-[#E5E0D8] bg-white p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1C1917]">
                    {t.adminCriteriaReviewTitle} ({editCriteria.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditCriteria((prev) => [
                        ...prev,
                        {
                          criterion_id: `${editingScheme?.id || 'scheme'}-c${prev.length + 1}`,
                          field: 'state',
                          operator: 'eq',
                          valueText: 'Karnataka',
                          clause_ref: 'Policy Clause',
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-2.5 py-1 text-[11px] font-semibold text-[#1C1917] hover:bg-[#EFE9DD]"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    <span>Add Criterion</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {editCriteria.map((row, idx) => (
                    <div
                      key={`${row.criterion_id}-${idx}`}
                      className="grid grid-cols-1 gap-2 rounded-lg border border-[#EDE8DE] bg-[#FBF9F5] p-2.5 sm:grid-cols-12"
                    >
                      <select
                        aria-label={`Criterion ${idx + 1} field`}
                        value={row.field}
                        onChange={(e) =>
                          setEditCriteria((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    field: e.target.value as CriterionField,
                                  }
                                : r,
                            ),
                          )
                        }
                        className="rounded border border-[#D6CEBE] bg-white px-2 py-1.5 text-[11px] sm:col-span-3"
                      >
                        {CRITERION_FIELDS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={`Criterion ${idx + 1} operator`}
                        value={row.operator}
                        onChange={(e) =>
                          setEditCriteria((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    operator: e.target
                                      .value as CriterionOperator,
                                  }
                                : r,
                            ),
                          )
                        }
                        className="rounded border border-[#D6CEBE] bg-white px-2 py-1.5 text-[11px] sm:col-span-2"
                      >
                        {CRITERION_OPERATORS.map((op) => (
                          <option key={op} value={op}>
                            {op}
                          </option>
                        ))}
                      </select>

                      <input
                        aria-label={`Criterion ${idx + 1} value`}
                        type="text"
                        value={row.valueText}
                        onChange={(e) =>
                          setEditCriteria((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? { ...r, valueText: e.target.value }
                                : r,
                            ),
                          )
                        }
                        placeholder="Value"
                        className="rounded border border-[#D6CEBE] bg-white px-2 py-1.5 font-mono text-[11px] sm:col-span-3"
                      />

                      <input
                        aria-label={`Criterion ${idx + 1} clause reference`}
                        type="text"
                        value={row.clause_ref}
                        onChange={(e) =>
                          setEditCriteria((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? { ...r, clause_ref: e.target.value }
                                : r,
                            ),
                          )
                        }
                        placeholder="Clause reference"
                        className="rounded border border-[#D6CEBE] bg-white px-2 py-1.5 text-[11px] sm:col-span-3"
                      />

                      <button
                        type="button"
                        aria-label={`Remove criterion ${idx + 1}`}
                        onClick={() =>
                          setEditCriteria((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        className="inline-flex items-center justify-center rounded border border-[#FECACA] bg-white p-1.5 text-[#991B1B] hover:bg-[#FEF2F2] sm:col-span-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {editError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{editError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E5E0D8] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setEditingScheme(null);
                    setIsCreatingScheme(false);
                  }}
                  className="rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-medium text-[#44403C] hover:bg-[#F3EFE8]"
                >
                  {t.adminCancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7C2D12] disabled:opacity-60"
                >
                  {savingEdit && (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {isCreatingScheme ? t.adminPublishBtn : t.adminSaveChangesBtn}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
