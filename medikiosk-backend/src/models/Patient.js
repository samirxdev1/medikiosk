const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  abhaNumber: {
    type: String,
    required: true,
    unique: true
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
