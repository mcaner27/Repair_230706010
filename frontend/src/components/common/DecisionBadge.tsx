import { Clock, CheckCircle2, XCircle } from 'lucide-react';
import { DECISION_VISUALS } from '@/components/common/statusConfig';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { QuotationDecision } from '@/types/api';

interface DecisionBadgeProps {
  decision: QuotationDecision;
  className?: string;
}

export function DecisionBadge({ decision, className }: DecisionBadgeProps) {
  const Icon =
    decision === 'ACCEPTED' ? CheckCircle2 : decision === 'REJECTED' ? XCircle : Clock;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        DECISION_VISUALS[decision],
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {tr.decisions[decision]}
    </span>
  );
}
