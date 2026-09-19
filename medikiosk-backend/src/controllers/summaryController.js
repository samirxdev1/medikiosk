const mongoose = require('mongoose');
const Summary = require('../models/Summary');
const Visit = require('../models/Visit');
const Conversation = require('../models/Conversation');
const Document = require('../models/Document');
const { geminiModel } = require('../config/gemini');
const { buildFhirBundle } = require('../services/fhirFormatter');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

const withTimeout = (promise, ms = 30000) => {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('TIMEOUT')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timeoutId));
};

exports.generateSummary = async (req, res, next) => {
  try {
    const { visitId } = req.body;
    if (!visitId) {
      throw new AppError('MISSING_REQUIRED_FIELD', 400, 'visitId is required');
    }
    if (!mongoose.Types.ObjectId.isValid(visitId)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid visitId format');
    }

    const visit = await Visit.findById(visitId);
    if (!visit) {
      throw new AppError('VISIT_NOT_FOUND', 404, 'Visit not found');
    }

    const conversation = await Conversation.findOne({ visitId });
    if (!conversation) {
      throw new AppError('CONVERSATION_NOT_FOUND', 404, 'Conversation not found for this visit');
    }
    if (conversation.status !== 'completed') {
      throw new AppError('CONVERSATION_NOT_COMPLETED', 400, 'Conversation is not completed yet');
    }

    const documents = await Document.find({ 
      patientId: visit.patientId,
      extractedEntities: { $ne: null }
    });

    let existingSummary = await Summary.findOne({ visitId });
    
    // Check if we can use the cached summary
    if (existingSummary && existingSummary.generatedAt) {
      let latestDataTime = conversation.updatedAt || conversation.createdAt;
      
      for (const doc of documents) {
        const docTime = doc.extractionProcessedAt || doc.updatedAt;
        if (docTime && docTime > latestDataTime) {
          latestDataTime = docTime;
        }
      }
      
      if (existingSummary.generatedAt >= latestDataTime) {
        return sendSuccess(res, {
          summaryId: existingSummary._id,
          structuredSummary: existingSummary.structuredSummary,
          status: existingSummary.status,
          cached: true
        }, 'Summary generated', 200);
      }
    }

    // Prepare prompt components
    const conversationHistory = conversation.messages.map(m => 
      `${m.role === 'patient' ? 'Patient' : 'Assistant'}: ${m.text}`
    ).join('\n');

    let documentSummary = "";
    documents.forEach(doc => {
      documentSummary += `\nDocument Type: ${doc.type}\n`;
      if (doc.extractedEntities.diagnoses && doc.extractedEntities.diagnoses.length > 0) {
        documentSummary += `Diagnoses: ${doc.extractedEntities.diagnoses.join(', ')}\n`;
      }
      if (doc.extractedEntities.medications && doc.extractedEntities.medications.length > 0) {
        const meds = doc.extractedEntities.medications.map(m => `${m.name} ${m.dosage || ''}`).join(', ');
        documentSummary += `Medications: ${meds}\n`;
      }
      if (doc.extractedEntities.labValues && doc.extractedEntities.labValues.length > 0) {
        const labs = doc.extractedEntities.labValues.map(lv => `${lv.testName}: ${lv.value} ${lv.unit || ''} (Abnormal: ${lv.isAbnormal})`).join(', ');
        documentSummary += `Lab Values: ${labs}\n`;
      }
    });

    let ayushInstructions = "";
    if (conversation.isAyushMode) {
      ayushInstructions = `
      "ayushAssessment": "string or null - summarize Prakriti, Vikriti, Agni, Koshtha, and Ahara-Vihara findings from the conversation. ONLY output this if isAyushMode is relevant."`;
    }

    const prompt = `
      You are a clinical assistant. Synthesize the following patient data into a STANDARD CLINICAL FORMAT.
      
      Chief Complaint: "${conversation.chiefComplaint}"
      
      Conversation History:
      ${conversationHistory}
      
      Prior Investigations / Documents:
      ${documentSummary || "No prior documents provided."}
      
      INSTRUCTIONS:
      1. Synthesize the history of present illness (HPI) based purely on the conversation.
      2. Summarize past medical/surgical history, drug & allergy history, family history, personal history, and review of systems.
      3. Summarize the prior investigations directly from the document data provided.
      4. Do not add any clinical interpretation, diagnosis, or recommendation not directly stated by the patient or present in the documents. This is a factual synthesis of gathered information, not a diagnostic opinion.
      5. Return ONLY a valid JSON object with the exact keys:
      {
        "chiefComplaint": "string",
        "hpi": "string - history of present illness, synthesized from conversation",
        "pastMedicalSurgical": "string",
        "drugAllergy": "string",
        "family": "string",
        "personal": "string",
        "reviewOfSystems": "string",
        "priorInvestigationsSummary": "string - synthesized from document lab values/diagnoses"${ayushInstructions ? ',' + ayushInstructions : ''}
      }
    `;

    let generatedJson = {};
    try {
      const response = await withTimeout(geminiModel.generateContent(prompt), 30000);
      const text = response.response.text();
      const jsonStr = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      generatedJson = JSON.parse(jsonStr);
    } catch (error) {
      console.warn("Gemini AI API call failed in summary generation, attempting Sarvam AI fallback:", error.message || error);
      try {
        const { openaiClient } = require('../config/sarvam');
        const sarvamRes = await openaiClient.chat.completions.create({
          model: 'sarvam-105b',
          messages: [
            { role: 'system', content: 'You are a clinical assistant. Output JSON only.' },
            { role: 'user', content: prompt }
          ]
        });
        const text = sarvamRes.choices[0]?.message?.content || '';
        const jsonStr = text.replace(/```json/gi, '').replace(/```/g, '').trim();
        generatedJson = JSON.parse(jsonStr);
      } catch (sarvamErr) {
        if (error.message === 'TIMEOUT') {
          throw new AppError('SUMMARY_SERVICE_TIMEOUT', 504, 'Summary service timed out');
        }
        if (error.status === 429 || (error.message && (error.message.includes('quota') || error.message.includes('rate limit')))) {
          throw new AppError('SUMMARY_QUOTA_EXCEEDED', 429, 'Summary service quota exceeded');
        }
        console.error("Gemini AI API Error in summary generation:", error);
        throw new AppError('SUMMARY_PARSE_FAILED', 502, 'Summary service failed or parsing failed');
      }
    }

    // Try FHIR Formatting
    let fhirFormatted = null;
    try {
      fhirFormatted = await buildFhirBundle(visit.patientId);
    } catch (fhirError) {
      console.warn("FHIR Shaping failed, continuing with summary save:", fhirError.message);
    }

    let statusCode = 200;
    if (!existingSummary) {
      existingSummary = new Summary({
        visitId,
        patientId: visit.patientId
      });
      statusCode = 201;
    }

    existingSummary.structuredSummary = generatedJson;
    existingSummary.drugAllergyHistory = generatedJson.drugAllergy || null;
    existingSummary.fhirFormatted = fhirFormatted;
    existingSummary.editedByPhysician = false;
    existingSummary.status = 'draft';
    existingSummary.generatedAt = new Date();

    await existingSummary.save();

    return sendSuccess(res, {
      summaryId: existingSummary._id,
      structuredSummary: existingSummary.structuredSummary,
      status: existingSummary.status,
      cached: false
    }, 'Summary generated', statusCode);

  } catch (error) {
    next(error);
  }
};

