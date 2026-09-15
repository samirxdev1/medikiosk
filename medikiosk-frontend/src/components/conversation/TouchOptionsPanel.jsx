import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const TouchOptionsPanel = ({ options, onSelect }) => {
  const prefersReducedMotion = useReducedMotion();

  if (!options || options.length === 0) return null;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 10 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.25, ease: 'easeOut' }
    }
  };

  return (
    <motion.div 
      className="flex flex-col gap-4 w-full max-w-2xl mx-auto"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {options.map((option, idx) => (
        <motion.button
          key={idx}
          variants={itemVariants}
          whileTap={{ scale: prefersReducedMotion ? 1 : 0.98 }}
          onClick={() => onSelect(option)}
          className="w-full min-h-[56px] px-6 py-4 bg-surface border border-border rounded-xl text-left hover:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2 transition-colors shadow-card flex items-center justify-between group"
        >
          <span className="text-body-lg text-ink font-medium">{option}</span>
          <span className="text-primary opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true">
            Select
          </span>
        </motion.button>
      ))}
    </motion.div>
  );
};

export default TouchOptionsPanel;
