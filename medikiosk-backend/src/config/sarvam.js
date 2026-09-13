const axios = require('axios');

// Sarvam.ai Speech-to-Text API configuration
// Get your free tier API key from https://sarvam.ai/
// Add to .env: SARVAM_API_KEY=your_sarvam_api_key_here

const SARVAM_API_BASE_URL = 'https://api.sarvam.ai/speech-to-text-translate';
const API_KEY_HEADER = 'api-subscription-key';

// Startup warning — does NOT crash, just alerts the team loudly
if (!process.env.SARVAM_API_KEY) {
  console.warn('⚠️  WARNING: SARVAM_API_KEY is not set in .env — /api/voice/transcribe will fail until this is configured');
}

const sarvamClient = axios.create({
  baseURL: SARVAM_API_BASE_URL,
  headers: {
    [API_KEY_HEADER]: process.env.SARVAM_API_KEY || ''
  }
});

module.exports = {
  sarvamClient,
  SARVAM_API_BASE_URL
};
