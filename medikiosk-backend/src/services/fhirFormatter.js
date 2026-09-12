const Patient = require('../models/Patient');
const Visit = require('../models/Visit');
const Conversation = require('../models/Conversation');
const Document = require('../models/Document');
const Summary = require('../models/Summary');

/**
 * Formats a Patient document into a FHIR R4 Patient resource.
 * 
 * @param {Object} patientDoc - Mongoose patient document or object
 * @returns {Object} FHIR Patient resource
 */
const formatPatientResource = (patientDoc) => {
  if (!patientDoc) return null;

  let birthDate = null;
  if (patientDoc.dateOfBirth) {
    try {
      const d = new Date(patientDoc.dateOfBirth);
      if (!isNaN(d.getTime())) {
        birthDate = d.toISOString().split('T')[0];
      } else if (typeof patientDoc.dateOfBirth === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(patientDoc.dateOfBirth.trim())) {
        birthDate = patientDoc.dateOfBirth.trim();
      }
    } catch {
      birthDate = null;
    }
  }

  const patientId = patientDoc._id ? patientDoc._id.toString() : '';

  return {
    resourceType: 'Patient',
    id: patientId,
    identifier: [
      {
        system: 'https://healthid.ndhm.gov.in',
        value: patientDoc.abhaNumber || ''
      }
    ],
    name: [
      {
        text: patientDoc.name || ''
      }
    ],
    gender: patientDoc.gender || 'unknown',
    birthDate
  };
};

/**
 * Formats condition resources from conversations (chief complaints) and document diagnoses.
 * 
 * @param {Object|Array} conversationDoc - Single conversation doc or array of conversation docs
 * @param {Array} extractedDiagnosesArray - Array of diagnoses (strings or { diagnosis/text, recordedDate })
 * @param {string} [patientId] - Patient ID reference
 * @returns {Array<Object>} Array of FHIR Condition resources
 */
const formatConditionResources = (conversationDoc, extractedDiagnosesArray = [], patientId = '') => {
  const conditions = [];

  try {
    // 1. Process chief complaint from conversation(s)
    const convList = Array.isArray(conversationDoc)
      ? conversationDoc
      : conversationDoc ? [conversationDoc] : [];

    for (const conv of convList) {
      if (!conv) continue;
      const refPid = patientId || (conv.patientId ? conv.patientId.toString() : '');
      if (conv.chiefComplaint && typeof conv.chiefComplaint === 'string' && conv.chiefComplaint.trim()) {
        let recDate;
        try {
          recDate = conv.createdAt ? new Date(conv.createdAt).toISOString() : new Date().toISOString();
        } catch {
          recDate = new Date().toISOString();
        }

        conditions.push({
          resourceType: 'Condition',
          subject: { reference: `Patient/${refPid}` },
          code: { text: conv.chiefComplaint.trim() },
          recordedDate: recDate
        });
      }
    }

    // 2. Process extracted diagnoses from documents
    if (Array.isArray(extractedDiagnosesArray)) {
      for (const diagItem of extractedDiagnosesArray) {
        if (!diagItem) continue;

        let diagText = '';
        let recDate = new Date().toISOString();

        if (typeof diagItem === 'string') {
          diagText = diagItem.trim();
        } else if (typeof diagItem === 'object') {
          diagText = (diagItem.diagnosis || diagItem.text || diagItem.name || '').trim();
          if (diagItem.recordedDate) {
            try {
              const d = new Date(diagItem.recordedDate);
              if (!isNaN(d.getTime())) {
                recDate = d.toISOString();
              }
            } catch {
              recDate = new Date().toISOString();
            }
          }
        }

        if (diagText) {
          conditions.push({
            resourceType: 'Condition',
            subject: { reference: `Patient/${patientId}` },
            code: { text: diagText },
            recordedDate: recDate
          });
        }
      }
    }
  } catch (err) {
    console.warn('[FHIR Formatter Warning] Error in formatConditionResources:', err.message);
  }

  return conditions;
};

/**
 * Formats lab observation values into FHIR Observation resources.
 * 
 * @param {Array} labValuesArray - Array of lab values
 * @param {string} patientId - Patient ID reference
 * @returns {Array<Object>} Array of FHIR Observation resources
 */
