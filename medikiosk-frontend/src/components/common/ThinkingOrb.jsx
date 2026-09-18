import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const ThinkingOrb = ({ state = 'breathing' }) => {
  const prefersReducedMotion = useReducedMotion();

  // "connecting", "listening", "working", "solving", "breathing"
  const stateConfig = {
    breathing: {
      scale: prefersReducedMotion ? 1 : [1, 1.05, 1],
      opacity: prefersReducedMotion ? 1 : [0.7, 0.9, 0.7],
      transition: { duration: 3, ease: 'easeInOut', repeat: Infinity },
      color: 'bg-primary/20',
      coreColor: 'bg-primary/40',
    },
    composing: {
      scale: prefersReducedMotion ? 1 : [0.95, 1.05, 0.95],
      opacity: prefersReducedMotion ? 1 : [0.6, 0.9, 0.6],
      transition: { duration: 2.5, ease: 'easeInOut', repeat: Infinity },
      color: 'bg-primary/25',
      coreColor: 'bg-primary/50',
    },
    listening: {
      scale: prefersReducedMotion ? 1 : [1, 1.15, 1],
      opacity: prefersReducedMotion ? 1 : [0.8, 1, 0.8],
      transition: { duration: 1.5, ease: 'easeInOut', repeat: Infinity },
      color: 'bg-accent/20',
      coreColor: 'bg-accent/60',
    },
    working: {
      scale: prefersReducedMotion ? 1 : [0.95, 1.05, 0.95],
      opacity: prefersReducedMotion ? 1 : [0.6, 1, 0.6],
      transition: { duration: 0.8, ease: 'easeInOut', repeat: Infinity },
      color: 'bg-primary/30',
      coreColor: 'bg-primary/70',
    },
    solving: {
      scale: prefersReducedMotion ? 1 : [1, 1.1, 1],
      opacity: prefersReducedMotion ? 1 : [0.7, 0.9, 0.7],
      transition: { duration: 1.2, ease: 'easeInOut', repeat: Infinity },
      color: 'bg-success/20',
      coreColor: 'bg-success/50',
    },
    connecting: {
      scale: prefersReducedMotion ? 1 : [0.9, 1.0, 0.9],
      opacity: prefersReducedMotion ? 1 : [0.5, 0.8, 0.5],
      transition: { duration: 2, ease: 'easeInOut', repeat: Infinity },
      color: 'bg-ink-muted/20',
      coreColor: 'bg-ink-muted/50',
    },
  };

  const config = stateConfig[state] || stateConfig.breathing;

  return (
    <div className="relative flex items-center justify-center w-16 h-16 shrink-0" aria-label={`AI state: ${state}`}>
      {/* Outer Glow */}
      <motion.div
        animate={{ scale: config.scale, opacity: config.opacity }}
        transition={config.transition}
        className={`absolute inset-0 rounded-full ${config.color} blur-md`}
      />
      {/* Inner Core */}
      <motion.div
        animate={{ scale: config.scale, opacity: config.opacity }}
        transition={config.transition}
        className={`absolute inset-2 rounded-full ${config.coreColor} blur-sm`}
      />
      {/* Solid Center */}
      <div className="absolute inset-4 rounded-full bg-surface shadow-sm" />
    </div>
  );
};

export default ThinkingOrb;
