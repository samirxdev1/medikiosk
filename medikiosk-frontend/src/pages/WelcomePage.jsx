import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { HeartHandshake } from 'lucide-react';
import KioskLayout from '../components/layout/KioskLayout';
import LanguageSelector from '../components/common/LanguageSelector';
import Button from '../components/common/Button';
import VoiceInputButton from '../components/common/VoiceInputButton';

const WelcomePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [voiceStatus, setVoiceStatus] = useState('idle');

  const handleStart = () => {
    navigate('/auth');
  };

  const handleVoiceClick = () => {
    // Toggle demo state for now
    setVoiceStatus((prev) => (prev === 'idle' ? 'listening' : 'idle'));
  };

  return (
    <KioskLayout>
      {/* Pinned top-right language selector */}
      <div className="absolute top-8 right-8 sm:top-12 sm:right-12">
        <LanguageSelector />
      </div>

      <motion.div
        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="flex flex-col items-center text-center space-y-8"
      >
        {/* Placeholder for custom illustration later */}
        <div 
          className="w-32 h-32 rounded-full bg-surface border border-border flex items-center justify-center mb-4 shadow-card"
          aria-label="Welcome Illustration Placeholder"
        >
          <HeartHandshake className="w-16 h-16 text-primary" />
        </div>

        <div className="space-y-4 w-full">
          <h1 className="text-display text-ink">{t('welcome.headline', 'Welcome')}</h1>
          <p className="text-body-lg text-ink-muted mx-auto max-w-prose">
            {t('welcome.subtext', 'We will ask a few simple questions about your health before you meet the doctor.')}
          </p>
        </div>

        <div className="flex flex-col w-full space-y-6 mt-8">
          <Button variant="primary" size="kiosk" onClick={handleStart}>
            {t('welcome.startButton', 'Start My Check-In')}
          </Button>

          <div className="flex justify-center">
            <VoiceInputButton 
              status={voiceStatus} 
              onClick={handleVoiceClick} 
            />
          </div>
        </div>

        <p className="text-caption text-ink-muted mt-12">
          {t('welcome.helpText', 'Need help? Ask any hospital staff member nearby.')}
        </p>
      </motion.div>
    </KioskLayout>
  );
};

export default WelcomePage;