const formatObservationResources = (labValuesArray = [], patientId = '') => {
  if (!Array.isArray(labValuesArray)) return [];

  const observations = [];

  for (const item of labValuesArray) {
    if (!item || typeof item !== 'object') continue;

    try {
      const testName = item.testName || 'Unknown Test';

      let numericValue = null;
      if (item.value !== null && item.value !== undefined) {
        const cleanStr = String(item.value).replace(/,/g, '').trim();
        const parsed = parseFloat(cleanStr);
        numericValue = isNaN(parsed) ? item.value : parsed;
      }

      const interpretationText = item.isAbnormal === true
        ? 'Abnormal'
        : item.isAbnormal === false
          ? 'Normal'
          : 'Unknown';

      const obs = {
        resourceType: 'Observation',
        subject: { reference: `Patient/${patientId}` },
        code: { text: testName },
        valueQuantity: {
          value: numericValue,
          unit: item.unit || ''
        },
        referenceRange: [
          { text: item.referenceRange || '' }
        ],
        interpretation: [
          { text: interpretationText }
        ]
      };

      observations.push(obs);
    } catch (err) {
      console.warn('[FHIR Formatter Warning] Skipping malformed lab value:', item, err.message);
    }
  }

  return observations;
};

/**
 * Formats drug allergy text into FHIR AllergyIntolerance resources.
 * 
 * @param {string|Array} drugAllergyHistoryText - Allergy text or array of allergy strings
 * @param {string} patientId - Patient ID reference
 * @returns {Array<Object>} Array of FHIR AllergyIntolerance resources
 */
const formatAllergyIntoleranceResources = (drugAllergyHistoryText, patientId = '') => {
  if (!drugAllergyHistoryText) return [];

  const allergies = [];
  try {
    let rawList = [];

    if (Array.isArray(drugAllergyHistoryText)) {
      rawList = drugAllergyHistoryText;
    } else if (typeof drugAllergyHistoryText === 'string') {
      const lower = drugAllergyHistoryText.trim().toLowerCase();
      if (['none', 'nil', 'no known allergies', 'no allergies', 'nka', 'na', 'n/a'].includes(lower)) {
        return [];
      }
      rawList = drugAllergyHistoryText.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    }

    for (const allergy of rawList) {
      const text = typeof allergy === 'string' ? allergy.trim() : String(allergy).trim();
      if (text) {
        allergies.push({
          resourceType: 'AllergyIntolerance',
          patient: { reference: `Patient/${patientId}` },
          code: { text }
        });
      }
    }
  } catch (err) {
    console.warn('[FHIR Formatter Warning] Error formatting allergies:', err.message);
  }

  return allergies;
};

/**
 * Formats uploaded document references into FHIR DocumentReference resources.
 * Skips entries missing documentDate or malformed data gracefully.
 * 
 * @param {Array} documentsArray - Array of document records
 * @param {string} patientId - Patient ID reference
 * @returns {Array<Object>} Array of FHIR DocumentReference resources
 */
const formatDocumentReferenceResources = (documentsArray = [], patientId = '') => {
  if (!Array.isArray(documentsArray)) return [];

  const docReferences = [];

  for (const doc of documentsArray) {
    if (!doc || typeof doc !== 'object') continue;

    try {
      if (!doc.documentDate) {
        console.warn(`[FHIR Formatter Warning] Document ${doc._id || 'unknown'} missing documentDate, skipping entry`);
        continue;
      }

      const parsedDate = new Date(doc.documentDate);
      if (isNaN(parsedDate.getTime())) {
        console.warn(`[FHIR Formatter Warning] Document ${doc._id || 'unknown'} has invalid documentDate '${doc.documentDate}', skipping entry`);
        continue;
      }

      docReferences.push({
        resourceType: 'DocumentReference',
        subject: { reference: `Patient/${patientId}` },
        type: { text: doc.type || 'document' },
        date: parsedDate.toISOString(),
        content: [
          {
            attachment: {
              url: doc.fileUrl || '',
              contentType: doc.mimeType || 'application/octet-stream'
            }
          }
        ]
      });
    } catch (err) {
      console.warn(`[FHIR Formatter Warning] Error formatting document ${doc._id}:`, err.message);
    }
  }

  return docReferences;
};

