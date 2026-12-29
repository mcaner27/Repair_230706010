import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { RequestStatus } from '@/types/api';

const STEPS: RequestStatus[] = [
  'NEW',
  'ASSIGNED',
  'UNDER_INSPECTION',
  'QUOTED',
  'APPROVED',
  'IN_REPAIR',
  'REPAIRED',
  'DELIVERED',
];
const REPAIRED = STEPS.indexOf('REPAIRED');
const STEP_MS = 1500;
const LAST_STEP_MS = 3200;

/** Cracks spreading from one impact point, drawn in a 228 x 480 screen. */
const CRACKS = [
  'M150 132 L168 104 L176 70 L196 38 L204 0',
  'M150 132 L132 98 L126 60 L104 28 L98 0',
  'M150 132 L112 112 L70 104 L34 78 L0 72',
  'M150 132 L108 146 L74 170 L30 178 L0 200',
  'M150 132 L126 176 L112 226 L80 268 L70 330 L42 372',
  'M150 132 L156 184 L144 238 L158 296 L148 352',
  'M150 132 L184 166 L196 214 L228 246',
  'M150 132 L190 126 L228 134',
  'M150 132 L186 98 L228 78',
  'M126 60 L176 70',
  'M132 98 L168 104 L190 126 L184 166 L156 184 L126 176 L108 146 L112 112 Z',
  'M70 104 L74 170 L112 226 L144 238 L196 214',
  'M34 78 L30 178',
];

interface RepairPhoneProps {
  className?: string;
}

/** Decorative: a broken phone that follows the real request statuses until it is repaired. */
export function RepairPhone({ className }: RepairPhoneProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = Boolean(useReducedMotion());
  const inView = useInView(ref);
  const [step, setStep] = useState(0);
  const running = inView && !reduced;

  useEffect(() => {
    if (!running) return;
    const wait = step === STEPS.length - 1 ? LAST_STEP_MS : STEP_MS;
    const timer = window.setTimeout(() => setStep((current) => (current + 1) % STEPS.length), wait);
    return () => window.clearTimeout(timer);
  }, [running, step]);

  const broken = step < REPAIRED;

  return (
    <div ref={ref} aria-hidden="true" className={cn('select-none [perspective:1100px]', className)}>
      <motion.div
        initial={{ rotateX: 6, rotateY: -20, rotateZ: 7 }}
        animate={running ? { y: [0, -14, 0], rotateY: [-20, -12, -20], rotateZ: [7, 5, 7] } : undefined}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-[22.8em] rounded-[3.4em] bg-gradient-to-br from-[#dfe5ea] via-[#8d99a3] to-[#4b5862] p-[0.35em] shadow-[-1px_1px_0_#aab4bc,-2px_2px_0_#98a3ac,-3px_3px_0_#87939d,-4px_4px_0_#76838d,-5px_5px_0_#65727c,-6px_6px_0_#55626c,-34px_44px_60px_rgba(0,0,0,0.5)]"
      >
        <div className="rounded-[3.1em] bg-black p-[0.75em]">
          <div className="relative h-[45em] overflow-hidden rounded-[2.5em] bg-gradient-to-b from-[#0d78bd] to-[#073f66] text-white">
            <div className="absolute left-1/2 top-[0.9em] h-[1.7em] w-[6em] -translate-x-1/2 rounded-full bg-black" />

            <div className="px-[1.7em] pt-[4.2em]">
              <p className="text-[1.05em] font-semibold text-white/80">{tr.track.requestNoLabel}</p>
              <p className="text-[2em] font-extrabold leading-tight tracking-tight">{tr.track.requestNoPlaceholder}</p>

              <ol className="relative mt-[1.8em]">
                <span className="absolute bottom-[1.9em] left-[0.95em] top-[1.9em] w-[0.18em] bg-white/25" />
                <motion.span
                  className="absolute bottom-[1.9em] left-[0.95em] top-[1.9em] w-[0.18em] origin-top bg-white"
                  initial={false}
                  animate={{ scaleY: step / (STEPS.length - 1) }}
                  transition={{ duration: step === 0 ? 0 : 0.6, ease: 'easeOut' }}
                />
                {STEPS.map((status, index) => (
                  <li key={status} className="relative flex h-[3.95em] items-center gap-[1em]">
                    <span
                      className={cn(
                        'relative z-10 grid h-[2.1em] w-[2.1em] place-items-center rounded-full border-[0.18em] transition-colors duration-500',
                        index <= step ? 'border-white bg-white text-[#0b6cac]' : 'border-white/40 bg-[#0a5f98] text-transparent'
                      )}
                    >
                      <Check className="h-[1.2em] w-[1.2em]" strokeWidth={4} />
                    </span>
                    <span
                      className={cn(
                        'text-[1.2em] leading-tight transition-opacity duration-500',
                        index === step ? 'font-extrabold opacity-100' : 'font-medium',
                        index < step && 'opacity-80',
                        index > step && 'opacity-45'
                      )}
                    >
                      {tr.statuses[status]}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <svg viewBox="0 0 228 480" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <motion.path
                d="M150 132 L112 112 L132 98 L168 104 L190 126 Z M150 132 L126 176 L156 184 Z"
                fill="white"
                initial={false}
                animate={{ opacity: broken ? 0.16 : 0 }}
                transition={{ duration: 0.6 }}
              />
              {CRACKS.map((d, index) => (
                <motion.path
                  key={d}
                  d={d}
                  fill="none"
                  stroke="white"
                  strokeWidth={index < 9 ? 1.5 : 0.9}
                  strokeLinejoin="bevel"
                  initial={false}
                  animate={{ pathLength: broken ? 1 : 0, opacity: broken ? 0.75 : 0 }}
                  transition={{ duration: broken ? 0.35 : 1, ease: broken ? 'easeOut' : 'easeInOut' }}
                />
              ))}
            </svg>

            {/* A light passes over the glass once the repair is finished. */}
            <motion.div
              initial={false}
              animate={{ x: broken ? '-160%' : '260%' }}
              transition={{ duration: broken ? 0 : 1.3, delay: broken ? 0 : 0.5, ease: 'easeInOut' }}
              className="absolute -top-[10%] left-0 h-[120%] w-[45%] -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
