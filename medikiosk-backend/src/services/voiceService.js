const os = require('os');
const path = require('path');
const fs = require('fs');
const FormData = require('form-data');
const gTTS = require('node-gtts');
const { sarvamClient } = require('../config/sarvam');
const AppError = require('../utils/AppError');

const withTimeout = (promise, ms) => {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('TIMEOUT')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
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
    if (languageCode) {
      formData.append('language_code', languageCode);
    } 
    
    const response = await withTimeout(
      sarvamClient.post('', formData, {
        headers: {
          ...formData.getHeaders()
        }
      }),
      15000 // 15 seconds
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
 * Synthesizes speech from text using node-gtts.
 * @param {string} text 
 * @param {string} languageCode 
 * @returns {Promise<{ audioBase64: string, fallbackUsed: boolean, actualLanguageUsed: string }>}
 */
const synthesizeSpeech = async (text, languageCode) => {
  let actualLang = languageCode.toLowerCase().split('-')[0]; // Extract base language (e.g. "hi" from "hi-IN")
  let fallbackUsed = false;
  
  // Natively supported list by node-gtts varies, but typically includes 'en', 'hi'.
  // We'll fallback Gujarati ('gu') to Hindi ('hi') or English ('en').
  if (actualLang === 'gu') {
    actualLang = 'hi';
    fallbackUsed = true;
  }

  // Double check basic fallbacks just in case
  if (!['en', 'hi', 'mr'].includes(actualLang)) {
    actualLang = 'en';
    fallbackUsed = true;
  }

  const tempFilePath = path.join(os.tmpdir(), `tts_${Date.now()}_${Math.floor(Math.random() * 1000)}.mp3`);

  try {
    const ttsPromise = new Promise((resolve, reject) => {
      const gtts = new gTTS(text, actualLang);
      gtts.save(tempFilePath, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    await withTimeout(ttsPromise, 15000);

    const audioBuffer = await fs.promises.readFile(tempFilePath);
    const audioBase64 = audioBuffer.toString('base64');
    
    return {
      audioBase64,
      fallbackUsed,
      actualLanguageUsed: actualLang
    };

  } catch (error) {
    if (error.message === 'TIMEOUT') {
      throw new AppError('SYNTHESIS_SERVICE_FAILED', 502, 'TTS service timed out');
    }
    console.error('node-gtts error:', error);
    throw new AppError('SYNTHESIS_SERVICE_FAILED', 502, 'TTS service failed');
  } finally {
    // Guaranteed cleanup
    if (fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (cleanupError) {
        console.error('Error cleaning up TTS temp file:', cleanupError);
      }
    }
  }
};

module.exports = {
  transcribeAudio,
  synthesizeSpeech
};
