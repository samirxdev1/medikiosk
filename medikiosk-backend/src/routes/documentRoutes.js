const express = require('express');
const { uploadPatientDocument } = require('../controllers/documentController');
const { processOCR } = require('../controllers/ocrController');
const { handleUpload } = require('../middleware/uploadMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/upload', protect, handleUpload, uploadPatientDocument);
router.post('/:id/process', protect, processOCR);

module.exports = router;
