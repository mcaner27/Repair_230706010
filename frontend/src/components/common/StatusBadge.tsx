import { AnimatePresence, motion } from 'framer-motion';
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
  const Icon = visual.icon;
  const text = label || tr.statuses[status];

  const sizeClass =
    size === 'sm'
      ? 'px-2 py-0.5 text-[11px] gap-1'
      : size === 'lg'
        ? 'px-3.5 py-1.5 text-sm gap-2'
        : 'px-2.5 py-1 text-xs gap-1.5';

  const iconClass =
    size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <motion.span
      layout
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={cn(
        'inline-flex items-center rounded-full border font-medium whitespace-nowrap',
        visual.badgeClass,
        sizeClass,
        className
      )}
      data-status={status}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={status}
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.88 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="inline-flex items-center gap-1.5"
        >
          <Icon className={cn(iconClass, 'shrink-0')} aria-hidden="true" />
          <span>{text}</span>
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}
