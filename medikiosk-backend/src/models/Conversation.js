const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  visitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Visit'
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient'
  },
  chiefComplaint: {
    type: String,
    default: null
  },
  languageCode: {
    type: String,
    default: 'en'
  },
  messages: [{
    role: { type: String, enum: ['system', 'assistant', 'patient'], default: 'assistant' },
    text: { type: String },
    inputMode: { type: String, enum: ['voice', 'touch', 'text', 'system'], default: 'system' },
    timestamp: { type: Date, default: Date.now }
  }],
  isAyushMode: {
    type: Boolean,
    default: false
  },
  redFlags: [{
    symptom: { type: String },
    flaggedAt: { type: Date, default: Date.now }
  }],
  status: {
    type: String,
    enum: ['in-progress', 'completed'],
    default: 'in-progress'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Conversation', conversationSchema);
