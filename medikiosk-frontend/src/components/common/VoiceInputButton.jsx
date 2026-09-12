import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Mic } from 'lucide-react';

const VoiceInputButton = ({ status = 'idle', onClick }) => {
  const prefersReducedMotion = useReducedMotion();
  
  const statusConfig = {
    idle: {
      text: 'Speak instead',
      color: 'text-primary',
      iconColor: 'text-primary',
      bg: 'bg-primary/10',
    },
    listening: {
      text: 'Listening…',
      color: 'text-primary',
      iconColor: 'text-white',
      bg: 'bg-primary',
    },
    success: {
      text: 'Got it',
      color: 'text-success',
      iconColor: 'text-success',
      bg: 'bg-success/10',
    },
    error: {
      text: "Didn't catch that, try again",
      color: 'text-alert',
      iconColor: 'text-alert',
      bg: 'bg-alert/10',
    },
  };

  const config = statusConfig[status];

  const iconVariants = {
    listening: {
      scale: prefersReducedMotion ? 1 : [1, 1.1, 1],
      opacity: prefersReducedMotion ? 1 : [1, 0.7, 1],
      transition: {
        duration: 1.8,
        ease: 'easeInOut',
        repeat: Infinity,
      },
    },
    idle: {
      scale: 1,
      opacity: 1,
    }
  };

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      onClick={onClick}
      aria-label={config.text}
      className={`flex items-center space-x-3 px-6 min-h-[56px] rounded-lg focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2 ${config.color}`}
    >
      <div className={`flex items-center justify-center w-12 h-12 rounded-full ${config.bg}`}>
        <motion.div
          animate={status === 'listening' ? 'listening' : 'idle'}
          variants={iconVariants}
        >
          <Mic className={`w-6 h-6 ${config.iconColor}`} />
        </motion.div>
      </div>
      <span className="text-body-lg font-medium">{config.text}</span>
    </motion.button>
  );
};

export default VoiceInputButton;
