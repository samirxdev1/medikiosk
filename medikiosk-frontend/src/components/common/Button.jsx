import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Button Component adhering to DESIGN.md Section 5 rules.
 * Kiosk touch targets default to min-h-[72px] for patient-facing primary actions.
 */
const Button = React.forwardRef(({
  variant = 'primary',
  size = 'kiosk',
  icon: Icon,
  disabled = false,
  disabledReason,
  onClick,
  children,
  className = '',
  fullWidth = true,
  ariaLabel,
  type = 'button',
}, ref) => {
  const prefersReducedMotion = useReducedMotion();

  const baseClasses = 
    'inline-flex items-center justify-center font-sans font-semibold rounded-lg transition-all duration-200 ' +
    'focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2 ' +
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none';

  const sizeClasses = {
    /* DESIGN.md Gap Note: Primary kiosk touch target size is set to min-h-[72px] for maximum tap accessibility for elderly/low-dexterity patients */
    kiosk: 'min-h-[72px] px-8 text-[22px] tracking-wide',
    compact: 'min-h-[56px] px-6 text-body-lg',
  };

  const variantClasses = {
    primary: 'bg-primary text-white hover:bg-primary-dark active:bg-primary-dark shadow-card',
    secondary: 'bg-surface border-2 border-primary text-primary hover:bg-primary/5 active:bg-primary/10',
    destructive: 'bg-surface border-2 border-alert text-alert hover:bg-alert-bg active:bg-alert/20',
  };

  return (
    <div className={`flex flex-col items-center ${fullWidth ? 'w-full' : ''}`}>
      <motion.button
        ref={ref}
        type={type}
        whileTap={disabled || prefersReducedMotion ? {} : { scale: 0.97 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        disabled={disabled}
        onClick={disabled ? undefined : onClick}
        aria-label={ariaLabel}
        aria-disabled={disabled}
        className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      >
        {Icon && <Icon className="w-7 h-7 mr-3 shrink-0" />}
        <span>{children}</span>
      </motion.button>
      {disabled && disabledReason && (
        <span className="text-caption text-ink-muted mt-2 text-center select-none">
          {disabledReason}
        </span>
      )}
    </div>
  );
});

Button.displayName = 'Button';

export default Button;
