const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { protectPhysician } = require('../middleware/physicianAuthMiddleware');
const {
  generateSummary,
  getSummary,
  editSummary,
  confirmSummary
} = require('../controllers/summaryController');

// Patient routes (protected by standard patient auth)
router.post('/generate', protect, generateSummary);
router.get('/:id', protect, getSummary);

// Physician-only routes (protected by physician role auth)
router.put('/:id/edit', protectPhysician, editSummary);
router.post('/:id/confirm', protectPhysician, confirmSummary);

module.exports = router;
