const os = require('os');
const path = require('path');
const fs = require('fs');
const FormData = require('form-data');
const axios = require('axios');
const { sarvamClient, SARVAM_API_KEY } = require('../config/sarvam');
const AppError = require('../utils/AppError');

const withTimeout = (promise, ms) => {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('TIMEOUT')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
};

const mapToSarvamLanguageCode = (code) => {
  if (!code) return 'unknown';
  const clean = code.trim().toLowerCase();
  const base = clean.split('-')[0];
  const map = {
    'en': 'en-IN',
    'hi': 'hi-IN',
    'gu': 'gu-IN',
    'mr': 'mr-IN',
    'ta': 'ta-IN',
    'te': 'te-IN',
    'kn': 'kn-IN',
    'ml': 'ml-IN',
    'bn': 'bn-IN',
    'pa': 'pa-IN',
    'or': 'od-IN',
    'od': 'od-IN',
    'ur': 'ur-IN'
  };
  if (map[clean]) return map[clean];
  if (map[base]) return map[base];
  if (clean.includes('-')) {
    const parts = clean.split('-');
    return `${parts[0]}-${parts[1].toUpperCase()}`;
  }
  return 'unknown';
};

/**
 * Transcribes audio buffer using Sarvam.ai's STT.
 * @param {Buffer} audioBuffer 
 * @param {string} originalFilename 
 * @param {string} languageCode 
 * @returns {Promise<string>} transcribed text
 */
const transcribeAudio = async (audioBuffer, originalFilename, languageCode) => {
  try {
    const formData = new FormData();
    formData.append('file', audioBuffer, {
      filename: originalFilename || 'recording.webm',
      contentType: 'audio/webm' // Typically the upload content-type from browser, let form-data handle boundary
    });
    
    formData.append('model', 'saaras:v3'); 
    formData.append('mode', 'transcribe');
    formData.append('prompt', ''); // Optional prompt
    const targetSarvamLang = mapToSarvamLanguageCode(languageCode);
    formData.append('language_code', targetSarvamLang); 
    
    const response = await withTimeout(
      sarvamClient.post('', formData, {
        headers: {
          ...formData.getHeaders()
        }
      }),
      30000 // 30 seconds
    );
    
    // Assuming response.data.transcript or something similar based on their typical STT output.
    // If empty speech, they may return empty string.
    return response.data.transcript || '';
    
  } catch (error) {
    if (error.message === 'TIMEOUT') {
      throw new AppError('TRANSCRIPTION_SERVICE_FAILED', 502, 'STT service timed out');
    }
    const status = error.response?.status;
    
    if (status === 403) {
      console.error('🚨 CRITICAL: Sarvam STT failed with 403 Forbidden. Check SARVAM_API_KEY configuration.');
      throw new AppError('TRANSCRIPTION_SERVICE_FAILED', 502, 'STT service failed (auth)');
    } else if (status === 429) {
      console.error('Sarvam STT rate limit exceeded');
      throw new AppError('TRANSCRIPTION_QUOTA_EXCEEDED', 429, 'STT quota exceeded');
    } else if (status === 400 || status === 422 || status === 500 || status === 503) {
      console.error(`Sarvam STT error [${status}]:`, error.response?.data || error.message);
      throw new AppError('TRANSCRIPTION_SERVICE_FAILED', 502, 'STT service failed');
    }
    
    console.error('Sarvam STT unknown error:', error.response?.data || error.message);
    throw new AppError('TRANSCRIPTION_SERVICE_FAILED', 502, 'STT service failed');
  }
};

/**
 * Helper to strip markdown formatting for cleaner TTS output
 */
const cleanTextForTTS = (text) => {
  if (!text) return '';
  return text
    .replace(/\*{1,2}([^*]+)\*{1,2}/g, '$1') // Remove *bold* or _italic_
    .replace(/#+\s*/g, '')                   // Remove headers
    .replace(/[`~]/g, '')                    // Remove backticks / tildes
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Replace links [text](url) with text
    .replace(/[-*+]\s+/g, '')                // Remove list bullets
    .replace(/\s+/g, ' ')                    // Normalize whitespace
    .trim();
};

/**
 * Synthesizes speech from text using Sarvam.ai TTS.
 * @param {string} text 
 * @param {string} languageCode 
 * @returns {Promise<{ audioBase64: string, fallbackUsed: boolean, actualLanguageUsed: string }>}
 */
const synthesizeSpeech = async (text, languageCode) => {
  let actualLang = languageCode.toLowerCase().split('-')[0];
  let fallbackUsed = false;
  
  const sarvamLangMap = {
    'en': 'en-IN',
    'hi': 'hi-IN',
    'gu': 'gu-IN',
    'mr': 'mr-IN'
  };

  let targetLang = sarvamLangMap[actualLang];
  if (!targetLang) {
    targetLang = 'hi-IN';
    actualLang = 'hi';
    fallbackUsed = true;
  }

  const cleanedText = cleanTextForTTS(text);

  try {
    const payload = {
      inputs: [cleanedText],
      target_language_code: targetLang,
      speaker: 'shubh',
      model: 'bulbul:v3',
      pace: 1.0
    };

    const response = await withTimeout(
      axios.post('https://api.sarvam.ai/text-to-speech', payload, {
        headers: {
          'api-subscription-key': SARVAM_API_KEY,
          'Content-Type': 'application/json'
        }
      }),
      30000 // 30 seconds
    );

    // Sarvam API returns { audios: [ "base64_encoded_audio" ] }
    const audioBase64 = response.data.audios && response.data.audios[0] ? response.data.audios[0] : '';
    
    if (!audioBase64) {
      throw new Error('No audio returned from Sarvam API');
    }

    return {
      audioBase64,
      fallbackUsed,
      actualLanguageUsed: actualLang
    };

  } catch (error) {
    if (error.message === 'TIMEOUT') {
      throw new AppError('SYNTHESIS_SERVICE_FAILED', 502, 'TTS service timed out');
    }
    console.error('Sarvam TTS error:', error.response?.data || error.message);
    throw new AppError('SYNTHESIS_SERVICE_FAILED', 502, 'TTS service failed');
  }
};

module.exports = {
  transcribeAudio,
  synthesizeSpeech
};
