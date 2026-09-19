const { geminiModel } = require('../config/gemini');

// ─── Timeout helper ───────────────────────────────────────────
const DEFAULT_TIMEOUT_MS = process.env.EXTRACTION_TIMEOUT_MS ? parseInt(process.env.EXTRACTION_TIMEOUT_MS, 10) : 60_000;

const withTimeout = (promise, ms = DEFAULT_TIMEOUT_MS) => {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(Object.assign(new Error('EXTRACTION_TIMEOUT'), { code: 'EXTRACTION_TIMEOUT' })), ms)
  );
  return Promise.race([promise, timeout]);
};

/**
 * Validates and normalizes structured entities shape.
 * Returns normalized object or throws an error if shape is fundamentally invalid.
 */
const validateAndNormalizeShape = (data) => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw Object.assign(new Error('AI returned unexpected format, please retry'), { code: 'EXTRACTION_PARSE_FAILED' });
  }

  // Ensure arrays are arrays
  const diagnoses = Array.isArray(data.diagnoses)
    ? data.diagnoses.map(d => String(d || '').trim()).filter(Boolean)
    : [];

  const medications = Array.isArray(data.medications)
    ? data.medications.map(m => {
        if (!m || typeof m !== 'object') return null;
        return {
          name: m.name ? String(m.name).trim() : 'Unknown',
          dosage: m.dosage ? String(m.dosage).trim() : null,
          frequency: m.frequency ? String(m.frequency).trim() : null,
          duration: m.duration ? String(m.duration).trim() : null,
        };
      }).filter(Boolean)
    : [];

  const labValues = Array.isArray(data.labValues)
    ? data.labValues.map(l => {
        if (!l || typeof l !== 'object') return null;
        let isAbnormal = null;
        if (typeof l.isAbnormal === 'boolean') {
          isAbnormal = l.isAbnormal;
        } else if (typeof l.isAbnormal === 'string') {
          if (l.isAbnormal.toLowerCase() === 'true') isAbnormal = true;
          else if (l.isAbnormal.toLowerCase() === 'false') isAbnormal = false;
        }
        return {
          testName: l.testName ? String(l.testName).trim() : 'Unknown Test',
          value: l.value !== undefined && l.value !== null ? String(l.value).trim() : '',
          unit: l.unit ? String(l.unit).trim() : null,
          referenceRange: l.referenceRange ? String(l.referenceRange).trim() : null,
          isAbnormal
        };
      }).filter(Boolean)
    : [];

  const doctorName = data.doctorName ? String(data.doctorName).trim() : null;
  const facilityName = data.facilityName ? String(data.facilityName).trim() : null;
  const documentDate = data.documentDate ? String(data.documentDate).trim() : null;

  return {
    documentDate,
    diagnoses,
    medications,
    labValues,
    doctorName,
    facilityName
  };
};

/**
 * Extracts structured medical entities from raw OCR text using Gemini API.
 * @param {string} ocrRawText - Raw OCR text
 * @returns {Promise<{ extractedEntities: object, rawDocumentDate: string|null }>}
 */
exports.extractEntities = async (ocrRawText) => {
  if (!geminiModel) {
    throw Object.assign(new Error('Gemini client not initialized — check GEMINI_API_KEY in .env'), { code: 'EXTRACTION_SERVICE_FAILED' });
  }

  const prompt = `You are a medical data extraction assistant. From the following OCR-extracted text of a medical document (prescription/lab report/discharge summary), extract structured information. Return ONLY valid JSON matching this exact schema, with no additional text or markdown formatting:

{
  "documentDate": "YYYY-MM-DD or null if not found",
  "diagnoses": ["string", ...],
  "medications": [
    { "name": "string", "dosage": "string or null", "frequency": "string or null", "duration": "string or null" }
  ],
  "labValues": [
    { "testName": "string", "value": "string", "unit": "string or null", "referenceRange": "string or null", "isAbnormal": true/false/null }
  ],
  "doctorName": "string or null",
  "facilityName": "string or null"
}

If a field/section is not present in the text, use an empty array [] or null as appropriate. Do not fabricate data that isn't reasonably present in the text. For isAbnormal in labValues, mark true only if the value is clearly outside a stated reference range, false if clearly within range, null if unclear or no reference range given.

OCR Text:
${ocrRawText}`;

  let result;
  try {
    result = await withTimeout(
      geminiModel.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          thinkingConfig: {
            thinkingLevel: 'LOW'
          }
        }
      }),
      DEFAULT_TIMEOUT_MS
    );
  } catch (err) {
    if (err.code === 'EXTRACTION_TIMEOUT') {
      throw Object.assign(new Error(`Gemini extraction request timed out after ${DEFAULT_TIMEOUT_MS / 1000}s`), { code: 'EXTRACTION_SERVICE_FAILED' });
    }
    const msg = (err.message || '').toLowerCase();
    const status = err.status || err.statusCode || err.code;
    if (
      status === 429 ||
      msg.includes('quota') ||
      msg.includes('rate limit') ||
      msg.includes('resource_exhausted')
    ) {
      throw Object.assign(new Error('Gemini API rate limit exceeded'), { code: 'EXTRACTION_QUOTA_EXCEEDED' });
    }
    throw Object.assign(new Error(err.message || 'Gemini API call failed'), { code: 'EXTRACTION_SERVICE_FAILED', originalError: err });
  }

  const rawText = result.response.text() || '';

  // Clean potential markdown code blocks (e.g. ```json ... ```)
  let cleanedText = rawText.trim();
  if (cleanedText.startsWith('```')) {
    cleanedText = cleanedText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(cleanedText);
  } catch (parseErr) {
    console.error('[Extraction Parse Error] Raw Gemini response:', rawText);
    throw Object.assign(new Error('AI returned unexpected format, please retry'), {
      code: 'EXTRACTION_PARSE_FAILED',
      rawResponse: rawText
    });
  }

  const normalized = validateAndNormalizeShape(parsed);
  return {
    extractedEntities: normalized,
    rawDocumentDate: normalized.documentDate
  };
};
