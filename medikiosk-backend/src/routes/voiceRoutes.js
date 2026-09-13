const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { transcribe, synthesize } = require('../controllers/voiceController');

router.use(protect);

router.post('/transcribe', transcribe);
router.post('/synthesize', synthesize);

module.exports = router;
