const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  abhaNumber: {
    type: String,
    default: null,
    index: {
      unique: true,
      partialFilterExpression: { abhaNumber: { $type: 'string' } }
    }
  },
  aadhaarNumber: {
    type: String,
    default: null,
    index: {
      unique: true,
      partialFilterExpression: { aadhaarNumber: { $type: 'string' } }
    }
  },
  name: {
    type: String
  },
  gender: {
    type: String
  },
  dateOfBirth: {
    type: String
  },
  mobile: {
    type: String
  },
  abhaAddress: {
    type: String
  },
  consent: {
    status: {
      type: String,
      enum: ['granted', 'denied', 'pending'],
      default: 'pending'
    },
    timestamp: {
      type: Date
    }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Patient', patientSchema);
