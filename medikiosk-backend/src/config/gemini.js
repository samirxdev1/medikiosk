const { GoogleGenerativeAI } = require('@google/generative-ai');

// Google Gemini API — no billing account required, generous free tier.
// Setup:
//   1. Go to aistudio.google.com, sign in with Google account
//   2. Click "Get API Key" → create a new API key
//   3. Add to .env:  GEMINI_API_KEY=your-api-key-here
// Model: gemini-2.0-flash — fast, free-tier friendly, supports vision input (images + PDFs).

let geminiModel;
try {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not set in .env');
  }
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  geminiModel = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
  console.log('Gemini AI client initialized (model: gemini-2.0-flash)');
} catch (error) {
  console.warn('Gemini AI client initialization failed:', error.message);
}

module.exports = { geminiModel };
