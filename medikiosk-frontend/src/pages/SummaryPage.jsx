import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';

import { useSession } from '../hooks/useSession';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useLanguage } from '../context/LanguageContext';
import { generateSummary, getSummary } from '../services/summaryService';
import { getFhirRecord } from '../services/patientService';

import SummaryView from '../components/summary/SummaryView';
import ThinkingOrb from '../components/common/ThinkingOrb';

const DISPLAY_DURATION_MS = 10000;
const CLOSING_DURATION_MS = 4000;

const SummaryPage = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { visitId, patient, completeJourney } = useSession();
  const { playAudio, isPlayingAudio } = useTextToSpeech();
  const { selectedLanguage } = useLanguage();

  const [status, setStatus] = useState('generating'); // 'generating', 'success', 'error', 'closing'
  const [summary, setSummary] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  
  const minimumTimePassedRef = useRef(false);
  const audioStartedRef = useRef(false);
  const generationAttemptedRef = useRef(false);
  const silentRetryAttemptedRef = useRef(false);
  const timeoutRef = useRef(null);
  
  const hospitalName = import.meta.env.VITE_HOSPITAL_NAME || 'our hospital';

  useEffect(() => {
    if (!visitId || !patient) {
      navigate('/auth', { replace: true });
      return;
    }

    if (!generationAttemptedRef.current) {
      generationAttemptedRef.current = true;
      handleGenerate();
    }
    
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [visitId, patient]);

  const handleGenerate = async () => {
    setStatus('generating');
    setErrorMsg('');
    
    try {
      // 1. Generate or fetch summary
      const existingSummaryId = sessionStorage.getItem('summaryId');
      let result;
      if (existingSummaryId) {
         try {
           result = await getSummary(existingSummaryId);
           if (!result?.data?.summary) throw new Error('Not found');
           // map to match generate output
           result = { data: { summaryId: result.data.summary._id, structuredSummary: result.data.summary.structuredSummary } };
         } catch(e) {
           result = await generateSummary(visitId);
         }
      } else {
         result = await generateSummary(visitId);
      }
      
      const generatedSummary = result?.data?.structuredSummary ? result.data : (result?.structuredSummary ? result : result?.data);
      if (!generatedSummary || !generatedSummary.structuredSummary) {
        throw new Error('Summary data incomplete');
      }
      setSummary(generatedSummary);
      if (generatedSummary.summaryId) {
        sessionStorage.setItem('summaryId', generatedSummary.summaryId);
      }
      
      // 2. Silently warm up FHIR record (do not block)
      if (patient?.id) {
        getFhirRecord(patient.id).catch(() => {}); // ignore errors silently
      }
      
      setStatus('success');
      
      // 3. Prepare audio text
      const name = patient?.name || t('Patient', 'Patient');
      const cc = generatedSummary.structuredSummary?.chiefComplaint || '';
      
      // We read a translated version
      const audioText = t('summary.readAloudText', {
        defaultValue: 'Thank you {{name}}. We have recorded that you came in today because of {{cc}}. Your doctor will have your complete information when you go in for your consultation.',
        name,
        cc
      });
      
      // Small delay before starting audio to let UI render
      setTimeout(() => {
        playAudio(audioText, selectedLanguage);
        audioStartedRef.current = true;
      }, 500);

      // Start minimum display timer
      timeoutRef.current = setTimeout(() => {
        minimumTimePassedRef.current = true;
        checkAndTriggerClose();
      }, DISPLAY_DURATION_MS);

    } catch (err) {
      console.error('Summary generation failed', err);

      // Detect quota/rate-limit errors explicitly — do NOT retry these, they will keep failing
      // and waste the remaining quota. The backend returns 429 with error code SUMMARY_QUOTA_EXCEEDED.
      const isQuotaError =
        err.status === 429 ||
        err.code === 'SUMMARY_QUOTA_EXCEEDED' ||
        err.code === 'DIALOGUE_QUOTA_EXCEEDED' ||
        err.code === 'EXTRACTION_QUOTA_EXCEEDED' ||
        (typeof err.message === 'string' && err.message.toLowerCase().includes('quota'));

      const isConversationNotCompleted =
        err.status === 400 && err.code === 'CONVERSATION_NOT_COMPLETED';

      // Silent 1-time retry ONLY for transient network/timeout errors — never for quota or validation errors.
      if (
        !silentRetryAttemptedRef.current &&
        !isQuotaError &&
        !isConversationNotCompleted
      ) {
        silentRetryAttemptedRef.current = true;
        console.log('[SummaryPage] Retrying summary generation silently (transient error)...');
        return handleGenerate();
      }

      let errorText;
      if (isQuotaError) {
        // Specific, actionable message for quota exhaustion — tell the user to wait
        errorText = t(
          'summary.quotaError',
          'The AI summary service is temporarily busy. Please wait about a minute and tap "Try Again" — all your information is safely saved.'
        );
      } else if (isConversationNotCompleted) {
        errorText = t('summary.notCompletedError', "It looks like your conversation isn't finished yet.");
      } else {
        errorText = t('summary.errorSubtext', "We had a bit of trouble generating your final summary. Don't worry, all the information you shared is safely saved. Please try again.");
      }

      // Reset the silent-retry flag so the manual "Try Again" button can attempt a fresh retry
      // (but still skip auto-silent-retry to avoid storm on repeated manual taps during quota window)
      setErrorMsg(errorText);
      setStatus('error');
    }
  };

  const checkAndTriggerClose = () => {
    // Only close if minimum time passed AND we aren't currently speaking (or haven't started speaking)
    if (minimumTimePassedRef.current && (!isPlayingAudio || !audioStartedRef.current)) {
      triggerClosingPhase();
    }
  };

  // Watch for audio completion to trigger close if minimum time already passed
  useEffect(() => {
    if (status === 'success' && audioStartedRef.current && !isPlayingAudio) {
      checkAndTriggerClose();
    }
  }, [isPlayingAudio, status]);

  const triggerClosingPhase = () => {
    setStatus('closing');
    
    // Clear audio if it's somehow still playing when manually triggered
    if (isPlayingAudio) {
      playAudio(''); // sending empty string or just toggling off cancels it
    }
    
    // Auto-navigate to welcome page after a final calm message, using skipApi
    completeJourney(null, CLOSING_DURATION_MS, { skipApi: true });
  };

  const handleManualDone = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    triggerClosingPhase();
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-base relative overflow-hidden">
      <AnimatePresence mode="wait">
        {status !== 'closing' ? (
          <motion.div
            key="summary-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full"
          >
            <SummaryView 
              status={status}
              summary={summary}
              patientName={patient?.name}
              error={errorMsg}
              onRetry={handleGenerate}
            />
            
            {status === 'success' && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
                className="absolute bottom-8 left-0 right-0 flex justify-center gap-4"
              >
                <button
                  onClick={() => {
                    const name = patient?.name || t('Patient', 'Patient');
                    const cc = summary?.structuredSummary?.chiefComplaint || '';
                    const audioText = t('summary.readAloudText', {
                      defaultValue: 'Thank you {{name}}. We have recorded that you came in today because of {{cc}}. Your doctor will have your complete information when you go in for your consultation.',
                      name,
                      cc
                    });
                    playAudio(audioText, selectedLanguage);
                  }}
                  className="px-6 py-3 border border-border bg-surface text-ink-muted rounded-[8px] text-body font-medium flex items-center gap-2 hover:text-ink transition-colors active:scale-[0.98]"
                  style={{ minHeight: '56px' }}
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.898a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  </svg>
                  {t("summary.readAgain", "Read Again")}
                </button>
                <button
                  onClick={handleManualDone}
                  className="px-8 py-3 bg-primary text-white rounded-[8px] text-body font-medium hover:bg-primary-dark transition-colors active:scale-[0.98]"
                  style={{ minHeight: '56px' }}
                >
                  {t("summary.done", "Done")}
                </button>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="closing-view"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="flex flex-col items-center justify-center text-center px-6 max-w-2xl"
          >
            <div className="mb-8">
              <ThinkingOrb state="breathing" />
            </div>
            <h1 className="text-display text-ink font-semibold mb-4">
              {t("summary.closingTitle", { defaultValue: "Thank you for visiting {{hospital}}", hospital: hospitalName })}
            </h1>
            <p className="text-h2 text-ink-muted">
              {t("summary.closingSubtext", "Please proceed to the waiting area — you'll be called in shortly.")}
            </p>
            
            <button
              onClick={() => completeJourney(null, 0, { skipApi: true })}
              className="mt-12 px-8 py-4 border border-border bg-surface text-ink rounded-[8px] text-body font-medium transition-colors active:scale-[0.98]"
              style={{ minHeight: '56px' }}
            >
              {t("summary.finishNow", "Finish now")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SummaryPage;
