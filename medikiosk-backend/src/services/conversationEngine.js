const { geminiModel } = require('../config/gemini');
const AppError = require('../utils/AppError');

/**
 * Helper to run the Gemini prompt with a 30s timeout.
 */
const withTimeout = (promise, ms = 30000) => {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error('TIMEOUT'));
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
};

/**
 * Generate the next question from the AI dialogue manager.
 * @param {Array} history - Array of { role, text }
 * @param {string} chiefComplaint
 * @param {boolean} isAyushMode
 */
const generateNextQuestion = async (history, chiefComplaint, isAyushMode, languageCode = 'en') => {
  const formattedHistory = history.map(msg => 
    `${msg.role === 'patient' ? 'Patient' : 'Assistant'}: ${msg.text}`
  ).join('\n');

  const languageMap = { 'en': 'English', 'hi': 'Hindi', 'gu': 'Gujarati', 'mr': 'Marathi' };
  const languageName = languageMap[languageCode] || 'English';

  let ayushInstructions = "";
  if (isAyushMode) {
    ayushInstructions = `
    After standard allopathic history categories are reasonably covered, you MUST ask an extended AYUSH history segment covering:
    - Prakriti (constitution)
    - Vikriti (current imbalance)
    - Agni (digestive capacity)
    - Koshtha (bowel nature)
    - Ahara-Vihara (diet and lifestyle)
    Ask these as simple, patient-understandable questions (e.g., instead of "What is your Prakriti?", ask "Do you usually feel more hot or cold compared to people around you?").
    `;
  }

  const prompt = `
    You are a clinical history-taking assistant acting as a dialogue manager.
    Your goal is to conduct a structured clinical history interview with a patient based on their chief complaint: "${chiefComplaint}".

    INSTRUCTIONS:
    1. Follow the SOCRATES framework for symptom exploration: Site, Onset, Character, Radiation, Associations, Time course, Exacerbating/relieving factors, Severity.
    2. Over the course of the conversation, cover: chief complaint details (SOCRATES), past medical/surgical history, drug & allergy history, family history, personal history (smoking/alcohol/diet/occupation), and a review of systems.
    3. Be ADAPTIVE: skip irrelevant branches (e.g., don't ask a child's occupation).
    ${ayushInstructions}
    4. Ask ONE question at a time. NEVER ask multiple questions bundled together.
    5. Keep each question SHORT and SIMPLE (for low-literacy, elderly, first-time kiosk users). Avoid medical jargon in the question itself.
    6. Return a STRUCTURED JSON response with this EXACT shape:
    {
      "question": "string - the next question to ask, in simple language",
      "questionType": "open_ended" or "multiple_choice",
      "touchOptions": ["option1", "option2", ...] or null, // Provide 3-5 short tap-friendly options if the question is naturally multiple-choice (e.g. yes/no, common symptoms).
      "isReadyToComplete": true or false // true ONLY once a reasonably complete history has been gathered across all categories.
    }
    7. Respond with valid JSON only. The JSON keys must remain in English exactly as specified. The VALUES for 'question' and 'touchOptions' must be written in ${languageName}, in a way a first-time, low-literacy patient can understand.

    CONVERSATION HISTORY SO FAR:
    ${formattedHistory}

    Now, based on the conversation history, generate the NEXT question. Output ONLY valid JSON.
  `;

  let attempt = 0;
  let lastError;
  while (attempt < 2) {
    try {
      const result = await withTimeout(
        geminiModel.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            thinkingConfig: {
              thinkingLevel: 'MINIMAL'
            }
          }
        }),
        30000
      );
      const text = result.response.text();
      
      const jsonStr = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      let data;
      try {
        data = JSON.parse(jsonStr);
      } catch (parseError) {
        console.error(`Gemini AI API JSON parse failed on attempt ${attempt + 1}. Raw output:`, text);
        throw new Error('PARSE_FAILED');
      }

      if (!data.question) {
        console.error(`Gemini AI API JSON missing 'question' field on attempt ${attempt + 1}. Raw output:`, text);
        throw new Error('PARSE_FAILED'); // missing key fields
      }

      return data;
    } catch (error) {
      lastError = error;
      if (error.message !== 'PARSE_FAILED') {
        break; // Don't retry non-parse errors
      }
      attempt++;
    }
  }

  // Handle final error
  try {
    throw lastError;
  } catch (error) {
    if (error.message === 'TIMEOUT') {
      console.error("Gemini AI API call timed out in dialogue generation (30s)");
      throw new AppError('DIALOGUE_SERVICE_TIMEOUT', 504, 'Dialogue service timed out');
    }
    if (error.message === 'PARSE_FAILED') {
      console.error("Gemini AI API response parse failed in dialogue generation");
      throw new AppError('DIALOGUE_PARSE_FAILED', 502, 'Failed to parse AI response');
    }

    console.error("Gemini AI API Error in dialogue generation:", {
      status: error.status || error.statusCode || error.code || 'UNKNOWN',
      message: error.message,
      errorDetails: error.errorDetails || null
    });

    if (error.status === 429 || (error.message && (error.message.includes('quota') || error.message.includes('rate limit')))) {
      throw new AppError('DIALOGUE_QUOTA_EXCEEDED', 429, 'AI service quota exceeded');
    }
    
    throw new AppError('DIALOGUE_SERVICE_FAILED', 502, 'Dialogue service failed');
  }
};

module.exports = { generateNextQuestion };
