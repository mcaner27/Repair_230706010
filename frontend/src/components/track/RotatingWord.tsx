import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/** Shows the words one after the other; `animated` off keeps the first one. */
export function RotatingWord({ words, animated }: { words: readonly string[]; animated: boolean }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!animated) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % words.length), 2800);
    return () => window.clearInterval(timer);
  }, [animated, words.length]);

  return (
    <span className="block overflow-hidden pb-[0.12em]">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[index]}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="block text-[#5bbcf5]"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
