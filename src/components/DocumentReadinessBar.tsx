import { CheckCircle2, RotateCcw } from 'lucide-react';
import type { Scheme } from '../types/scheme.ts';
import type { SchemeReadinessSummary } from '../utils/documentChecklist.ts';
import type { UiDictionary } from '../utils/i18n.ts';

interface DocumentReadinessBarProps {
  scheme: Scheme;
  readiness: SchemeReadinessSummary;
  onResetChecklist: (scheme: Scheme) => void;
  t: UiDictionary;
  compact?: boolean;
}

export function DocumentReadinessBar({
  scheme,
  readiness,
  onResetChecklist,
  t,
  compact = false,
}: DocumentReadinessBarProps) {
  if (readiness.total === 0) return null;

  return (
    <div
      data-testid={`readiness-bar-${scheme.id}`}
      className={compact ? 'space-y-1.5' : 'space-y-2'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {readiness.isReadyToApply ? (
          <span
            data-testid={`readiness-badge-${scheme.id}`}
            className="inline-flex items-center gap-1 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-semibold text-[#14532D]"
          >
            <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t.readyToApplyBadge}</span>
          </span>
        ) : (
          <span
            data-testid={`readiness-badge-${scheme.id}`}
            className="text-xs font-medium text-[#57534E] tabular-nums"
          >
            {t.docsReadyProgressLabel(readiness.ready, readiness.total)}
          </span>
        )}

        {readiness.ready > 0 && (
          <button
            type="button"
            data-testid={`reset-checklist-${scheme.id}`}
            onClick={() => onResetChecklist(scheme)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A3412] hover:text-[#7C2D12] hover:underline whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{t.resetChecklistBtn}</span>
          </button>
        )}
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={readiness.total}
        aria-valuenow={readiness.ready}
        aria-label={t.docsReadyProgressLabel(readiness.ready, readiness.total)}
        className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE9DD]"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            readiness.isReadyToApply ? 'bg-[#14532D]' : 'bg-[#9A3412]'
          }`}
          style={{ width: `${readiness.percentage}%` }}
        />
      </div>
    </div>
  );
}
