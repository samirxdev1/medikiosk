const express = require('express');
const { getPatientTimeline } = require('../controllers/documentController');
const {
  getPatientFhirRecord,
  getPatientHistory,
  getPatientDocuments,
  registerNewPatient
} = require('../controllers/patientController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/patient/register-new (unprotected)
router.post('/register-new', registerNewPatient);

// GET /api/patient/:id/fhir-record
router.get('/:id/fhir-record', protect, getPatientFhirRecord);
router.get('/:patientId/fhir-record', protect, getPatientFhirRecord);

// GET /api/patient/:patientId/documents/timeline
router.get('/:patientId/documents/timeline', protect, getPatientTimeline);
router.get('/:patientId/timeline', protect, getPatientTimeline);

// GET /api/patient/:id/history
router.get('/:id/history', protect, getPatientHistory);

// GET /api/patient/:id/documents
router.get('/:id/documents', protect, getPatientDocuments);

module.exports = router;
