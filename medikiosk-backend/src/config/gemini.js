const { GoogleGenerativeAI } = require('@google/generative-ai');

// Google Gemini API configuration.
// Model allowlist: gemini-3.6-flash — fast, free-tier friendly, supports vision input.
// NOTE: This allowlist must be updated when Google retires or replaces the model.
// const ALLOWED_GEMINI_MODELS = ['gemini-3.6-flash'];
const ALLOWED_GEMINI_MODELS = ['gemini-3.1-flash-lite'];

// const modelName = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
const modelName = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

if (!ALLOWED_GEMINI_MODELS.includes(modelName)) {
  const fatalErrorMsg = `FATAL: Invalid Gemini model name configured: ${modelName}. Expected one of: ${ALLOWED_GEMINI_MODELS.join(', ')}`;
  console.error(fatalErrorMsg);
  throw new Error(fatalErrorMsg);
}

let geminiModel;
try {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not set in .env');
  }
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  geminiModel = genAI.getGenerativeModel({ model: modelName });
  console.log(`Gemini AI client initialized (model: ${modelName})`);
} catch (error) {
  console.warn('Gemini AI client initialization failed:', error.message);
}

module.exports = { geminiModel, modelName };


