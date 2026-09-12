const express = require('express');
const { startVisit, getVisit, completeVisit } = require('../controllers/visitController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/visit/start
router.post('/start', protect, startVisit);

// GET /api/visit/:id
router.get('/:id', protect, getVisit);

// PUT /api/visit/:id/complete
router.put('/:id/complete', protect, completeVisit);

module.exports = router;
