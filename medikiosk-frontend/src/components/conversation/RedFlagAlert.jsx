import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

const RedFlagAlert = ({ symptom, onAcknowledge }) => {
  const prefersReducedMotion = useReducedMotion();

  // DESIGN.md Section 5: Full-width banner, --color-alert-bg background, --color-alert text/icon, 
  // appears at the top of the screen, cannot be dismissed without staff acknowledgment.
  // --motion-alert-entrance: 300ms ease-out (red-flag banner slide-down, one-time)
  
  const variants = {
    hidden: { y: '-100%', opacity: 0 },
    visible: { 
      y: 0, 
      opacity: 1,
      transition: { duration: 0.3, ease: 'easeOut' }
    }
  };

  const reducedMotionVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.3 } }
  };

  return (
    <motion.div 
      initial="hidden"
      animate="visible"
      variants={prefersReducedMotion ? reducedMotionVariants : variants}
      className="w-full bg-alert-bg border-b border-alert/20 px-6 py-4 z-50 flex flex-col sm:flex-row items-center justify-between shadow-sm"
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-start sm:items-center space-x-4 mb-4 sm:mb-0 w-full">
        <div className="flex-shrink-0 mt-1 sm:mt-0">
          <AlertTriangle className="w-8 h-8 text-alert" />
        </div>
        <div className="flex-1">
          <h2 className="text-body-lg font-semibold text-alert mb-1">
            Important Notice
          </h2>
          <p className="text-body text-alert/90">
            {symptom ? `You mentioned ${symptom}. ` : ''}
            Please notify the staff immediately so we can prioritize your care.
          </p>
        </div>
      </div>
      <button 
        onClick={onAcknowledge}
        className="shrink-0 w-full sm:w-auto min-h-[56px] px-8 bg-alert text-white rounded-lg text-body-lg font-medium hover:bg-alert/90 transition-colors focus:outline-none focus:ring-[3px] focus:ring-alert focus:ring-offset-2 focus:ring-offset-alert-bg"
      >
        I have notified staff (Continue)
      </button>
    </motion.div>
  );
};

export default RedFlagAlert;
