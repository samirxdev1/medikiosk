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
const generateNextQuestion = async (history, chiefComplaint, isAyushMode) => {
  const formattedHistory = history.map(msg => 
    `${msg.role === 'patient' ? 'Patient' : 'Assistant'}: ${msg.text}`
  ).join('\n');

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

    CONVERSATION HISTORY SO FAR:
    ${formattedHistory}

    Now, based on the conversation history, generate the NEXT question. Output ONLY valid JSON.
  `;

  try {
    const result = await withTimeout(geminiModel.generateContent(prompt), 30000);
    const text = result.response.text();
    
    const jsonStr = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    let data;
    try {
      data = JSON.parse(jsonStr);
    } catch (parseError) {
      throw new Error('PARSE_FAILED');
    }

    if (!data.question) {
      throw new Error('PARSE_FAILED'); // missing key fields
    }

    return data;
  } catch (error) {
    console.warn("Gemini AI API call failed in dialogue generation, attempting Sarvam AI fallback:", error.message || error);
    try {
      const { openaiClient } = require('../config/sarvam');
      const sarvamRes = await openaiClient.chat.completions.create({
        model: 'sarvam-105b',
        messages: [
          { role: 'system', content: 'You are a clinical history-taking assistant. Output JSON only.' },
          { role: 'user', content: prompt }
        ]
      });
      const text = sarvamRes.choices[0]?.message?.content || '';
      const jsonStr = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      const data = JSON.parse(jsonStr);
      if (data && data.question) {
        return data;
      }
    } catch (sarvamErr) {
      // Fall back to handling original error
    }

    if (error.message === 'TIMEOUT') {
      throw new AppError('DIALOGUE_SERVICE_TIMEOUT', 504, 'Dialogue service timed out');
    } else if (error.message === 'PARSE_FAILED') {
      throw new AppError('DIALOGUE_PARSE_FAILED', 502, 'Failed to parse AI response');
    } else if (error.status === 429 || (error.message && (error.message.includes('quota') || error.message.includes('rate limit')))) {
      throw new AppError('DIALOGUE_QUOTA_EXCEEDED', 429, 'AI service quota exceeded');
    }
    console.error("Gemini AI API Error in conversation engine:", error);
    throw new AppError('DIALOGUE_SERVICE_FAILED', 502, 'Dialogue service failed');
  }
};

module.exports = { generateNextQuestion };
