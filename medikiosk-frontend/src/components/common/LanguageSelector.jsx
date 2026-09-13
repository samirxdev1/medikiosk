import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';

/**
 * LanguageSelector component adhering to DESIGN.md Section 5 & Accessibility requirements.
 * Large tappable targets (min 72px height), native script names, checkmark icon for selection state.
 */
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  show: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
};

const LanguageSelector = ({
  languages = [],
  selectedLanguage,
  onSelectLanguage,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const containerMotionProps = prefersReducedMotion
    ? {}
    : {
        variants: containerVariants,
        initial: 'hidden',
        animate: 'show',
      };

  const itemMotionProps = prefersReducedMotion
    ? {}
    : {
        variants: itemVariants,
      };

  return (
    <motion.div
      {...containerMotionProps}
      className="grid grid-cols-2 gap-4 sm:gap-6 w-full max-w-[640px] my-6"
    >
      {languages.map((lang) => {
        const isSelected = selectedLanguage === lang.code;

        return (
          <motion.button
            key={lang.code}
            {...itemMotionProps}
            whileTap={prefersReducedMotion ? {} : { scale: 0.97 }}
            onClick={() => onSelectLanguage(lang.code)}
            aria-pressed={isSelected}
            aria-label={`Select ${lang.name || lang.nativeName}`}
            /* DESIGN.md Gap Note: Minimum 72px touch-target height for kiosk language buttons to accommodate elderly/low-dexterity users */
            className={`relative min-h-[76px] px-6 rounded-xl flex items-center justify-between font-sans transition-all duration-250 select-none focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2 ${
              isSelected
                ? 'bg-primary text-white border-2 border-primary-dark shadow-md ring-2 ring-primary/30'
                : 'bg-surface text-ink border-2 border-border hover:border-primary/50 hover:bg-base shadow-card'
            }`}
          >
            <div className="flex flex-col items-start text-left">
              {/* Prominent Native Script Name */}
              <span className="text-[24px] font-semibold leading-tight">
                {lang.nativeName}
              </span>
              {/* Secondary English Name if different */}
              {lang.name && lang.name !== lang.nativeName && (
                <span
                  className={`text-[15px] ${
                    isSelected ? 'text-white/80' : 'text-ink-muted'
                  }`}
                >
                  {lang.name}
                </span>
              )}
            </div>

            {/* Checkmark icon ensures state is not conveyed by color alone (Accessibility requirement) */}
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
                isSelected
                  ? 'bg-white text-primary'
                  : 'bg-border/40 text-transparent'
              }`}
            >
              <Check className={`w-6 h-6 stroke-[3] ${isSelected ? 'opacity-100' : 'opacity-0'}`} />
            </div>
          </motion.button>
        );
      })}
    </motion.div>
  );
};

export default LanguageSelector;
