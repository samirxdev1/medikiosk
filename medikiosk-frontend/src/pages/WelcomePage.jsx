import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, Eye, RefreshCw, HeartHandshake, ArrowRight } from 'lucide-react';

import KioskLayout from '../components/layout/KioskLayout';
import LanguageSelector from '../components/common/LanguageSelector';
import Button from '../components/common/Button';
import ErrorBoundary from '../components/common/ErrorBoundary';

import { useLanguage } from '../context/LanguageContext';
import { getLanguages, synthesizeVoice } from '../services/languageService';

const WelcomePageContent = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { selectedLanguage, changeLanguage, setLanguagesList } = useLanguage();

  // Component states
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Selection state — Start button is enabled after language selection
  const [selectedCode, setSelectedCode] = useState(null);

  // Accessibility: High Contrast Mode state
  const [isHighContrast, setIsHighContrast] = useState(false);

  // Audio synthesis state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const audioRef = useRef(null);

  // Fetch languages on mount
  const loadLanguages = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const list = await getLanguages();
      setLanguages(list);
      setLanguagesList(list);
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch languages:', err);
      setFetchError(err.message || 'Unable to load languages.');
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLanguages();
  }, []);

  // Cleanup audio playback on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Handle language button tap
  const handleSelectLanguage = (code) => {
    setSelectedCode(code);
    changeLanguage(code);
  };

  // Toggle High Contrast Mode on root wrapper
  const toggleHighContrast = () => {
    setIsHighContrast((prev) => !prev);
  };

  // Handle Voice Audio Readout (POST /api/voice/synthesize)
  const handleAudioReadout = async () => {
    if (isPlayingAudio) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsPlayingAudio(false);
      return;
    }

    setAudioError(false);
    setIsPlayingAudio(true);

    try {
      const welcomeText = `${t('welcome.headline')}. ${t('welcome.subtext')}`;
      const currentLangCode = selectedCode || i18n.language || 'en';

      const data = await synthesizeVoice(welcomeText, currentLangCode);

      if (data?.audioBase64) {
        const audioSrc = `data:audio/mp3;base64,${data.audioBase64}`;
        const audio = new Audio(audioSrc);
        audioRef.current = audio;

        audio.onended = () => {
          setIsPlayingAudio(false);
          audioRef.current = null;
        };

        audio.onerror = () => {
          console.error('Audio playback error');
          setAudioError(true);
          setIsPlayingAudio(false);
          audioRef.current = null;
          setTimeout(() => setAudioError(false), 3000);
        };

        await audio.play();
      } else {
        throw new Error('No audio returned');
      }
    } catch (err) {
      console.error('Audio synthesis error:', err);
      setAudioError(true);
      setIsPlayingAudio(false);
      audioRef.current = null;
      setTimeout(() => setAudioError(false), 3000);
    }
  };

  // Navigate to AuthPage
  const handleStart = () => {
    if (!selectedCode) return;
    navigate('/auth');
  };

  return (
    <div className={`w-full min-h-screen ${isHighContrast ? 'high-contrast' : ''}`}>
      <KioskLayout>
        {/* Top Header Bar: Logo & High Contrast Toggle */}
        <div className="w-full flex items-center justify-between mb-8 sm:mb-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center shadow-card">
              <HeartHandshake className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-[28px] font-semibold text-primary tracking-tight leading-none">
                MediKiosk
              </h1>
              <span className="text-[14px] text-ink-muted font-normal">
                OPD Patient Kiosk
              </span>
            </div>
          </div>

          {/* High Contrast Mode Toggle */}
          <button
            onClick={toggleHighContrast}
            aria-pressed={isHighContrast}
            className={`min-h-[52px] px-5 rounded-lg font-sans text-body font-medium flex items-center gap-2 border-2 transition-all focus:outline-none focus:ring-[3px] focus:ring-primary ${
              isHighContrast
                ? 'bg-ink text-white border-ink'
                : 'bg-surface text-ink border-border hover:border-primary/40 shadow-card'
            }`}
          >
            <Eye className="w-5 h-5" />
            <span>
              {isHighContrast
                ? t('welcome.normalContrast', 'Standard Contrast')
                : t('welcome.highContrast', 'Large Text / High Contrast')}
            </span>
          </button>
        </div>

        {/* Page Content Animation Wrapper */}
        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="w-full flex flex-col items-center text-center my-auto"
        >
          {/* Main Welcome Message & Audio Synthesize Button */}
          <div className="space-y-4 max-w-[640px]">
            <h2 className="text-display font-semibold text-ink leading-tight">
              {t('welcome.headline', 'MediKiosk')}
            </h2>

            <div className="flex items-center justify-center gap-3 flex-wrap">
              <p className="text-body-lg text-ink-muted leading-relaxed">
                {t('welcome.subtext', 'Welcome. Please select your language to begin.')}
              </p>

              {/* Audio Synthesize Button for Visually Impaired / Audio Assistance */}
              <motion.button
                onClick={handleAudioReadout}
                aria-label={t('welcome.readAloud', 'Listen to welcome message')}
                whileTap={prefersReducedMotion ? {} : { scale: 0.93 }}
                animate={
                  isPlayingAudio && !prefersReducedMotion
                    ? { scale: [1, 1.12, 1], opacity: [1, 0.85, 1] }
                    : {}
                }
                transition={
                  isPlayingAudio
                    ? { repeat: Infinity, duration: 1.6, ease: 'easeInOut' }
                    : {}
                }
                className={`min-h-[52px] px-4 rounded-xl flex items-center gap-2 font-sans text-body transition-all focus:outline-none focus:ring-[3px] focus:ring-primary ${
                  audioError
                    ? 'bg-alert-bg text-alert border-2 border-alert'
                    : isPlayingAudio
                    ? 'bg-accent/20 text-ink border-2 border-accent'
                    : 'bg-surface text-primary border-2 border-primary/30 hover:bg-primary/5 shadow-card'
                }`}
              >
                {audioError ? (
                  <>
                    <VolumeX className="w-6 h-6 text-alert" />
                    <span className="text-caption font-medium">
                      {t('welcome.audioUnavailable', 'Audio unavailable')}
                    </span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-6 h-6 text-primary" />
                    <span className="text-caption font-medium">
                      {isPlayingAudio
                        ? t('welcome.audioPlaying', 'Playing...')
                        : t('welcome.readAloud', 'Listen')}
                    </span>
                  </>
                )}
              </motion.button>
            </div>
          </div>

          {/* Subtitle Prompt */}
          <div className="mt-8 mb-2">
            <span className="text-body font-medium text-ink-muted uppercase tracking-wider text-[15px]">
              {t('welcome.selectLanguagePrompt', 'Tap your language below')}
            </span>
          </div>

          {/* Language Selection Grid / Loading / Error State */}
          {loading ? (
            /* Calm pulsing skeleton loading state shaped like language buttons */
            <div className="grid grid-cols-2 gap-4 sm:gap-6 w-full max-w-[640px] my-6">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="min-h-[76px] rounded-xl bg-border/40 animate-pulse border-2 border-border"
                />
              ))}
            </div>
          ) : fetchError ? (
            /* Graceful error state with warm retry message in default language */
            <div className="w-full max-w-[560px] my-6 p-6 bg-surface border-2 border-border rounded-xl shadow-card flex flex-col items-center space-y-4">
              <p className="text-body text-ink text-center">
                {t('welcome.errorLoading', 'Unable to load languages. Please try again.')}
              </p>
              <Button
                variant="secondary"
                size="compact"
                icon={RefreshCw}
                onClick={loadLanguages}
                fullWidth={false}
              >
                {t('welcome.retryButton', 'Try Again')}
              </Button>
            </div>
          ) : languages.length === 0 ? (
            /* Edge case: empty languages array */
            <div className="w-full max-w-[560px] my-6 p-6 bg-surface border-2 border-border rounded-xl shadow-card text-center">
              <p className="text-body text-ink-muted">
                {t('welcome.emptyLanguages', 'No languages available. Please ask hospital staff for assistance.')}
              </p>
            </div>
          ) : (
            /* Language Selector Grid */
            <LanguageSelector
              languages={languages}
              selectedLanguage={selectedCode}
              onSelectLanguage={handleSelectLanguage}
            />
          )}

          {/* Large Primary Action Button: "Start" / "आगे बढ़ें" */}
          <div className="w-full max-w-[640px] mt-6">
            <motion.div
              animate={{
                opacity: selectedCode ? 1 : 0.6,
                scale: selectedCode ? 1 : 0.98,
              }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <Button
                variant="primary"
                size="kiosk"
                icon={ArrowRight}
                disabled={!selectedCode}
                disabledReason={
                  !selectedCode
                    ? t('welcome.startButtonDisabled', 'Please select a language above to continue')
                    : undefined
                }
                onClick={handleStart}
              >
                {t('welcome.startButton', 'Start')}
              </Button>
            </motion.div>
          </div>

          {/* Reassuring Footer Help Text */}
          <p className="text-caption text-ink-muted mt-12 max-w-prose">
            {t('welcome.helpText', 'Need help? Ask any hospital staff member nearby.')}
          </p>
        </motion.div>
      </KioskLayout>
    </div>
  );
};

const WelcomePage = () => {
  return (
    <ErrorBoundary>
      <WelcomePageContent />
    </ErrorBoundary>
  );
};

export default WelcomePage;
