const express = require('express');
const { body, validationResult } = require('express-validator');
const {
  initAbhaAuth,
  verifyAbhaAuth,
  initAadhaarAuth,
  verifyAadhaarAuth,
  updateConsent,
  logout
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { sendError } = require('../utils/apiResponse');

const router = express.Router();

// Middleware to handle validation errors
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 'VALIDATION_ERROR', errors.array()[0].msg, 400);
  }
  next();
};

router.post(
  '/abha/init',
  [
    body('abhaNumber')
      .notEmpty().withMessage('abhaNumber is required')
      .matches(/^\d{2}-\d{4}-\d{4}-\d{4}$/).withMessage('Invalid ABHA number format. Expected format: XX-XXXX-XXXX-XXXX')
  ],
  validate,
  initAbhaAuth
);

router.post(
  '/abha/verify',
  [
    body('txnId').notEmpty().withMessage('txnId is required').isUUID().withMessage('txnId must be a valid UUID'),
    body('otp').notEmpty().withMessage('otp is required').isString().withMessage('otp must be a string')
  ],
  validate,
  verifyAbhaAuth
);

router.post(
  '/aadhaar/init',
  [
    body('aadhaarNumber')
      .notEmpty().withMessage('aadhaarNumber is required')
      .custom((val) => {
        const cleaned = String(val).replace(/\s+/g, '');
        if (!/^\d{12}$/.test(cleaned)) {
          throw new Error('Invalid Aadhaar number format. Expected 12 digits');
        }
        return true;
      })
  ],
  validate,
  initAadhaarAuth
);

router.post(
  '/aadhaar/verify',
  [
    body('txnId').notEmpty().withMessage('txnId is required').isUUID().withMessage('txnId must be a valid UUID'),
    body('otp').notEmpty().withMessage('otp is required').isString().withMessage('otp must be a string')
  ],
  validate,
  verifyAadhaarAuth
);

router.post(
  '/consent',
  protect,
  [
    body('patientId').notEmpty().withMessage('patientId is required').isMongoId().withMessage('Invalid patientId format'),
    body('consentGranted').isBoolean().withMessage('consentGranted must be a boolean')
  ],
  validate,
  updateConsent
);

router.post(
  '/logout',
  protect,
  logout
);

module.exports = router;
