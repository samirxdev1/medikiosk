const jwt = require('jsonwebtoken');
const { sendError } = require('../utils/apiResponse');
const Physician = require('../models/Physician');

const protectPhysician = async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
      
      // Role enforcement check: must have role === 'physician'
      if (!decoded || decoded.role !== 'physician') {
        return sendError(res, 'FORBIDDEN_NOT_PHYSICIAN', 'Access forbidden: Physician role required', 403);
      }

      const physician = await Physician.findById(decoded.id);
      if (!physician) {
        return sendError(res, 'UNAUTHORIZED', 'Not authorized, physician account not found', 401);
      }
      
      req.physician = physician;
      return next();
    } catch (error) {
      return sendError(res, 'UNAUTHORIZED', 'Not authorized, token failed', 401);
    }
  }

  if (!token) {
    return sendError(res, 'UNAUTHORIZED', 'Not authorized, no token', 401);
  }
};

module.exports = { protectPhysician };
