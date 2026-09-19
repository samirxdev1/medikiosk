const axios = require('axios');
const { OpenAI } = require('openai');

// Sarvam.ai API configuration
// Get your free tier API key from https://sarvam.ai/
// Add to .env: SARVAM_API_KEY=your_sarvam_api_key_here or SARVAM_AI_API_KEY

const SARVAM_API_KEY = process.env.SARVAM_API_KEY || process.env.SARVAM_AI_API_KEY || '';
const SARVAM_API_BASE_URL = 'https://api.sarvam.ai/speech-to-text';
const API_KEY_HEADER = 'api-subscription-key';
const SARVAM_VISION_MODEL = 'sarvam-vision-v1';

// Startup warning — does NOT crash, just alerts the team loudly
if (!SARVAM_API_KEY) {
  console.warn('⚠️  WARNING: SARVAM_API_KEY / SARVAM_AI_API_KEY is not set in .env — Sarvam services will fail until this is configured');
}

const sarvamClient = axios.create({
  baseURL: SARVAM_API_BASE_URL,
  headers: {
    [API_KEY_HEADER]: SARVAM_API_KEY
  }
});

// OpenAI-compatible client for Sarvam AI NIM / API
const openaiClient = new OpenAI({
  baseURL: 'https://api.sarvam.ai/v1',
  apiKey: SARVAM_API_KEY || 'dummy_key'
});

module.exports = {
  sarvamClient,
  openaiClient,
  SARVAM_API_BASE_URL,
  SARVAM_VISION_MODEL,
  SARVAM_API_KEY
};

