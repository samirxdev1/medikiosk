import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

let hasLoggedVoicesDiagnostic = false;

export const useTextToSpeech = () => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [fallbackLang, setFallbackLang] = useState(null);
  const { i18n } = useTranslation();
  const utteranceRef = useRef(null);

  // Diagnostic: Log available voices once on app load
  useEffect(() => {
    if (!('speechSynthesis' in window) || hasLoggedVoicesDiagnostic) return;

    const printVoicesDiagnostic = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        hasLoggedVoicesDiagnostic = true;
        console.group('🔊 MediKiosk Web Speech API Voices Diagnostic');
        console.table(
          voices.map((v) => ({
            name: v.name,
            lang: v.lang,
            localService: v.localService,
          }))
        );
        console.groupEnd();
      }
    };

    printVoicesDiagnostic();

    if (!hasLoggedVoicesDiagnostic) {
      window.speechSynthesis.onvoiceschanged = printVoicesDiagnostic;
    }

    return () => {
      if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  /**
   * Voice selection with fallback chain: exact requested lang -> hi -> en -> default
   */
  const findBestVoice = (targetLang, voices) => {
    if (!voices || voices.length === 0) return { voice: null, fallback: null };

    const langLower = targetLang.toLowerCase();

    // 1. Check exact requested language match
    const exactVoice = voices.find(
      (v) => v.lang.toLowerCase().startsWith(langLower) || v.lang.toLowerCase().includes(langLower)
    );
    if (exactVoice) {
      return { voice: exactVoice, fallback: null };
    }

    // 2. Fallback to Hindi ('hi') if target wasn't Hindi
    if (!langLower.startsWith('hi')) {
      const hiVoice = voices.find(
        (v) => v.lang.toLowerCase().startsWith('hi') || v.lang.toLowerCase().includes('hi')
      );
      if (hiVoice) {
        return { voice: hiVoice, fallback: 'hi' };
      }
    }

    // 3. Fallback to English ('en')
    if (!langLower.startsWith('en')) {
      const enVoice = voices.find(
        (v) => v.lang.toLowerCase().startsWith('en') || v.lang.toLowerCase().includes('en')
      );
      if (enVoice) {
        return { voice: enVoice, fallback: 'en' };
      }
    }

    // 4. Return default system voice
    return { voice: voices[0] || null, fallback: 'en' };
  };

  const playAudio = (text, langCode = null) => {
    if (!('speechSynthesis' in window)) {
      console.warn('Web Speech API is not supported in this browser.');
      setAudioError(true);
      setTimeout(() => setAudioError(false), 3000);
      return;
    }

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
      setFallbackLang(null);
      return;
    }

    window.speechSynthesis.cancel(); // Stop ongoing speech
    setAudioError(false);
    setIsPlayingAudio(true);

    const targetLang = langCode || i18n.language || 'en';
    const voices = window.speechSynthesis.getVoices();
    const { voice, fallback } = findBestVoice(targetLang, voices);

    setFallbackLang(fallback);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice ? voice.lang : targetLang;
    if (voice) utterance.voice = voice;
    utteranceRef.current = utterance;

    utterance.onend = () => {
      setIsPlayingAudio(false);
      setFallbackLang(null);
      utteranceRef.current = null;
    };

    utterance.onerror = (event) => {
      console.error('Web Speech API synthesis error:', event);
      setAudioError(true);
      setIsPlayingAudio(false);
      setFallbackLang(null);
      utteranceRef.current = null;
      setTimeout(() => setAudioError(false), 3000);
    };

    window.speechSynthesis.speak(utterance);
  };

  return { playAudio, isPlayingAudio, audioError, fallbackLang };
};

