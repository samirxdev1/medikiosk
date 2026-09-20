import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { synthesizeVoice } from '../services/languageService';

export const useTextToSpeech = () => {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [fallbackLang, setFallbackLang] = useState(null);
  const { i18n } = useTranslation();
  const audioRef = useRef(null);
  const utteranceRef = useRef(null);
  const playPromiseRef = useRef(null);

  const currentTextRef = useRef('');
  const inFlightTextRef = useRef('');

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  const stopAudio = () => {
    if (audioRef.current) {
      const prevAudio = audioRef.current;
      audioRef.current = null;

      // Remove event listeners so old audio doesn't trigger state changes or fallbacks
      prevAudio.onended = null;
      prevAudio.onerror = null;

      // Silently catch any in-flight play() promise rejection to avoid uncaught AbortError
      if (playPromiseRef.current) {
        playPromiseRef.current.catch(() => {});
        playPromiseRef.current = null;
      }

      try {
        prevAudio.pause();
        prevAudio.currentTime = 0;
        prevAudio.removeAttribute('src');
        prevAudio.load();
      } catch (e) {
        // Ignore errors during tear-down of discarded element
      }
    }

    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }

    setIsPlayingAudio(false);
    setFallbackLang(null);
    currentTextRef.current = '';
    inFlightTextRef.current = '';
  };

  const playBrowserFallback = (text, targetLang) => {
    if (!('speechSynthesis' in window)) {
      setAudioError(true);
      setTimeout(() => setAudioError(false), 3000);
      return;
    }

    const voices = window.speechSynthesis.getVoices();
    const langLower = targetLang.toLowerCase();
    
    // Find best voice
    let voice = voices.find(v => v.lang.toLowerCase().includes(langLower));
    if (!voice && !langLower.startsWith('hi')) {
      voice = voices.find(v => v.lang.toLowerCase().includes('hi'));
      if (voice) setFallbackLang('hi');
    }
    if (!voice && !langLower.startsWith('en')) {
      voice = voices.find(v => v.lang.toLowerCase().includes('en'));
      if (voice) setFallbackLang('en');
    }
    if (!voice) voice = voices[0];

    const utterance = new SpeechSynthesisUtterance(text);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = targetLang;
    }

    utterance.onend = () => {
      setIsPlayingAudio(false);
      setFallbackLang(null);
      currentTextRef.current = '';
      inFlightTextRef.current = '';
    };

    utterance.onerror = (e) => {
      console.error('Browser TTS fallback failed', e);
      setAudioError(true);
      setIsPlayingAudio(false);
      setFallbackLang(null);
      currentTextRef.current = '';
      inFlightTextRef.current = '';
      setTimeout(() => setAudioError(false), 3000);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const playAudio = async (text, langCode = null) => {
    const targetLang = langCode || i18n.language || 'en';

    // 1. If currently playing the exact same text, toggle off (user manual stop tap)
    if (isPlayingAudio && text === currentTextRef.current) {
      stopAudio();
      return;
    }

    // 2. Point 3 Guard: If a network request for the EXACT SAME text is ALREADY in-flight,
    // skip duplicate call (prevents React 18 Strict Mode double-fire duplicate /synthesize calls)
    if (inFlightTextRef.current === text && text.trim().length > 0) {
      return;
    }

    // Stop any existing audio/speech synthesis before starting new request
    stopAudio();

    if (!text || !text.trim()) return;

    inFlightTextRef.current = text;
    currentTextRef.current = text;
    setIsPlayingAudio(true);
    setAudioError(false);

    try {
      // Fetch Sarvam AI synthesis from backend
      const data = await synthesizeVoice(text, targetLang);

      // Check if this request was superseded by a newer call while waiting for network
      if (currentTextRef.current !== text) {
        return; // Silently abandon stale request output
      }

      inFlightTextRef.current = '';

      if (data.fallbackUsed) {
        setFallbackLang(data.actualLanguageUsed);
      }

      const audioSrc = `data:audio/wav;base64,${data.audioBase64}`;
      const audio = new Audio(audioSrc);
      audioRef.current = audio;

      audio.onended = () => {
        if (audioRef.current === audio) {
          setIsPlayingAudio(false);
          setFallbackLang(null);
          audioRef.current = null;
          currentTextRef.current = '';
          playPromiseRef.current = null;
        }
      };

      audio.onerror = (e) => {
        if (audioRef.current !== audio) return; // Ignore errors from stale audio instances
        console.error('HTMLAudioElement error playing base64 stream', e);
        playBrowserFallback(text, targetLang);
      };

      // Safely play audio and store promise
      const playPromise = audio.play();
      playPromiseRef.current = playPromise;

      await playPromise;

    } catch (err) {
      inFlightTextRef.current = '';

      // Point 2 Check: Distinguish intentional interruption (AbortError) from genuine failure
      const isAbortError =
        err?.name === 'AbortError' ||
        (typeof err?.message === 'string' && err.message.toLowerCase().includes('interrupted'));

      if (isAbortError) {
        // Intentionally interrupted by stopAudio() or superseded by new speak() call.
        // Silently return without logging error or triggering Web Speech API fallback.
        return;
      }

      console.error('Backend TTS failed, falling back to browser API', err);
      // Fallback to native Web Speech API ONLY for genuine failures
      playBrowserFallback(text, targetLang);
    }
  };

  return { playAudio, stopAudio, isPlayingAudio, audioError, fallbackLang };
};
