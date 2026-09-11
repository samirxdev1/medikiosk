const express = require('express');
const { getPatientTimeline } = require('../controllers/documentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/patient/:patientId/documents/timeline
router.get('/:patientId/documents/timeline', protect, getPatientTimeline);
router.get('/:patientId/timeline', protect, getPatientTimeline);

module.exports = router;
