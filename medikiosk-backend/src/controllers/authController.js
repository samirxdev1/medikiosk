const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const Patient = require('../models/Patient');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

// In-memory session store for mock ABHA auth (txnId -> sessionData)
const sessionStore = new Map();

// Helper to generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', {
    expiresIn: '30d',
  });
};

exports.initAbhaAuth = async (req, res, next) => {
  try {
    const { abhaNumber } = req.body;
    
    // Generate mock OTP
    const otp = "123456";
    const txnId = crypto.randomUUID();
    
    // Store in session (expires in 5 minutes)
    sessionStore.set(txnId, {
      abhaNumber,
      otp,
      status: "pending",
      expiresAt: Date.now() + 5 * 60 * 1000
    });
    
    console.log(`Mock OTP for ${abhaNumber} is ${otp}. TxnId: ${txnId}`);
    
    return sendSuccess(res, { txnId }, 'OTP sent');
  } catch (error) {
    next(error);
  }
};

exports.verifyAbhaAuth = async (req, res, next) => {
  try {
    const { txnId, otp } = req.body;
    
    const session = sessionStore.get(txnId);
    if (!session) {
      throw new AppError('INVALID_TXN', 400, 'Invalid or expired transaction ID');
    }
    
    if (Date.now() > session.expiresAt) {
      sessionStore.delete(txnId);
      throw new AppError('EXPIRED_OTP', 410, 'OTP has expired');
    }
    
    if (session.otp !== otp) {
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
    
    // If we only expect the patient to update their own consent, uncomment below
    // if (req.patient && req.patient._id.toString() !== patientId) {
    //    return sendError(res, 'FORBIDDEN', 'Not authorized to update this consent', 403);
    // }
    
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
