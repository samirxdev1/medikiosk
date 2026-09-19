const redFlagSymptoms = require('../utils/redFlagSymptoms');
const { geminiModel } = require('../config/gemini');

/**
 * Checks for emergency red flags in patient's answer using both static keyword match
 * and an optional Gemini LLM secondary check.
 * @param {string} latestAnswerText
 * @param {string} chiefComplaint
 * @returns {Promise<{ isRedFlag: boolean, redFlagSymptom: string | null }>}
 */
const checkRedFlags = async (latestAnswerText, chiefComplaint) => {
  const answerLower = latestAnswerText.toLowerCase();
  
  // 1. Static Keyword Match (Fast & Deterministic)
  for (const group of redFlagSymptoms) {
    for (const keyword of group.keywords) {
      if (answerLower.includes(keyword.toLowerCase())) {
        return {
          isRedFlag: true,
          redFlagSymptom: group.flagLabel
        };
      }
    }
  }

  // 2. Secondary LLM Check (Fallback)
  try {
    const prompt = `
      You are an AI medical safety assistant.
      The patient's chief complaint is: "${chiefComplaint}".
      Their latest response in the conversation is: "${latestAnswerText}".
      
      Determine if this response indicates a severe medical emergency (like severe chest pain, stroke symptoms, active massive bleeding, suicidal ideation, etc.).
      Return ONLY a JSON object with this exact structure:
      {
        "emergencyFlag": true/false,
        "emergencyReason": "Short description of the emergency symptom, or null"
      }
    `;
    
    // Quick timeout wrapper so it never blocks
    const responsePromise = geminiModel.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        thinkingConfig: {
          thinkingLevel: 'MINIMAL'
        }
      }
    });
    
    // We can just rely on basic timeout or let it run since it's just one short call.
    // For safety, let's wrap in a manual timeout of 3000ms.
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('LLM red flag check timed out')), 15000)
    );

    const result = await Promise.race([responsePromise, timeoutPromise]);
    const text = result.response.text();
    
    // Parse JSON safely
    const jsonStr = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const data = JSON.parse(jsonStr);
    
    if (data.emergencyFlag === true) {
      return {
        isRedFlag: true,
        redFlagSymptom: data.emergencyReason || "Detected via AI analysis"
      };
    }
  } catch (error) {
    // If the LLM check fails or times out, we DO NOT crash. We just log a warning and return false.
    console.warn("LLM Red-Flag check failed or timed out:", error.message);
  }
  
  return {
    isRedFlag: false,
    redFlagSymptom: null
  };
};

module.exports = { checkRedFlags };
