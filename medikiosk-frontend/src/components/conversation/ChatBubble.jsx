import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { User, Bot } from 'lucide-react';

const ChatBubble = ({ message, isAi, timestamp }) => {
  const prefersReducedMotion = useReducedMotion();

  const variants = {
    hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 10 },
    visible: { 
      opacity: 1, 
      y: 0, 
      transition: { duration: 0.25, ease: 'easeOut' } // --motion-standard
    }
  };

  const bubbleClasses = isAi 
    ? 'bg-base border border-border text-ink' 
    : 'bg-primary text-white ml-auto';

  const containerClasses = isAi ? 'flex-row' : 'flex-row-reverse';

  return (
    <motion.div 
      variants={variants}
      initial="hidden"
      animate="visible"
      className={`flex w-full items-end gap-3 mb-6 ${containerClasses}`}
    >
      <div className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${isAi ? 'bg-white shadow-card border border-border' : 'bg-primary-dark'}`}>
        {isAi ? <Bot className="w-6 h-6 text-primary" /> : <User className="w-6 h-6 text-white" />}
      </div>
      
      <div className={`flex flex-col max-w-[80%] ${isAi ? 'items-start' : 'items-end'}`}>
        <div className={`rounded-2xl px-6 py-4 shadow-card ${bubbleClasses} ${isAi ? 'rounded-bl-none' : 'rounded-br-none'}`}>
          <p className="text-body-lg whitespace-pre-wrap">{message}</p>
        </div>
        {timestamp && (
          <span className="text-caption text-ink-muted mt-2 px-2">
            {timestamp}
          </span>
        )}
      </div>
    </motion.div>
  );
};

export default ChatBubble;
