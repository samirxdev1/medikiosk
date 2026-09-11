const jwt = require('jsonwebtoken');
const { sendError } = require('../utils/apiResponse');
const Patient = require('../models/Patient');

const protect = async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
      
      const patient = await Patient.findById(decoded.id);
      if (!patient) {
        return sendError(res, 'UNAUTHORIZED', 'Not authorized, patient not found', 401);
      }
      
      req.patient = patient;
      next();
    } catch (error) {
      console.error(error);
      return sendError(res, 'UNAUTHORIZED', 'Not authorized, token failed', 401);
    }
  }

  if (!token) {
    return sendError(res, 'UNAUTHORIZED', 'Not authorized, no token', 401);
  }
};

module.exports = { protect };
