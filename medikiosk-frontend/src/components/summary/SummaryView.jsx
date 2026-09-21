import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import ThinkingOrb from '../common/ThinkingOrb';

const SummaryView = ({ status, summary, patientName, error, onRetry }) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-2xl mx-auto min-h-[50vh] px-4 text-center">
      <AnimatePresence mode="wait">
        {status === 'generating' && (
          <motion.div
            key="generating"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="flex flex-col items-center gap-8"
          >
            <ThinkingOrb state="composing" />
            <h2 className="text-h2 text-ink">
              {t("summary.composingTitle", "Putting together everything you've shared...")}
            </h2>
            <p className="text-body text-ink-muted">
              {t("summary.composingSubtext", "This will only take a moment.")}
            </p>
          </motion.div>
        )}

        {status === 'success' && summary?.structuredSummary && (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="flex flex-col items-center gap-8"
          >
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center text-success mb-2">
              <svg 
                className="w-8 h-8" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor" 
                strokeWidth={3}
              >
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            
            <h1 className="text-h1 text-ink font-semibold">
              {t('summary.thankYouTitle', { defaultValue: 'Thank you, {{name}}', name: patientName || t('Patient', 'Patient') })}
            </h1>
            
            <div className="bg-surface border border-border rounded-[12px] shadow-sm p-6 max-w-xl w-full text-left">
              <p className="text-body-lg text-ink leading-relaxed">
                {t("summary.recordedReason", "We've recorded that you came in today because of:")}
              </p>
              <p className="text-h2 text-primary font-medium mt-3 mb-4">
                "{summary.structuredSummary.chiefComplaint}"
              </p>
              <p className="text-body text-ink-muted leading-relaxed">
                {t("summary.consultationNote", "Your doctor will have your complete information when you go in for your consultation. Your information is safely saved.")}
              </p>
            </div>
          </motion.div>
        )}

        {status === 'error' && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="flex flex-col items-center gap-6"
          >
            <div className="w-16 h-16 rounded-full bg-alert-bg flex items-center justify-center text-alert mb-2">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            
            <h2 className="text-h2 text-ink">
              {t("summary.errorTitle", "We had a bit of trouble generating your final summary.")}
            </h2>
            <p className="text-body text-ink-muted max-w-md">
              {error || t("summary.errorSubtext", "Don't worry, all the information you shared is safely saved. Please try again.")}
            </p>
            
            <button
              onClick={onRetry}
              className="mt-4 px-8 py-4 bg-primary text-white rounded-[8px] text-body font-medium flex items-center justify-center gap-2 hover:bg-primary-dark transition-colors active:scale-[0.98]"
              style={{ minHeight: '56px' }}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {t("summary.tryAgain", "Try Again")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SummaryView;
