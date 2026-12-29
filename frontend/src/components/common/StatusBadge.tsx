import { STATUS_VISUALS } from '@/components/common/statusConfig';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { RequestStatus } from '@/types/api';

interface StatusBadgeProps {
  status: RequestStatus;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function StatusBadge({ status, label, size = 'md', className }: StatusBadgeProps) {
  const visual = STATUS_VISUALS[status];
  const text = label || tr.statuses[status];

  const sizeClass =
    size === 'sm'
      ? 'px-1.5 py-0.5 text-[11px]'
      : size === 'lg'
        ? 'px-2.5 py-1 text-xs'
        : 'px-2 py-0.5 text-xs';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[4px] border font-medium whitespace-nowrap',
        visual.badgeClass,
        sizeClass,
        className
      )}
      data-status={status}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', visual.dotClass)} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
