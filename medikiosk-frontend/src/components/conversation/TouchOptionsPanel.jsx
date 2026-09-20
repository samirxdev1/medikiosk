import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * TouchOptionsPanel — DESIGN.md compliance:
 *  - Staggered entrance: 0.06s between items, 250ms per item, ease-out (--motion-standard)
 *  - No bounce/elastic easing
 *  - min-h-[56px] touch targets per DESIGN.md §4
 *  - border-radius 8px for buttons per DESIGN.md §4
 *  - Active-state: border-primary focus ring (not just hover)
 */
const TouchOptionsPanel = ({ options, onSelect }) => {
  const prefersReducedMotion = useReducedMotion();

  if (!options || options.length === 0) return null;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.06,
        delayChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.25, ease: 'easeOut' },
    },
  };

  return (
    <motion.div
      className="flex flex-col gap-3 w-full"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {options.map((option, idx) => (
        <motion.button
          key={idx}
          variants={itemVariants}
          whileTap={{ scale: prefersReducedMotion ? 1 : 0.98 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          onClick={() => onSelect(option)}
          className="w-full min-h-[56px] px-6 py-4 bg-surface border border-border rounded-lg text-left hover:border-primary hover:bg-primary/5 focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2 transition-colors shadow-card"
        >
          <span className="text-body-lg text-ink font-medium">{option}</span>
        </motion.button>
      ))}
    </motion.div>
  );
};

export default TouchOptionsPanel;
