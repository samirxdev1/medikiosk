const mongoose = require('mongoose');
const Visit = require('../models/Visit');
const Patient = require('../models/Patient');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');
const { ALLOWED_DEPARTMENTS } = require('../utils/constants');

/**
 * Starts a new visit session.
 * POST /api/visit/start
 */
exports.startVisit = async (req, res, next) => {
  try {
    const { patientId, department } = req.body;

    if (!patientId || !department) {
      throw new AppError('MISSING_REQUIRED_FIELD', 400, 'Patient ID and department are required');
    }

    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid patient ID format');
    }

    if (!ALLOWED_DEPARTMENTS.includes(department)) {
      throw new AppError('INVALID_DEPARTMENT', 400, 'Invalid department provided');
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw new AppError('PATIENT_NOT_FOUND', 404, 'Patient not found');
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
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid visit ID format');
    }

    const visit = await Visit.findById(visitId).lean();
    if (!visit) {
      throw new AppError('VISIT_NOT_FOUND', 404, 'Visit not found');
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
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid visit ID format');
    }

    const visit = await Visit.findById(visitId);
    if (!visit) {
      throw new AppError('VISIT_NOT_FOUND', 404, 'Visit not found');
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