exports.getSummary = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid summaryId format');
    }

    const summary = await Summary.findById(id);
    if (!summary) {
      throw new AppError('SUMMARY_NOT_FOUND', 404, 'Summary not found');
    }

    sendSuccess(res, { summary }, 'Summary retrieved');
  } catch (error) {
    next(error);
  }
};

exports.editSummary = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { structuredSummary } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid summaryId format');
    }

    const summary = await Summary.findById(id);
    if (!summary) {
      throw new AppError('SUMMARY_NOT_FOUND', 404, 'Summary not found');
    }

    if (structuredSummary && typeof structuredSummary === 'object') {
      summary.structuredSummary = {
        ...summary.structuredSummary,
        ...structuredSummary
      };
      // Note: This represents the PHYSICIAN editing. In a full system this would check a physician role.
      summary.editedByPhysician = true;
      summary.markModified('structuredSummary');
      await summary.save();
    }

    sendSuccess(res, {
      summaryId: summary._id,
      structuredSummary: summary.structuredSummary,
      editedByPhysician: summary.editedByPhysician
    }, 'Summary updated');

  } catch (error) {
    next(error);
  }
};

exports.confirmSummary = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid summaryId format');
    }

    const summary = await Summary.findById(id);
    if (!summary) {
      throw new AppError('SUMMARY_NOT_FOUND', 404, 'Summary not found');
    }

    if (summary.status !== 'confirmed') {
      summary.status = 'confirmed';
      await summary.save();
    }

    // Mock HIS push for hackathon scope
    console.log(`[MOCK HIS PUSH] Summary ${summary._id} pushed to hospital information system for patient ${summary.patientId}`);

    sendSuccess(res, {
      summaryId: summary._id,
      status: summary.status
    }, 'Summary confirmed and pushed to HIS (simulated)');

  } catch (error) {
    next(error);
  }
};
