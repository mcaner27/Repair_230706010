import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { cn } from '@/lib/utils';

const TRACES = [
  'M520 20 H400 L360 60 H210 L170 100 H60',
  'M520 60 H430 L380 110 H270 L230 150 H120',
  'M520 100 H460 L400 160 H320 L280 200 H190',
  'M520 140 H490 L430 200 H370 L330 240 H260',
];
const PADS = [[60, 100], [120, 150], [190, 200], [260, 240]] as const;

/** Decorative circuit board lines that are drawn while the section scrolls into view. */
export function CircuitTrace({ animated, className }: { animated: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 90%', 'end 45%'] });
  const drawn = useTransform(scrollYProgress, [0, 0.85], [0, 1]);
  const pads = useTransform(scrollYProgress, [0.75, 1], [0, 1]);

  return (
    <div ref={ref} aria-hidden="true" className={cn('pointer-events-none', className)}>
      <svg viewBox="0 0 520 260" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="2">
        {TRACES.map((d) => (
          <motion.path key={d} d={d} style={animated ? { pathLength: drawn } : undefined} />
        ))}
        {PADS.map(([x, y]) => (
          <motion.circle key={x} cx={x - 7} cy={y} r="7" style={animated ? { opacity: pads } : undefined} />
        ))}
      </svg>
    </div>
  );
}
