import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface SuccessCheckProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function SuccessCheck({ size = 'md', className }: SuccessCheckProps) {
  const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-16 w-16' : 'h-12 w-12';

  return (
    <motion.div
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'inline-flex items-center justify-center rounded-full bg-teal-500/15 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400',
        dim,
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-3/5 w-3/5 fill-none stroke-current" strokeWidth={2.6}>
        <motion.path
          d="M5 13l4 4L19 7"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.32, delay: 0.08, ease: 'easeOut' }}
        />
      </svg>
    </motion.div>
  );
}
