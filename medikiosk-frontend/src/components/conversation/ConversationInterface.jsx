import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import ChatBubble from './ChatBubble';
import TouchOptionsPanel from './TouchOptionsPanel';
import RedFlagAlert from './RedFlagAlert';
import ThinkingOrb from '../common/ThinkingOrb';
import VoiceInputButton from '../common/VoiceInputButton';
import { Volume2, Send, CheckCircle2 } from 'lucide-react';
import { useTextToSpeech } from '../../hooks/useTextToSpeech';
import { useLanguage } from '../../context/LanguageContext';
import { useTranslation } from 'react-i18next';

/**
 * ConversationInterface — Three-zone constrained layout:
 *   Zone A (top, fixed): orb + current question (the active AI prompt)
 *   Zone B (middle, flex-1 overflow-y-auto): scrollable chat history
 *   Zone C (bottom, fixed): answer input area — always pinned, never pushed off-screen
 *
 * RedFlagAlert renders as a fixed overlay (position: fixed), contributing zero height
 * to the document flow and never causing overflow.
 *
 * DESIGN.md compliance:
 *  - All color tokens from DESIGN.md/tailwind.config.js
 *  - Typography tokens: text-h2, text-body-lg, text-body, text-caption
 *  - Spacing grid: gap-4/gap-6 (16/24px), px-6 (24px), py-4 (16px)
 *  - Touch targets: min-h-[56px] on all interactive elements
 *  - Animations: --motion-standard (250ms easeOut), --motion-fast (150ms easeOut)
 *  - No bouncy easing, no stacked entrance animations per DESIGN.md §6
 *  - prefers-reduced-motion respected throughout
 */
