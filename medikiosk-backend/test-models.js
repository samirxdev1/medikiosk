require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.6-flash' });
    const result = await model.generateContent('Say hello');
    console.log('3.6 works:', result.response.text());
  } catch(e) {
    console.log('3.6 error:', e.message);
  }
}
listModels();