/**
 * Main orchestrator function: builds a FHIR R4 collection Bundle for a patient.
 * 
 * @param {string} patientId - MongoDB Patient _id
 * @returns {Promise<Object>} FHIR Bundle resource
 */
const buildFhirBundle = async (patientId) => {
  // 1. Fetch patient
  const patient = await Patient.findById(patientId).lean();
  if (!patient) {
    const error = new Error('Patient not found');
    error.code = 'PATIENT_NOT_FOUND';
    error.statusCode = 404;
    throw error;
  }

  const pidStr = patient._id.toString();

  // 2. Fetch visits
  const visits = await Visit.find({ patientId }).lean().catch(err => {
    console.warn(`[FHIR Warning] Error querying visits for patient ${patientId}:`, err.message);
    return [];
  });
  const visitIds = visits.map(v => v._id);

  // 3. Fetch conversations
  const conversations = await Conversation.find({
    $or: [
      { patientId },
      { visitId: { $in: visitIds } }
    ]
  }).lean().catch(err => {
    console.warn(`[FHIR Warning] Error querying conversations for patient ${patientId}:`, err.message);
    return [];
  });

  // 4. Fetch documents
  const documents = await Document.find({ patientId }).lean().catch(err => {
    console.warn(`[FHIR Warning] Error querying documents for patient ${patientId}:`, err.message);
    return [];
  });

  // 5. Fetch latest summary if exists
  const latestSummary = await Summary.findOne({
    $or: [
      { patientId },
      { visitId: { $in: visitIds } }
    ]
  }).sort({ createdAt: -1 }).lean().catch(err => {
    console.warn(`[FHIR Warning] Error querying summary for patient ${patientId}:`, err.message);
    return null;
  });

  // 6. Build bundle entries
  const entry = [];

  // Patient resource (always added)
  const patientResource = formatPatientResource(patient);
  if (patientResource) {
    entry.push({ resource: patientResource });
  }

  // Conditions (from conversation chief complaints & extracted document diagnoses)
  const extractedDiagnoses = [];
  for (const doc of documents) {
    if (doc.extractedEntities && Array.isArray(doc.extractedEntities.diagnoses)) {
      for (const d of doc.extractedEntities.diagnoses) {
        if (typeof d === 'string' && d.trim()) {
          extractedDiagnoses.push({
            diagnosis: d.trim(),
            recordedDate: doc.documentDate || doc.uploadedAt || doc.createdAt || new Date()
          });
        }
      }
    }
  }
  const conditionResources = formatConditionResources(conversations, extractedDiagnoses, pidStr);
  for (const cond of conditionResources) {
    entry.push({ resource: cond });
  }

  // Observations (from extracted lab values across all documents)
  const allLabValues = [];
  for (const doc of documents) {
    if (doc.extractedEntities && Array.isArray(doc.extractedEntities.labValues)) {
      for (const lv of doc.extractedEntities.labValues) {
        allLabValues.push(lv);
      }
    }
  }
  const observationResources = formatObservationResources(allLabValues, pidStr);
  for (const obs of observationResources) {
    entry.push({ resource: obs });
  }

  // AllergyIntolerances (from latest summary)
  let allergyText = null;
  if (latestSummary) {
    allergyText = latestSummary.drugAllergyHistory ||
      (latestSummary.structuredSummary && latestSummary.structuredSummary.allergies);
  }
  const allergyResources = formatAllergyIntoleranceResources(allergyText, pidStr);
  for (const allergy of allergyResources) {
    entry.push({ resource: allergy });
  }

  // DocumentReferences (from uploaded documents)
  const docRefResources = formatDocumentReferenceResources(documents, pidStr);
  for (const docRef of docRefResources) {
    entry.push({ resource: docRef });
  }

  return {
    resourceType: 'Bundle',
    type: 'collection',
    entry
  };
};

module.exports = {
  formatPatientResource,
  formatConditionResources,
  formatObservationResources,
  formatAllergyIntoleranceResources,
  formatDocumentReferenceResources,
  buildFhirBundle
};
