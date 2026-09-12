const express = require('express');
const router = express.Router();
const referenceController = require('../controllers/referenceController');

router.get('/languages', referenceController.getLanguages);
router.get('/departments', referenceController.getDepartments);

module.exports = router;
