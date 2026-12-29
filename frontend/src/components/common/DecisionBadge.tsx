import { DECISION_VISUALS } from '@/components/common/statusConfig';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { QuotationDecision } from '@/types/api';

interface DecisionBadgeProps {
  decision: QuotationDecision;
  className?: string;
}

export function DecisionBadge({ decision, className }: DecisionBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[4px] border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        DECISION_VISUALS[decision],
        className
      )}
    >
      {tr.decisions[decision]}
    </span>
  );
}
