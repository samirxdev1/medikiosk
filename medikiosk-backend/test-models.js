require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  // Actually, getGenerativeModel doesn't list. But we can test gemini-1.5-flash
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent('Say hello');
    console.log('1.5 works:', result.response.text());
  } catch(e) {
    console.log('1.5 error:', e.message);
  }
}
listModels();
