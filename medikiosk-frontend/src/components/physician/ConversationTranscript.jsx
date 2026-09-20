import React, { useState } from 'react';
import { ChevronDown, ChevronUp, AlertTriangle, MessageSquare } from 'lucide-react';

const ROLE_LABELS = {
  assistant: 'AI System',
  user: 'Patient',
  system: 'System',
};

const ConversationTranscript = ({ conversation }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!conversation) return null;

  const messages = conversation.messages || [];
  const redFlags = conversation.redFlags || [];
  const hasRedFlags = redFlags.length > 0;

  return (
    <div className="bg-surface border border-border rounded-xl shadow-card mb-4 overflow-hidden">
      {/* Collapsed toggle header — always visible */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-base/60 transition-colors cursor-pointer text-left"
      >
        <div className="flex items-center gap-3">
          <MessageSquare className="w-4 h-4 text-ink-muted shrink-0" />
          <div>
            <span className="text-sm font-semibold text-ink">Conversation Transcript</span>
            <span className="ml-2 text-[11px] text-ink-muted">
              {messages.length} {messages.length === 1 ? 'turn' : 'turns'}
            </span>
          </div>

          {/* Red-flag count — visible even when collapsed, critical clinical info */}
          {hasRedFlags && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-alert-bg text-alert border border-alert/30 text-[11px] font-semibold">
              <AlertTriangle className="w-3.5 h-3.5" />
              {redFlags.length} red {redFlags.length === 1 ? 'flag' : 'flags'} noted during intake
            </span>
          )}
        </div>

        <div className="text-ink-muted shrink-0">
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Red flag details — visible when collapsed too (below toggle, above transcript) */}
      {hasRedFlags && (
        <div className="px-4 pb-2 border-b border-border/60">
          <div className="flex flex-wrap gap-2">
            {redFlags.map((flag, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-alert text-white text-[11px] font-medium"
              >
                <AlertTriangle className="w-3 h-3" />
                {typeof flag === 'string' ? flag : flag.symptom || flag.text || JSON.stringify(flag)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Expandable transcript body — plain scannable list, not chat-bubble UI */}
      {isExpanded && (
        <div className="divide-y divide-border/50 max-h-[480px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-ink-muted">
              No conversation messages recorded.
            </div>
          ) : (
            messages.map((msg, idx) => {
              const role = msg.role || 'unknown';
              const text = msg.content || msg.text || msg.message || '';
              return (
                <div key={idx} className="px-4 py-2.5">
                  <div className="flex items-baseline gap-2">
                    <span className={`text-[11px] font-bold uppercase tracking-wide shrink-0 ${
                      role === 'assistant' ? 'text-primary' : 'text-ink-muted'
                    }`}>
                      {ROLE_LABELS[role] || role}
                    </span>
                    <span className="text-xs text-ink leading-relaxed">{text}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default ConversationTranscript;
