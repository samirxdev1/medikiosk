const mongoose = require('mongoose');
const Patient = require('../models/Patient');
const { buildFhirBundle } = require('../services/fhirFormatter');
const { sendSuccess, sendError } = require('../utils/apiResponse');

/**
 * Retrieves a patient's complete clinical record formatted as a FHIR R4 Bundle.
 * GET /api/patient/:id/fhir-record
 */
exports.getPatientFhirRecord = async (req, res, next) => {
  try {
    const patientId = req.params.id || req.params.patientId;

    // Validate patient ID format
    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      return sendError(res, 'INVALID_PATIENT_ID', 'Invalid patient ID format', 400);
    }

    // Check if patient exists
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return sendError(res, 'PATIENT_NOT_FOUND', 'Patient not found', 404);
    }

    // Build FHIR Bundle
    let fhirBundle;
    try {
      fhirBundle = await buildFhirBundle(patientId);
    } catch (bundleErr) {
      if (bundleErr.code === 'PATIENT_NOT_FOUND') {
        return sendError(res, 'PATIENT_NOT_FOUND', 'Patient not found', 404);
      }
      console.error(`[FHIR Error] Failed to generate FHIR bundle for patient ${patientId}:`, bundleErr);
      return sendError(res, 'FHIR_GENERATION_FAILED', 'Failed to generate FHIR record', 500);
    }

    return sendSuccess(res, { fhirBundle }, 'FHIR record retrieved', 200);

  } catch (error) {
    next(error);
  }
};