const ConversationInterface = ({
  messages = [],
  currentQuestion = null,
  orbState = 'breathing',
  isRedFlag = false,
  redFlagSymptom = null,
  onAcknowledgeRedFlag,
  isAyushMode = false,
  isReadyToComplete = false,
  voiceStatus = 'idle',
  onStartVoice,
  onStopVoice,
  onSubmitText,
  onSelectOption,
  onFinish,
  isLoading = false
}) => {
  const [textInput, setTextInput] = useState('');
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const { playAudio, isPlayingAudio } = useTextToSpeech();
  const { selectedLanguage } = useLanguage();
  const { t } = useTranslation();

  // Track the last spoken question to prevent duplicate auto-read calls
  const lastSpokenTextRef = useRef('');

  // Zone B: smooth auto-scroll WITHIN the scroll container only
  useEffect(() => {
    if (messagesEndRef.current && scrollContainerRef.current) {
      const el = scrollContainerRef.current;
      const behavior = prefersReducedMotion ? 'instant' : 'smooth';
      // Small delay so the new bubble's fade-in starts before scroll begins
      const timer = setTimeout(() => {
        el.scrollTo({ top: el.scrollHeight, behavior });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [messages, prefersReducedMotion]);

  const handleSubmitText = (e) => {
    e.preventDefault();
    if (textInput.trim() && !isLoading) {
      onSubmitText(textInput.trim());
      setTextInput('');
    }
  };

  const handleReadAloud = () => {
    if (currentQuestion?.text) {
      lastSpokenTextRef.current = currentQuestion.text;
      playAudio(currentQuestion.text, selectedLanguage);
    }
  };

  // Auto-read each new AI question via Sarvam AI TTS
  useEffect(() => {
    if (currentQuestion?.text && currentQuestion.text !== lastSpokenTextRef.current) {
      handleReadAloud();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion?.text]);

  const isActivelyLoading = isLoading || orbState === 'working' || orbState === 'solving';

  return (
    <>
      {/* ─── RedFlagAlert: fixed overlay, zero document-flow height ─── */}
      <AnimatePresence>
        {isRedFlag && (
          <RedFlagAlert
            symptom={redFlagSymptom}
            onAcknowledge={onAcknowledgeRedFlag}
          />
        )}
      </AnimatePresence>

      {/*
        ─── Root: full-viewport-height, no overflow on the page itself ───
        Matches the same h-screen approach as other patient kiosk screens.
        The HospitalHeader is position:absolute (64px) — we offset zone A's
        top padding rather than using calc() to avoid the kiosk-display
        inconsistency found in the original h-[calc(100vh-80px)] approach.
      */}
      <div className="flex flex-col h-screen bg-base overflow-hidden">

        {/* ─── ZONE A: Fixed-height top zone — Orb + Current Question ─── */}
        <div className="shrink-0 bg-surface border-b border-border shadow-sm px-6 py-5 pt-[72px] flex flex-col items-center">
          <div className="w-full max-w-3xl mx-auto flex flex-col items-center gap-4">
            
            {/* Orb row — the sole animated focal point, no wrapper animation per DESIGN.md */}
            <div className="flex items-center gap-4">
              <ThinkingOrb state={orbState} />
              {isAyushMode && messages.length > 4 && (
                <span className="px-3 py-1 bg-success/10 text-success rounded-lg text-caption font-medium border border-success/20">
                  {t('conversation.ayurvedicAssessment', 'Ayurvedic Assessment')}
                </span>
              )}
            </div>

            {/* Current question text — visible always; loading shows spinner */}
            <AnimatePresence mode="wait">
              {isActivelyLoading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="flex items-center gap-3 py-1"
                >
                  {/* Calm 3-dot pulse loader — no bounce, easeInOut per DESIGN.md */}
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="w-2 h-2 rounded-full bg-primary"
                      animate={prefersReducedMotion ? {} : {
                        opacity: [0.3, 1, 0.3],
                        scale: [0.8, 1.1, 0.8],
                      }}
                      transition={{
                        duration: 1.4,
                        ease: 'easeInOut',
                        repeat: Infinity,
                        delay: i * 0.2,
                      }}
                    />
                  ))}
                </motion.div>
              ) : currentQuestion?.text ? (
                <motion.div
                  key={currentQuestion.text}
                  initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="flex items-start gap-3 max-w-2xl w-full"
                >
                  <h2 className="text-h2 text-ink text-center flex-1 leading-snug">
                    {currentQuestion.text}
                  </h2>
                  <button
                    onClick={handleReadAloud}
                    aria-label="Read question aloud"
                    className={`shrink-0 p-3 rounded-full transition-colors focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2 ${
                      isPlayingAudio
                        ? 'bg-accent/20 text-ink'
                        : 'bg-primary/10 text-primary hover:bg-primary/20'
                    }`}
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        {/* ─── ZONE B: flex-1 — internally scrollable chat history ONLY ─── */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-4 py-6 sm:px-8"
        >
          <div className="max-w-3xl mx-auto flex flex-col gap-1">
            {messages.length === 0 && !isActivelyLoading && (
              <div className="flex items-center justify-center py-12">
                <p className="text-body text-ink-muted text-center max-w-sm">
                  {t('conversation.emptyHistory', 'Your conversation will appear here as you answer questions.')}
                </p>
              </div>
            )}
            {messages.map((msg, idx) => (
              <ChatBubble
                key={idx}
                message={msg.text}
                isAi={msg.isAi}
                timestamp={msg.timestamp}
              />
            ))}
            <div ref={messagesEndRef} aria-hidden="true" />
          </div>
        </div>

        {/* ─── ZONE C: fixed-height bottom — answer input, always visible ─── */}
        <div className="shrink-0 bg-surface border-t border-border shadow-[0_-2px_8px_rgba(28,38,36,0.06)]">
          <div className="max-w-3xl mx-auto px-4 sm:px-8 py-4 sm:py-5 flex flex-col gap-4">

            {/* Answer input area — text+voice or touch options */}
            {currentQuestion?.type === 'multiple_choice' ? (
              <div className="flex flex-col gap-4">
                <TouchOptionsPanel
                  options={currentQuestion.touchOptions}
                  onSelect={onSelectOption}
                />
                <div className="flex items-center justify-center pt-1">
                  <span className="text-body text-ink-muted mr-4">{t('conversation.orDivider', 'Or')}</span>
                  <VoiceInputButton
                    status={voiceStatus}
                    onClick={voiceStatus === 'listening' ? onStopVoice : onStartVoice}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <form onSubmit={handleSubmitText} className="flex gap-3">
                  <div className="flex-1 flex flex-col gap-2">
                    <label htmlFor="text-answer" className="text-body text-ink font-medium">
                      {t('conversation.typeAnswerLabel', 'Type your answer:')}
                    </label>
                    <div className="flex gap-3">
                      <input
                        id="text-answer"
                        type="text"
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        disabled={isActivelyLoading}
                        placeholder={t('conversation.typePlaceholder', 'Type here…')}
                        autoComplete="off"
                        className="flex-1 min-h-[56px] px-4 rounded-lg border border-border bg-white text-body-lg text-ink focus:border-primary focus:ring-[3px] focus:ring-primary focus:ring-offset-2 focus:outline-none disabled:bg-base disabled:text-ink-muted transition-colors shadow-card"
                      />
                      <button
                        type="submit"
                        disabled={!textInput.trim() || isActivelyLoading}
                        aria-label="Send answer"
                        className="min-h-[56px] px-5 bg-primary text-white rounded-lg flex items-center justify-center hover:bg-primary-dark disabled:bg-border disabled:text-ink-muted transition-colors focus:outline-none focus:ring-[3px] focus:ring-primary focus:ring-offset-2"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </form>

                <div className="flex items-center justify-center">
                  <VoiceInputButton
                    status={voiceStatus}
                    onClick={voiceStatus === 'listening' ? onStopVoice : onStartVoice}
                  />
                </div>
              </div>
            )}

            {/* Finish affordances — compact, below input */}
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <button
                onClick={onFinish}
                className="text-primary hover:text-primary-dark text-body font-medium px-3 py-2 rounded-lg transition-colors focus:outline-none focus:ring-[3px] focus:ring-primary min-h-[44px]"
              >
                {t('conversation.finishEarly', 'Finish early')}
              </button>

              <AnimatePresence>
                {isReadyToComplete && (
                  <motion.button
                    initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.96 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    onClick={onFinish}
                    className="min-h-[56px] px-6 bg-success text-white rounded-lg flex items-center gap-2 text-body font-medium hover:bg-success/90 transition-colors focus:outline-none focus:ring-[3px] focus:ring-success focus:ring-offset-2"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    {t('conversation.finishInterview', 'Finish Interview')}
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

          </div>
        </div>

      </div>
    </>
  );
};

export default ConversationInterface;
