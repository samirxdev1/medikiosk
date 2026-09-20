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

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
    setFallbackLang(null);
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
    };

    utterance.onerror = (e) => {
      console.error('Browser TTS fallback failed', e);
      setAudioError(true);
      setIsPlayingAudio(false);
      setFallbackLang(null);
      setTimeout(() => setAudioError(false), 3000);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const playAudio = async (text, langCode = null) => {
    if (isPlayingAudio) {
      stopAudio();
      return; // Toggle behavior
    }

    setIsPlayingAudio(true);
    setAudioError(false);
    
    const targetLang = langCode || i18n.language || 'en';

    try {
      // 1. Try Sarvam AI Backend Synthesis
      const data = await synthesizeVoice(text, targetLang);
      
      if (data.fallbackUsed) {
        setFallbackLang(data.actualLanguageUsed);
      }

      const audioSrc = `data:audio/wav;base64,${data.audioBase64}`;
      const audio = new Audio(audioSrc);
      audioRef.current = audio;
      
      audio.onended = () => {
        setIsPlayingAudio(false);
        setFallbackLang(null);
        audioRef.current = null;
      };

      audio.onerror = (e) => {
        console.error('HTMLAudioElement error playing base64 stream', e);
        // Fallback to browser
        playBrowserFallback(text, targetLang);
      };

      await audio.play();

    } catch (err) {
      console.error('Backend TTS failed, falling back to browser API', err);
      // 2. Fallback to native Web Speech API
      playBrowserFallback(text, targetLang);
    }
  };

  return { playAudio, isPlayingAudio, audioError, fallbackLang };
};

