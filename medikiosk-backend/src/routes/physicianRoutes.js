const express = require('express');
const router = express.Router();
const { protectPhysician } = require('../middleware/physicianAuthMiddleware');
const {
  seedDemoAccount,
  login,
  getQueue,
  getFullRecord
} = require('../controllers/physicianController');

// Public physician routes (no auth required)
router.post('/seed-demo-account', seedDemoAccount);
router.post('/login', login);

// Protected physician routes (requires physician role JWT)
router.get('/queue', protectPhysician, getQueue);
router.get('/visit/:visitId/full-record', protectPhysician, getFullRecord);

module.exports = router;
