const mongoose = require('mongoose');
const Visit = require('../models/Visit');
const Patient = require('../models/Patient');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { ALLOWED_DEPARTMENTS } = require('../utils/constants');

/**
 * Starts a new visit session.
 * POST /api/visit/start
 */
exports.startVisit = async (req, res, next) => {
  try {
    const { patientId, department } = req.body;

    if (!patientId || !department) {
      return sendError(res, 'MISSING_REQUIRED_FIELD', 'Patient ID and department are required', 400);
    }

    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      return sendError(res, 'INVALID_ID_FORMAT', 'Invalid patient ID format', 400);
    }

    if (!ALLOWED_DEPARTMENTS.includes(department)) {
      return sendError(res, 'INVALID_DEPARTMENT', 'Invalid department provided', 400);
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return sendError(res, 'PATIENT_NOT_FOUND', 'Patient not found', 404);
    }

    const newVisit = new Visit({
      patientId,
      department,
      status: 'in-progress'
    });

    await newVisit.save();

    return sendSuccess(res, {
      visitId: newVisit._id,
      patientId: newVisit.patientId,
      department: newVisit.department,
      status: newVisit.status,
      startedAt: newVisit.createdAt
    }, 'Visit started', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Retrieves a visit by ID.
 * GET /api/visit/:id
 */
exports.getVisit = async (req, res, next) => {
  try {
    const visitId = req.params.id;

    if (!visitId || !mongoose.Types.ObjectId.isValid(visitId)) {
      return sendError(res, 'INVALID_ID_FORMAT', 'Invalid visit ID format', 400);
    }

    const visit = await Visit.findById(visitId).lean();
    if (!visit) {
      return sendError(res, 'VISIT_NOT_FOUND', 'Visit not found', 404);
    }

    return sendSuccess(res, {
      visitId: visit._id,
      patientId: visit.patientId,
      department: visit.department,
      status: visit.status,
      startedAt: visit.createdAt,
      completedAt: visit.status === 'completed' ? visit.updatedAt : null
    }, 'Visit status retrieved', 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Marks a visit as completed.
 * PUT /api/visit/:id/complete
 */
exports.completeVisit = async (req, res, next) => {
  try {
    const visitId = req.params.id;

    if (!visitId || !mongoose.Types.ObjectId.isValid(visitId)) {
      return sendError(res, 'INVALID_ID_FORMAT', 'Invalid visit ID format', 400);
    }

    const visit = await Visit.findById(visitId);
    if (!visit) {
      return sendError(res, 'VISIT_NOT_FOUND', 'Visit not found', 404);
    }

    if (visit.status === 'completed') {
      return sendSuccess(res, {
        visitId: visit._id,
        status: 'completed',
        completedAt: visit.updatedAt
      }, 'Visit already marked complete', 200);
    }

    visit.status = 'completed';
    await visit.save();

    return sendSuccess(res, {
      visitId: visit._id,
      status: 'completed',
      completedAt: visit.updatedAt
    }, 'Visit marked as completed', 200);
  } catch (error) {
    next(error);
  }
};
