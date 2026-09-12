const Document = require('../models/Document');
const Patient = require('../models/Patient');
const { uploadDocument } = require('../services/cloudinaryService');
const entityExtractionService = require('../services/entityExtractionService');
const { checkAbnormalValues } = require('../services/abnormalValueService');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const mongoose = require('mongoose');

exports.uploadPatientDocument = async (req, res, next) => {
  try {
    const { patientId, documentType } = req.body;
    const file = req.file;

    // Validation
    if (!file) {
      return sendError(res, 'NO_FILE_PROVIDED', 'No file attached to the request', 400);
    }

    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      return sendError(res, 'INVALID_PATIENT_ID', 'Missing or invalid patient ID format', 400);
    }

    const validTypes = ['prescription', 'lab-report', 'discharge-summary'];
    if (!documentType || !validTypes.includes(documentType)) {
      return sendError(res, 'INVALID_DOCUMENT_TYPE', 'Invalid document type', 400);
    }

    // Upload to Cloudinary
    let fileUrl, cloudinaryPublicId, fileName;
    try {
      const result = await uploadDocument(file.buffer, file.originalname, file.mimetype, patientId, documentType);
      fileUrl = result.fileUrl;
      cloudinaryPublicId = result.cloudinaryPublicId;
      fileName = file.originalname; // Or any logic to store filename
    } catch (cloudinaryError) {
      console.error('[Cloudinary Error]', cloudinaryError);
      return sendError(res, 'STORAGE_UPLOAD_FAILED', 'Failed to upload document to storage', 502);
    }

    // Save to MongoDB
    let newDoc;
    try {
      newDoc = await Document.create({
        patientId,
        fileUrl,
        cloudinaryPublicId,
        fileName,
        type: documentType,
        mimeType: file.mimetype,
        fileSize: file.size,
        uploadedAt: new Date()
      });
    } catch (mongoError) {
      console.error('[MongoDB Error] File uploaded to Cloudinary but failed to save in DB', {
        patientId,
        fileUrl,
        cloudinaryPublicId,
        fileName,
        error: mongoError.message
      });
      return sendError(res, 'DB_SAVE_FAILED', 'Document uploaded but failed to save reference', 500);
    }

    return sendSuccess(res, {
      documentId: newDoc._id,
      fileUrl: newDoc.fileUrl,
      fileName: newDoc.fileName,
      type: newDoc.type,
      uploadedAt: newDoc.uploadedAt
    }, 'Document uploaded successfully', 201);

  } catch (error) {
    next(error);
  }
};

/**
 * Extracts structured medical entities from document OCR text using Gemini.
 * POST /api/document/:id/extract (or /api/documents/:id/extract)
 */
