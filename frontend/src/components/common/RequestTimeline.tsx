import { motion, useReducedMotion } from 'framer-motion';
import { Check, Minus, X } from 'lucide-react';
import { tr } from '@/i18n/tr';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { TimelineStep } from '@/types/api';

interface RequestTimelineProps {
  steps: TimelineStep[];
  animateFill?: boolean;
  className?: string;
}

export function RequestTimeline({
  steps,
  animateFill = false,
  className,
}: RequestTimelineProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const shouldAnimate = animateFill && !prefersReduced && steps.length > 1;

  const currentIdx = steps.findIndex((s) => s.state === 'CURRENT');
  const activeTargetIdx = currentIdx >= 0 ? currentIdx : 0;
  const isRejected = steps[activeTargetIdx]?.status === 'CLOSED';

  // Total fill + step activation finishes strictly under 1.0s (max ~0.82s)
  const fillDuration = 0.62;
  const perStepDelay = Math.min(0.075, 0.52 / Math.max(1, activeTargetIdx));

  const fillRatio =
    steps.length <= 1 ? 1 : activeTargetIdx / (steps.length - 1);

  return (
    <div className={cn('relative rounded-[5px] border border-border bg-card', className)}>
      <div className="relative px-4 py-3 sm:px-5 sm:py-4">
        {/* Continuous vertical rail behind step markers */}
        {steps.length > 1 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[45px] top-7 bottom-7 w-[2px] bg-border sm:left-[49px]"
          >
            <motion.div
              initial={shouldAnimate ? { scaleY: 0 } : false}
              animate={{ scaleY: 1 }}
              transition={{
                duration: shouldAnimate ? fillDuration : 0,
                ease: [0.25, 1, 0.5, 1],
              }}
              style={{
                transformOrigin: 'top',
                height: `${Math.round(fillRatio * 100)}%`,
              }}
              className={cn(
                'w-full',
                isRejected ? 'bg-rose-600' : 'bg-emerald-700'
              )}
            />
          </div>
        )}

        <ol className="relative space-y-2.5" aria-label={tr.timeline.ariaLabel}>
          {steps.map((step, index) => {
            const isDone = step.state === 'DONE';
            const isCurrent = step.state === 'CURRENT';
            const isClosed = step.status === 'CLOSED';
            const isDelivered = step.status === 'DELIVERED';
            const isReached = index <= activeTargetIdx;

            return (
              <motion.li
                key={step.status}
                initial={
                  shouldAnimate && isReached
                    ? { opacity: 0.45, x: -6 }
                    : false
                }
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: shouldAnimate ? 0.32 : 0,
                  delay: shouldAnimate && isReached ? index * perStepDelay : 0,
                  ease: [0.25, 1, 0.5, 1],
                }}
                className={cn(
                  'flex flex-col gap-1 rounded-[4px] px-2.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4',
                  isCurrent && !isClosed && 'bg-primary/[0.06]',
                  isCurrent && isClosed && 'bg-rose-500/[0.07]'
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-5 shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <span
                    className={cn(
                      'relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] border text-xs',
                      isDone && 'border-emerald-700 bg-emerald-700 text-white',
                      isCurrent && !isClosed && 'border-primary bg-card font-bold text-primary',
                      isCurrent && isClosed && 'border-rose-600 bg-rose-600 text-white',
                      step.state === 'UPCOMING' && 'border-border bg-card text-muted-foreground'
                    )}
                    aria-hidden="true"
                  >
                    {isDone ? (
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    ) : isCurrent && isClosed ? (
                      <X className="h-3 w-3 stroke-[2.5]" />
                    ) : isCurrent ? (
                      <span className="h-2 w-2 rounded-[2px] bg-primary" />
                    ) : (
                      <Minus className="h-3 w-3 opacity-50" />
                    )}
                  </span>

                  <span
                    className={cn(
                      'text-sm',
                      isCurrent
                        ? 'font-semibold text-foreground'
                        : isDone
                          ? 'font-medium text-foreground'
                          : 'text-muted-foreground'
                    )}
                  >
                    {step.label}
                  </span>

                  {isCurrent && (
                    <span
                      className={cn(
                        'rounded-[3px] border px-1.5 py-0.5 text-[11px] font-medium',
                        isClosed
                          ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'border-primary/35 bg-primary/10 text-primary'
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

                <div className="pl-11 font-mono text-xs tabular-nums text-muted-foreground sm:pl-0 sm:shrink-0">
                  {step.at ? formatDateTime(step.at) : tr.timeline.waiting}
                </div>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
