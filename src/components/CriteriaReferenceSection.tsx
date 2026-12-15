import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  SUPPORTED_CRITERION_FIELDS,
  SUPPORTED_CRITERION_OPERATORS,
  type CriterionField,
  type CriterionOperator,
  type Scheme,
} from '../types/scheme.ts';
import { formatCriterionValue } from '../utils/evaluator.ts';
import type { UiDictionary } from '../utils/i18n.ts';

interface CriteriaReferenceSectionProps {
  schemes: Scheme[];
  t: UiDictionary;
}

const FIELD_OPERATORS_MAP: Record<CriterionField, CriterionOperator[]> = {
  state: ['eq', 'ne', 'in'],
  age: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
  annual_income: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
  gender: ['eq', 'ne', 'in'],
  occupation: ['eq', 'ne', 'in'],
  land_acres: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
  is_student: ['eq', 'ne'],
  has_disability: ['eq', 'ne'],
};

const SUPABASE_SCHEMA_PREVIEW = `CREATE TABLE IF NOT EXISTS public.schemes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('state', 'central')),
  state TEXT NOT NULL DEFAULT 'Karnataka',
  domain TEXT NOT NULL,
  summary TEXT NOT NULL,
  official_url TEXT NOT NULL,
  required_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
  translations JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.citizen_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  domains TEXT[] NOT NULL DEFAULT '{}'::text[],
  levels TEXT[] NOT NULL DEFAULT ARRAY['state', 'central']::text[],
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.scheme_notifications_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id TEXT NOT NULL REFERENCES public.schemes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel = 'email'),
  recipient TEXT,
  status TEXT NOT NULL,
  provider TEXT NOT NULL,
  status_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (scheme_id, user_id, channel)
);`;

export function CriteriaReferenceSection({
  schemes,
  t,
}: CriteriaReferenceSectionProps) {
  const [showSchema, setShowSchema] = useState(false);

  return (
    <section
      id="criteria-reference"
      className="rounded-xl border border-[#DFD8CA] bg-white p-6 sm:p-8"
    >
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#1C1917]">
            {t.referenceTitle}
          </h2>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#57534E]">
            {t.referenceSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSchema((prev) => !prev)}
          aria-expanded={showSchema}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-semibold text-[#44403C] transition-colors hover:bg-[#F3EFE8] whitespace-nowrap shrink-0"
        >
          <span>{showSchema ? t.hideSqlBtn : t.viewSqlBtn}</span>
          {showSchema ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {showSchema && (
        <pre className="mb-6 overflow-x-auto rounded-xl border border-[#DFD8CA] bg-[#1C1917] p-4 text-xs leading-relaxed text-[#F5F2EB] font-mono">
          <code>{SUPABASE_SCHEMA_PREVIEW}</code>
        </pre>
      )}

      {/* Supported Operators Strip */}
      <div className="mb-5 flex flex-wrap items-center gap-3 text-xs text-[#57534E]">
        <span className="font-semibold text-[#1C1917]">
          {t.referenceCols.operators}:
        </span>
        {SUPPORTED_CRITERION_OPERATORS.map((op, i) => (
          <span key={op} className="inline-flex items-center gap-2">
            <code className="font-mono font-medium text-[#9A3412]">
              {t.operatorLabels[op]}
            </code>
            {i < SUPPORTED_CRITERION_OPERATORS.length - 1 && (
              <span aria-hidden="true" className="text-[#D6CEBE]">
                ·
              </span>
            )}
          </span>
        ))}
      </div>

      {/* Criteria Reference Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E5E0D8] bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5E0D8] bg-[#F7F4EE] text-xs font-semibold text-[#44403C]">
              <th className="px-4 py-3.5">{t.referenceCols.field}</th>
              <th className="px-4 py-3.5">{t.referenceCols.operators}</th>
              <th className="px-4 py-3.5">{t.referenceCols.activeRules}</th>
              <th className="px-4 py-3.5">{t.referenceCols.purpose}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0ECE4] text-xs sm:text-sm">
            {SUPPORTED_CRITERION_FIELDS.map((field) => {
              const activeRules = schemes.flatMap((scheme) =>
                scheme.criteria
                  .filter((c) => c.field === field)
                  .map((c) => ({
                    schemeName: scheme.name,
                    rule: `${c.operator} ${formatCriterionValue(c.value)}`,
                  })),
              );

              return (
                <tr key={field} className="align-top hover:bg-[#FBF9F5]">
                  <td className="px-4 py-3.5">
                    <div className="font-mono text-xs font-semibold text-[#1C1917]">
                      {field}
                    </div>
                    <div className="mt-0.5 text-xs text-[#78716C]">
                      {t.fields[field]}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-[#44403C] whitespace-nowrap">
                    {FIELD_OPERATORS_MAP[field].join(', ')}
                  </td>
                  <td className="px-4 py-3.5">
                    {activeRules.length > 0 ? (
                      <ul className="space-y-1 text-xs text-[#44403C]">
                        {activeRules.slice(0, 3).map((item, idx) => (
                          <li key={idx}>
                            <code className="font-mono font-medium text-[#9A3412]">
                              {item.rule}
                            </code>{' '}
                            <span className="text-[#78716C]">
                              ({item.schemeName})
                            </span>
                          </li>
                        ))}
                        {activeRules.length > 3 && (
                          <li className="font-mono text-[11px] text-[#78716C] tabular-nums">
                            +{activeRules.length - 3} more active rules
                          </li>
                        )}
                      </ul>
                    ) : (
                      <span className="text-xs text-[#78716C]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs leading-relaxed text-[#57534E]">
                    {t.fieldPurposes[field]}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
