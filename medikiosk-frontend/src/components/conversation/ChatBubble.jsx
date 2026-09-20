import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { User, Bot } from 'lucide-react';

/**
 * ChatBubble — DESIGN.md compliance:
 *  - AI and patient messages clearly distinct via alignment, background, and icon
 *  - text-body-lg (20px) for readable kiosk sizing (elderly/low-literacy users)
 *  - max-w-[75%] prevents bubbles from stretching full-width on large kiosk displays
 *  - Entrance: opacity + gentle 8px y-rise, 250ms ease-out (--motion-standard)
 *  - No bounce, no stacked animations — one motion per bubble entry
 *  - shadow-card token used consistently per DESIGN.md §4
 *  - border-radius: 12px for cards, consistent with DESIGN.md §4 rule
 */
const ChatBubble = ({ message, isAi, timestamp }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`flex w-full items-end gap-3 mb-4 ${isAi ? 'flex-row' : 'flex-row-reverse'}`}
    >
      {/* Avatar icon */}
      <div
        className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${
          isAi
            ? 'bg-white border border-border shadow-card'
            : 'bg-primary-dark'
        }`}
        aria-hidden="true"
      >
        {isAi
          ? <Bot className="w-5 h-5 text-primary" />
          : <User className="w-5 h-5 text-white" />
        }
      </div>

      {/* Bubble + timestamp */}
      <div className={`flex flex-col max-w-[75%] ${isAi ? 'items-start' : 'items-end'}`}>
        <div
          className={`rounded-2xl px-5 py-4 shadow-card ${
            isAi
              ? 'bg-surface border border-border text-ink rounded-bl-sm'
              : 'bg-primary text-white rounded-br-sm'
          }`}
        >
          {/* whitespace-pre-wrap preserves line breaks in multi-line AI responses */}
          <p className="text-body-lg leading-relaxed whitespace-pre-wrap">{message}</p>
        </div>
        {timestamp && (
          <span className={`text-caption text-ink-muted mt-1.5 px-1 ${isAi ? 'text-left' : 'text-right'}`}>
            {timestamp}
          </span>
        )}
      </div>
    </motion.div>
  );
};

export default ChatBubble;
