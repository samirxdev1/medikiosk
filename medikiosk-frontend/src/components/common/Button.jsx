import React from 'react';
import { motion } from 'framer-motion';

const Button = ({
  variant = 'primary',
  size = 'kiosk',
  icon: Icon,
  disabled = false,
  disabledReason,
  onClick,
  children,
}) => {
  const baseClasses = 'flex items-center justify-center font-sans font-medium rounded-lg transition-colors focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
  
  const sizeClasses = {
    kiosk: 'min-h-[56px] px-6 text-body-lg',
    compact: 'min-h-[44px] px-4 text-body',
  };
  
  const variantClasses = {
    primary: 'bg-primary text-white hover:bg-primary-dark active:bg-primary-dark',
    secondary: 'bg-transparent border border-primary text-primary hover:bg-primary/5 active:bg-primary/10',
    destructive: 'bg-transparent border border-alert text-alert hover:bg-alert/5 active:bg-alert/10',
  };

  return (
    <div className="flex flex-col items-center">
      <motion.button
        whileTap={disabled ? {} : { scale: 0.98 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        disabled={disabled}
        onClick={onClick}
        className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]}`}
      >
        {Icon && <Icon className="w-6 h-6 mr-2" />}
        {children}
      </motion.button>
      {disabled && disabledReason && (
        <span className="text-caption text-ink-muted mt-2 text-center">{disabledReason}</span>
      )}
    </div>
  );
};

export default Button;
