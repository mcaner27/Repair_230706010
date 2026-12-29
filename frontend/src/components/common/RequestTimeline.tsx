import { motion, useReducedMotion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { STATUS_VISUALS } from '@/components/common/statusConfig';
import { tr } from '@/i18n/tr';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { TimelineStep } from '@/types/api';

interface RequestTimelineProps {
  steps: TimelineStep[];
  className?: string;
}

export function RequestTimeline({ steps, className }: RequestTimelineProps) {
  const prefersReduced = useReducedMotion();
  const currentIdx = steps.findIndex((s) => s.state === 'CURRENT');
  const progressPercent =
    steps.length <= 1
      ? 100
      : currentIdx < 0
        ? 0
        : Math.round((currentIdx / (steps.length - 1)) * 100);

  return (
    <div className={cn('space-y-6', className)}>
      {/* Animated horizontal progress header bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>{tr.timeline.progressLabel}</span>
          <span className="tabular-nums font-semibold text-foreground">{progressPercent}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: prefersReduced ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'h-full rounded-full',
              steps[currentIdx]?.status === 'CLOSED'
                ? 'bg-rose-500'
                : 'bg-teal-600 dark:bg-teal-400'
            )}
          />
        </div>
      </div>

      {/* Vertical stepped timeline with sequential line fill */}
      <ol className="relative space-y-0" aria-label={tr.timeline.ariaLabel}>
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          const isDone = step.state === 'DONE';
          const isCurrent = step.state === 'CURRENT';
          const isClosed = step.status === 'CLOSED';
          const isDelivered = step.status === 'DELIVERED';
          const isTerminal = isClosed || isDelivered;
          const visual = STATUS_VISUALS[step.status];
          const StepIcon = visual.icon;

          return (
            <motion.li
              key={step.status}
              initial={prefersReduced ? false : { opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: 0.24,
                delay: prefersReduced ? 0 : index * 0.045,
                ease: 'easeOut',
              }}
              className="relative flex gap-4 pb-6 last:pb-0"
            >
              {/* Connecting vertical track */}
              {!isLast && (
                <div
                  className="absolute left-[17px] top-9 bottom-0 w-0.5 bg-border"
                  aria-hidden="true"
                >
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: isDone ? 1 : 0 }}
                    transition={{
                      duration: prefersReduced ? 0 : 0.3,
                      delay: prefersReduced ? 0 : index * 0.05,
                      ease: 'easeOut',
                    }}
                    style={{ transformOrigin: 'top' }}
                    className={cn(
                      'h-full w-full',
                      steps[index + 1]?.status === 'CLOSED'
                        ? 'bg-rose-500'
                        : 'bg-teal-600 dark:bg-teal-400'
                    )}
                  />
                </div>
              )}

              {/* Step node circle */}
              <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center">
                {isCurrent && !isTerminal && !prefersReduced && (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-teal-500/25 dark:bg-teal-400/25"
                    animate={{ scale: [1, 1.45, 1], opacity: [0.65, 0, 0.65] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}
                <div
                  className={cn(
                    'relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors',
                    isDone &&
                      'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950',
                    isCurrent &&
                      !isClosed &&
                      'border-teal-600 bg-teal-50 text-teal-700 ring-4 ring-teal-500/15 dark:border-teal-400 dark:bg-teal-950/70 dark:text-teal-300',
                    isCurrent &&
                      isClosed &&
                      'border-rose-500 bg-rose-50 text-rose-600 ring-4 ring-rose-500/15 dark:border-rose-400 dark:bg-rose-950/70 dark:text-rose-300',
                    step.state === 'UPCOMING' &&
                      'border-border bg-card text-muted-foreground/60'
                  )}
                >
                  {isDone ? (
                    <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  ) : isCurrent && isClosed ? (
                    <X className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                  ) : (
                    <StepIcon className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
              </div>

              {/* Step text content */}
              <div className="flex min-w-0 flex-1 flex-col pt-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'text-sm font-semibold',
                        isCurrent
                          ? isClosed
                            ? 'text-rose-700 dark:text-rose-300'
                            : 'text-foreground'
                          : isDone
                            ? 'text-foreground'
                            : 'text-muted-foreground'
                      )}
                    >
                      {step.label}
                    </span>
                    {isCurrent && (
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
                          isClosed
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                            : isDelivered
                              ? 'bg-green-100 text-green-700 dark:bg-green-950/80 dark:text-green-300'
                              : 'bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300'
                        )}
                      >
                        {isDelivered
                          ? tr.timeline.completedBadge
                          : isClosed
                            ? tr.timeline.terminalBadge
                            : tr.timeline.currentBadge}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-0.5 text-xs tabular-nums text-muted-foreground sm:mt-0 sm:shrink-0">
                  {step.at ? formatDateTime(step.at) : tr.timeline.waiting}
                </div>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
