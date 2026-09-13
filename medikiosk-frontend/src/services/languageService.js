import apiClient from './apiClient';

/**
 * Fetches the list of supported kiosk languages from GET /api/languages
 */
export async function getLanguages() {
  const envelope = await apiClient.get('/languages');
  return envelope.data?.languages || [];
}

/**
 * Synthesizes voice audio for a given text and language code via POST /api/voice/synthesize
 * @param {string} text 
 * @param {string} languageCode 
 */
export async function synthesizeVoice(text, languageCode = 'en') {
  const envelope = await apiClient.post('/voice/synthesize', {
    text,
    languageCode,
  });
  return envelope.data; // returns { audioBase64, fallbackUsed, actualLanguageUsed }
}
