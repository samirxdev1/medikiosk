const express = require('express');
const router = express.Router();
const { transcribe, synthesize } = require('../controllers/voiceController');

// Voice synthesis and transcription for patient kiosk (accessible pre & post login)
router.post('/transcribe', transcribe);
router.post('/synthesize', synthesize);

module.exports = router;
