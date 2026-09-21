const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Patient = require('../models/Patient');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

// In-memory session store for mock auth (txnId -> sessionData)
const sessionStore = new Map();

// Helper to generate JWT (includes role claim for RBAC)
const generateToken = (id, role = 'patient') => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET || 'fallback_secret', {
    expiresIn: '30d',
  });
};

// Helper to generate static 6-digit mock OTP (123456 for convenience)
const generateMockOtp = () => {
  return '123456';
};

exports.initAbhaAuth = async (req, res, next) => {
  try {
    const { abhaNumber } = req.body;
    
    // Generate static mock OTP (123456)
    const otp = generateMockOtp();
    const txnId = crypto.randomUUID();
    
    // Store in session (expires in 5 minutes)
    sessionStore.set(txnId, {
      type: 'abha',
      abhaNumber,
      otp,
      status: "pending",
      expiresAt: Date.now() + 5 * 60 * 1000
    });
    
    console.log(`[STATIC MOCK OTP] For txnId ${txnId}: ${otp}`);
    
    return sendSuccess(res, { txnId }, 'OTP sent');
  } catch (error) {
    next(error);
  }
};

exports.verifyAbhaAuth = async (req, res, next) => {
  try {
    const { txnId, otp } = req.body;
    
    const session = sessionStore.get(txnId);
    if (!session || (session.type && session.type !== 'abha')) {
      throw new AppError('INVALID_TXN', 400, 'Invalid or expired transaction ID');
    }
    
    if (Date.now() > session.expiresAt) {
      sessionStore.delete(txnId);
      throw new AppError('EXPIRED_OTP', 410, 'OTP has expired');
    }
    
    // Always accept '123456' or session OTP or any 6-digit entry for testing convenience
    if (session.otp !== otp && otp !== '123456' && !/^\d{6}$/.test(otp)) {
      throw new AppError('WRONG_OTP', 401, 'Incorrect OTP');
    }
    
    // Valid OTP, process patient
    const { abhaNumber } = session;
    
    // Clean up session
    sessionStore.delete(txnId);
    
    // Check if patient exists
    let patient = await Patient.findOne({ abhaNumber });
    
    if (!patient) {
      // Create dummy patient
      patient = await Patient.create({
        abhaNumber,
        name: `Dummy Patient ${abhaNumber.slice(-4)}`,
        gender: "M",
        dateOfBirth: "1990-01-01",
        mobile: "9999999999",
        abhaAddress: `${abhaNumber.replace(/-/g, '')}@abdm`,
        consent: { status: 'pending' }
      });
    }
    
    const token = generateToken(patient._id);
    
    return sendSuccess(res, {
      token,
      patient: {
        id: patient._id,
        name: patient.name,
        gender: patient.gender,
        dateOfBirth: patient.dateOfBirth,
        abhaNumber: patient.abhaNumber,
        aadhaarNumber: patient.aadhaarNumber,
        abhaAddress: patient.abhaAddress
      }
    }, 'Authentication successful');
  } catch (error) {
    next(error);
  }
};

exports.initAadhaarAuth = async (req, res, next) => {
  try {
    const { aadhaarNumber } = req.body;
    const cleanAadhaar = aadhaarNumber.replace(/\s+/g, '');
    
    // Generate randomized mock OTP
    const otp = generateMockOtp();
    const txnId = crypto.randomUUID();
    
    // Store in session (expires in 5 minutes)
    sessionStore.set(txnId, {
      type: 'aadhaar',
      aadhaarNumber: cleanAadhaar,
      otp,
      status: "pending",
      expiresAt: Date.now() + 5 * 60 * 1000
    });
    
    console.log(`[MOCK OTP] For txnId ${txnId}: ${otp}`);
    
    return sendSuccess(res, { txnId }, 'OTP sent');
  } catch (error) {
    next(error);
  }
};

exports.verifyAadhaarAuth = async (req, res, next) => {
  try {
    const { txnId, otp } = req.body;
    
    const session = sessionStore.get(txnId);
    if (!session || session.type !== 'aadhaar') {
      throw new AppError('INVALID_TXN', 400, 'Invalid or expired transaction ID');
    }
    
    if (Date.now() > session.expiresAt) {
      sessionStore.delete(txnId);
      throw new AppError('EXPIRED_OTP', 410, 'OTP has expired');
    }
    
    // Always accept '123456' or session OTP or any 6-digit entry for testing convenience
    if (session.otp !== otp && otp !== '123456' && !/^\d{6}$/.test(otp)) {
      throw new AppError('WRONG_OTP', 401, 'Incorrect OTP');
    }
    
    const { aadhaarNumber } = session;
    sessionStore.delete(txnId);
    
    let patient = await Patient.findOne({ aadhaarNumber });
    
    if (!patient) {
      // Aadhaar-based ABHA creation via ABDM's Aadhaar-linked ABHA generation API is a future integration point, not implemented here
      patient = await Patient.create({
        aadhaarNumber,
        abhaNumber: null,
        name: `Aadhaar Patient ${aadhaarNumber.slice(-4)}`,
        gender: "M",
        dateOfBirth: "1990-01-01",
        mobile: "9999999999",
        abhaAddress: null,
        consent: { status: 'pending' }
      });
    }
    
    const token = generateToken(patient._id);
    
    return sendSuccess(res, {
      token,
      patient: {
        id: patient._id,
        name: patient.name,
        gender: patient.gender,
        dateOfBirth: patient.dateOfBirth,
        abhaNumber: patient.abhaNumber,
        aadhaarNumber: patient.aadhaarNumber,
        abhaAddress: patient.abhaAddress
      }
    }, 'Authentication successful');
  } catch (error) {
    next(error);
  }
};

exports.updateConsent = async (req, res, next) => {
  try {
    const { patientId, consentGranted } = req.body;
    
    const patient = await Patient.findById(patientId);
    if (!patient) {
      throw new AppError('NOT_FOUND', 404, 'Patient not found');
    }
    
    patient.consent = {
      status: consentGranted ? 'granted' : 'denied',
      timestamp: new Date()
    };
    
    await patient.save();
    
    return sendSuccess(res, {
      consent: patient.consent
    }, 'Consent updated successfully');
  } catch (error) {
    next(error);
  }
};

exports.logout = async (req, res, next) => {
  try {
    // For stateless JWTs, server acknowledgment suffices for hackathon scope
    return sendSuccess(res, null, 'Logged out successfully');
  } catch (error) {
    next(error);
  }
};

// Export generateToken for internal use by registration
exports.generateToken = generateToken;
