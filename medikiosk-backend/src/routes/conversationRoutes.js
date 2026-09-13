const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  startConversation,
  nextQuestion,
  getConversation,
  completeConversation
} = require('../controllers/conversationController');

router.use(protect);

router.post('/start', startConversation);
router.post('/next', nextQuestion);
router.get('/:id', getConversation);
router.put('/:id/complete', completeConversation);

module.exports = router;
