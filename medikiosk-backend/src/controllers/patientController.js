const mongoose = require('mongoose');
const Patient = require('../models/Patient');
const Visit = require('../models/Visit');
const Summary = require('../models/Summary');
const Document = require('../models/Document');
const { buildFhirBundle } = require('../services/fhirFormatter');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

/**
 * Retrieves a patient's complete clinical record formatted as a FHIR R4 Bundle.
 * GET /api/patient/:id/fhir-record
 */
exports.getPatientFhirRecord = async (req, res, next) => {
  try {
    const patientId = req.params.id || req.params.patientId;

    // Validate patient ID format
    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      throw new AppError('INVALID_PATIENT_ID', 400, 'Invalid patient ID format');
    }

    // Check if patient exists
    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw new AppError('PATIENT_NOT_FOUND', 404, 'Patient not found');
    }

    // Build FHIR Bundle
    let fhirBundle;
    try {
      fhirBundle = await buildFhirBundle(patientId);
    } catch (bundleErr) {
      if (bundleErr.code === 'PATIENT_NOT_FOUND') {
        throw new AppError('PATIENT_NOT_FOUND', 404, 'Patient not found');
      }
      console.error(`[FHIR Error] Failed to generate FHIR bundle for patient ${patientId}:`, bundleErr);
      throw new AppError('FHIR_GENERATION_FAILED', 500, 'Failed to generate FHIR record');
    }

    return sendSuccess(res, { fhirBundle }, 'FHIR record retrieved', 200);

  } catch (error) {
    next(error);
  }
};

/**
 * Retrieves a patient's visit history along with summary previews.
 * GET /api/patient/:id/history
 */
exports.getPatientHistory = async (req, res, next) => {
  try {
    const patientId = req.params.id;

    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid patient ID format');
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw new AppError('PATIENT_NOT_FOUND', 404, 'Patient not found');
    }

    const visits = await Visit.find({ patientId }).sort({ createdAt: -1 }).lean();
    
    // For each Visit, fetch the associated Summary record if one exists
    const visitsWithSummary = await Promise.all(visits.map(async (visit) => {
      const summary = await Summary.findOne({ visitId: visit._id }).lean();
      
      let summaryPreview = null;
      if (summary) {
        summaryPreview = {
          chiefComplaint: summary.structuredSummary?.chiefComplaint || null,
          status: summary.status
        };
      }
      
      return {
        visitId: visit._id,
        department: visit.department,
        status: visit.status,
        startedAt: visit.createdAt,
        completedAt: visit.status === 'completed' ? visit.updatedAt : null,
        summaryPreview
      };
    }));

    return sendSuccess(res, { patientId, visits: visitsWithSummary }, 'Visit history retrieved', 200);

  } catch (error) {
    next(error);
  }
};

/**
 * Retrieves a lightweight listing of a patient's documents.
 * GET /api/patient/:id/documents
 */
exports.getPatientDocuments = async (req, res, next) => {
  try {
    const patientId = req.params.id;

    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid patient ID format');
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw new AppError('PATIENT_NOT_FOUND', 404, 'Patient not found');
    }

    const documents = await Document.find({ patientId })
      .select('fileName type documentDate uploadedAt ocrProcessedAt extractionProcessedAt')
      .sort({ uploadedAt: -1 })
      .lean();
      
    const formattedDocs = documents.map(doc => ({
      documentId: doc._id,
      fileName: doc.fileName,
      type: doc.type,
      documentDate: doc.documentDate,
      uploadedAt: doc.uploadedAt,
      ocrProcessedAt: doc.ocrProcessedAt,
      extractionProcessedAt: doc.extractionProcessedAt
    }));

    return sendSuccess(res, { patientId, documents: formattedDocs }, 'Document list retrieved', 200);

  } catch (error) {
    next(error);
  }
};
