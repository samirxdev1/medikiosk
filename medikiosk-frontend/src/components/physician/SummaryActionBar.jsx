import React, { useState } from 'react';
import { CheckCircle2, Send, Loader2, AlertCircle, Info } from 'lucide-react';
import { confirmSummary } from '../../services/physicianService';

const SummaryActionBar = ({ summary, onConfirmed }) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState(null);
  const [justConfirmed, setJustConfirmed] = useState(false);

  if (!summary) return null;

  const summaryId = summary.summaryId || summary._id;
  const currentStatus = justConfirmed ? 'confirmed' : (summary.status || 'draft');
  const isConfirmed = currentStatus === 'confirmed';

  const handleConfirm = async () => {
    if (isConfirming) return;
    setIsConfirming(true);
    setConfirmError(null);
    try {
      await confirmSummary(summaryId);
      setJustConfirmed(true);
      if (onConfirmed) onConfirmed();
    } catch (err) {
      setConfirmError(err.message || 'Confirm failed. Please retry.');
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="sticky bottom-0 z-10 bg-surface border-t border-border shadow-[0_-1px_3px_rgba(28,38,36,0.08)] px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        {/* Left: Status */}
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
            isConfirmed
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}>
            {isConfirmed ? (
              <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /><span>Confirmed — Pushed to HIS (simulated)</span></>
            ) : (
              <><Info className="w-3.5 h-3.5 text-amber-600" /><span>Draft — Pending physician review</span></>
            )}
          </div>

          {isConfirmed && (
            <p className="text-[11px] text-ink-muted hidden sm:block">
              Further edits are allowed but will not automatically re-trigger HIS sync.
            </p>
          )}
        </div>

        {/* Right: Action */}
        <div className="flex items-center gap-3">
          {confirmError && (
            <div className="flex items-center gap-1.5 text-xs text-alert">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{confirmError}</span>
              <button
                onClick={handleConfirm}
                className="underline font-semibold cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {!isConfirmed ? (
            <button
              onClick={handleConfirm}
              disabled={isConfirming}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-dark rounded-lg transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
            >
              {isConfirming ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Confirming...</span></>
              ) : (
                <><Send className="w-3.5 h-3.5" /><span>Confirm &amp; Send to Consultation</span></>
              )}
            </button>
          ) : (
            <button
              onClick={handleConfirm}
              disabled={isConfirming}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-ink-muted bg-base border border-border rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
              title="Re-confirm (idempotent)"
            >
              {isConfirming ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /><span>Confirming...</span></>
              ) : (
                <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /><span>Already Confirmed</span></>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SummaryActionBar;
