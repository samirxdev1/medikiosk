const express = require('express');
const {
  uploadPatientDocument,
  extractDocumentEntities,
  getPatientTimeline
} = require('../controllers/documentController');
const { processOCR } = require('../controllers/ocrController');
const { handleUpload } = require('../middleware/uploadMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/upload', protect, handleUpload, uploadPatientDocument);
router.post('/:id/process', protect, processOCR);
router.post('/:id/extract', protect, extractDocumentEntities);
router.get('/patient/:patientId/documents/timeline', protect, getPatientTimeline);
router.get('/patient/:patientId/timeline', protect, getPatientTimeline);

module.exports = router;
