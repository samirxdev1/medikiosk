const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  generateSummary,
  getSummary,
  editSummary,
  confirmSummary
} = require('../controllers/summaryController');

router.use(protect);

router.post('/generate', generateSummary);
router.get('/:id', getSummary);
router.put('/:id/edit', editSummary);
router.post('/:id/confirm', confirmSummary);

module.exports = router;
