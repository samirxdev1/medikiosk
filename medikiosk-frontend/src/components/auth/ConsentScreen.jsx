import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, CheckCircle, XCircle, AlertCircle, RefreshCw } from 'lucide-react';
import Button from '../common/Button';
import { grantConsent } from '../../services/authService';
import { usePatient } from '../../context/PatientContext';
import { useTextToSpeech } from '../../hooks/useTextToSpeech';

const ConsentScreen = ({ onSuccess }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { patient, clearPatient } = usePatient();
  const { playAudio, isPlayingAudio, audioError, fallbackLang } = useTextToSpeech();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [declined, setDeclined] = useState(false);

  const consentText = t(
    'auth.consentExplanation',
    'We need your permission to create a digital health record for this visit. Your medical history and documents will be digitized and shared securely with your doctor to provide better care. This information will be linked to your ABHA account. You can revoke this permission at any time.'
  );

  const handleAgree = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      await grantConsent(patient.id, true);
      onSuccess();
    } catch (err) {
      setErrorMsg(t('auth.consentError', 'Unable to save your consent. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = () => {
    setDeclined(true);
  };

  const handleReturnHome = () => {
    clearPatient();
    navigate('/');
  };

  if (declined) {
    return (
      <motion.div
        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[640px] flex flex-col items-center mx-auto text-center"
      >
        <div className="w-16 h-16 rounded-full bg-surface border-2 border-border flex items-center justify-center mb-6">
          <XCircle className="w-8 h-8 text-ink-muted" />
        </div>
        <h2 className="text-h2 font-semibold text-ink mb-4">
          {t('auth.consentDeclinedTitle', 'Registration Cancelled')}
        </h2>
        <p className="text-body-lg text-ink-muted mb-8">
          {t('auth.consentDeclinedMsg', 'We respect your choice. Digital registration requires your consent to process your medical information. Please proceed to the physical registration desk for assistance.')}
        </p>
        <Button variant="primary" onClick={handleReturnHome} size="kiosk">
          {t('auth.returnHome', 'Return to Home')}
        </Button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: prefersReducedMotion ? 0 : 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: prefersReducedMotion ? 0 : -20 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="w-full max-w-[640px] flex flex-col items-center mx-auto"
    >
      <h2 className="text-h2 font-semibold text-ink mb-6 text-center">
        {t('auth.consentTitle', 'Your Privacy & Consent')}
      </h2>

      <div className="w-full bg-surface border-2 border-border rounded-xl p-6 shadow-card mb-8">
        <p className="text-body-lg text-ink leading-relaxed mb-6">
          {consentText}
        </p>
        
        <div className="flex justify-center">
          <motion.button
            onClick={() => playAudio(consentText)}
            whileTap={prefersReducedMotion ? {} : { scale: 0.93 }}
            animate={
              isPlayingAudio && !prefersReducedMotion
                ? { scale: [1, 1.05, 1], opacity: [1, 0.85, 1] }
                : {}
            }
            transition={isPlayingAudio ? { repeat: Infinity, duration: 1.6, ease: 'easeInOut' } : {}}
            className={`min-h-[52px] px-6 rounded-xl flex items-center gap-2 font-sans text-body transition-all focus:outline-none focus:ring-[3px] focus:ring-primary ${
              audioError
                ? 'bg-alert-bg text-alert border-2 border-alert'
                : isPlayingAudio
                ? 'bg-accent/20 text-ink border-2 border-accent'
                : 'bg-surface text-primary border-2 border-primary/30 hover:bg-primary/5'
            }`}
          >
            {audioError ? (
              <>
                <VolumeX className="w-6 h-6 text-alert" />
                <span className="font-medium">{t('welcome.audioUnavailable', 'Audio unavailable')}</span>
              </>
            ) : (
              <>
                <Volume2 className="w-6 h-6 text-primary" />
                <span className="font-medium flex items-center gap-2">
                  <span>
                    {isPlayingAudio ? t('welcome.audioPlaying', 'Playing...') : t('auth.readAloud', 'Listen to explanation')}
                  </span>
                  {isPlayingAudio && fallbackLang && (
                    <span className="text-[11px] bg-ink/10 text-ink-muted px-1.5 py-0.5 rounded font-normal uppercase tracking-wider">
                      {fallbackLang} voice
                    </span>
                  )}
                </span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center mb-6 text-alert gap-2"
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-body font-medium">{errorMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full flex flex-col gap-4">
        <Button
          variant="primary"
          size="kiosk"
          icon={loading ? RefreshCw : CheckCircle}
          onClick={handleAgree}
          disabled={loading}
          className={loading ? 'animate-pulse' : ''}
        >
          {loading ? t('auth.processing', 'Processing...') : t('auth.agreeButton', 'I Agree / Grant Consent')}
        </Button>
        <Button
          variant="secondary"
          size="compact"
          icon={XCircle}
          onClick={handleDecline}
          disabled={loading}
        >
          {t('auth.declineButton', "I Don't Agree")}
        </Button>
      </div>
    </motion.div>
  );
};

export default ConsentScreen;
