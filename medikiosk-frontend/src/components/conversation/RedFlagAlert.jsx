import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

/**
 * RedFlagAlert — DESIGN.md §5 compliance:
 * "Full-width banner, --color-alert-bg background, --color-alert text/icon,
 *  appears at the top of the screen, cannot be dismissed without staff acknowledgment."
 *
 * Rendered as position:fixed so it overlays the layout without contributing any
 * height to the document flow (fixing the original overflow root cause).
 * Slide-down entrance per --motion-alert-entrance: 300ms ease-out.
 */
const RedFlagAlert = ({ symptom, onAcknowledge }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { y: '-100%', opacity: 0 }}
      animate={prefersReducedMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { y: '-100%', opacity: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="fixed top-0 left-0 right-0 z-[100] bg-alert-bg border-b-2 border-alert/30 px-6 py-4 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4"
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-start sm:items-center gap-4 flex-1 min-w-0">
        <div className="shrink-0">
          <AlertTriangle className="w-7 h-7 text-alert" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="text-body-lg font-semibold text-alert mb-0.5">
            Important Notice
          </h2>
          <p className="text-body text-alert/90 leading-snug">
            {symptom ? `You mentioned ${symptom}. ` : ''}
            Please notify a staff member immediately so we can prioritize your care.
          </p>
        </div>
      </div>
      <button
        onClick={onAcknowledge}
        className="shrink-0 w-full sm:w-auto min-h-[56px] px-8 bg-alert text-white rounded-lg text-body font-medium hover:bg-alert/90 transition-colors focus:outline-none focus:ring-[3px] focus:ring-alert focus:ring-offset-2 focus:ring-offset-alert-bg"
      >
        I have notified staff
      </button>
    </motion.div>
  );
};

export default RedFlagAlert;
