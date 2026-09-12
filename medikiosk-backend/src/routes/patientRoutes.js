const express = require('express');
const { getPatientTimeline } = require('../controllers/documentController');
const { getPatientFhirRecord } = require('../controllers/patientController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/patient/:id/fhir-record
router.get('/:id/fhir-record', protect, getPatientFhirRecord);
router.get('/:patientId/fhir-record', protect, getPatientFhirRecord);

// GET /api/patient/:patientId/documents/timeline
router.get('/:patientId/documents/timeline', protect, getPatientTimeline);
router.get('/:patientId/timeline', protect, getPatientTimeline);

module.exports = router;