exports.extractDocumentEntities = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate ID format
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'INVALID_DOCUMENT_ID', 'Invalid document ID format', 400);
    }

    // Find document
    const doc = await Document.findById(id);
    if (!doc) {
      return sendError(res, 'DOCUMENT_NOT_FOUND', 'Document not found', 404);
    }

    // Pre-check: OCR must be processed first
    if (!doc.ocrRawText || doc.ocrRawText.trim() === '') {
      return sendError(res, 'OCR_NOT_PROCESSED_YET', 'Run /process on this document first before extracting entities', 400);
    }

    // Pre-check: Cached result
    if (doc.extractedEntities !== null && doc.extractedEntities !== undefined) {
      return sendSuccess(res, {
        documentId: doc._id,
        extractedEntities: doc.extractedEntities,
        documentDate: doc.documentDate,
        cached: true
      }, 'Entity extraction returned from cache', 200);
    }

    // Call Gemini entity extraction
    let extractedData;
    try {
      extractedData = await entityExtractionService.extractEntities(doc.ocrRawText);
    } catch (extractErr) {
      console.error(`[Extraction Error] documentId=${id}:`, extractErr.originalError || extractErr.message || extractErr);

      if (extractErr.code === 'EXTRACTION_QUOTA_EXCEEDED') {
        return sendError(res, 'EXTRACTION_QUOTA_EXCEEDED', 'Gemini API rate limit exceeded — please wait a moment and try again', 429);
      }
      if (extractErr.code === 'EXTRACTION_PARSE_FAILED') {
        return sendError(res, 'EXTRACTION_PARSE_FAILED', 'AI returned unexpected format, please retry', 502);
      }
      return sendError(res, 'EXTRACTION_SERVICE_FAILED', 'Entity extraction service failed — please try again', 502);
    }

    const { extractedEntities, rawDocumentDate } = extractedData;

    // Date normalization & fallback
    let documentDate = null;
    if (rawDocumentDate) {
      const parsed = new Date(rawDocumentDate);
      if (!isNaN(parsed.getTime())) {
        documentDate = parsed;
      } else {
        console.warn(`[Extraction Warning] Could not parse documentDate '${rawDocumentDate}', falling back to uploadedAt`);
      }
    }
    if (!documentDate) {
      documentDate = doc.uploadedAt || new Date();
    }

    // Evaluate abnormal lab values using static reference ranges & patient demographics
    if (extractedEntities && Array.isArray(extractedEntities.labValues) && extractedEntities.labValues.length > 0) {
      try {
        let patient = null;
        if (doc.patientId) {
          patient = await Patient.findById(doc.patientId);
        }

        if (!patient) {
          console.warn(`[Abnormal Check Warning] Patient record not found for patientId=${doc.patientId}; setting isAbnormal: null`);
          extractedEntities.labValues = extractedEntities.labValues.map(lv => ({
            ...lv,
            isAbnormal: null,
            note: 'Patient demographic data unavailable for evaluation'
          }));
        } else {
          let patientAge = null;
          if (patient.dateOfBirth) {
            const dob = new Date(patient.dateOfBirth);
            if (!isNaN(dob.getTime())) {
              const today = new Date();
              let calculatedAge = today.getFullYear() - dob.getFullYear();
              const m = today.getMonth() - dob.getMonth();
              if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
                calculatedAge--;
              }
              if (calculatedAge >= 0 && calculatedAge <= 150) {
                patientAge = calculatedAge;
              } else {
                console.warn(`[Abnormal Check Warning] Calculated invalid age ${calculatedAge} from DOB ${patient.dateOfBirth}`);
              }
            } else {
              console.warn(`[Abnormal Check Warning] Invalid dateOfBirth '${patient.dateOfBirth}' for patient ${patient._id}`);
            }
          } else {
            console.warn(`[Abnormal Check Warning] Missing dateOfBirth for patient ${patient._id}`);
          }

          extractedEntities.labValues = checkAbnormalValues(
            extractedEntities.labValues,
            patient.gender,
            patientAge
          );
        }
      } catch (abnormalErr) {
        console.warn(`[Abnormal Check Error] Failed to evaluate abnormal values:`, abnormalErr.message || abnormalErr);
      }
    }

    // Save to DB
    doc.extractedEntities = extractedEntities;
    doc.documentDate = documentDate;
    doc.extractionProcessedAt = new Date();
    await doc.save();

    return sendSuccess(res, {
      documentId: doc._id,
      extractedEntities: doc.extractedEntities,
      documentDate: doc.documentDate,
      cached: false
    }, 'Entity extraction completed', 200);

  } catch (error) {
    next(error);
  }
};

/**
 * Returns patient's documents sorted chronologically by documentDate (oldest first).
 * GET /api/patient/:patientId/documents/timeline
 */
exports.getPatientTimeline = async (req, res, next) => {
  try {
    const { patientId } = req.params;

    // Validate patient ID format
    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      return sendError(res, 'INVALID_PATIENT_ID', 'Invalid patient ID format', 400);
    }

    // Validate patient exists in DB
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return sendError(res, 'PATIENT_NOT_FOUND', 'Patient not found', 404);
    }

    // Query documents with completed extraction
    const docs = await Document.find({
      patientId,
      extractedEntities: { $ne: null }
    });

    // Sort chronologically ascending (oldest first). Null documentDate placed at end
    docs.sort((a, b) => {
      if (!a.documentDate && !b.documentDate) return 0;
      if (!a.documentDate) return 1;
      if (!b.documentDate) return -1;
      return new Date(a.documentDate).getTime() - new Date(b.documentDate).getTime();
    });

    const timeline = docs.map(d => ({
      documentId: d._id,
      documentDate: d.documentDate,
      type: d.type,
      extractedEntities: d.extractedEntities,
      fileUrl: d.fileUrl
    }));

    return sendSuccess(res, {
      patientId: patient._id,
      timeline
    }, 'Timeline retrieved', 200);

  } catch (error) {
    next(error);
  }
};

