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
  messages: [{
    sender: { type: String },
    text: { type: String },
    timestamp: { type: Date, default: Date.now }
  }],
  isAyushMode: {
    type: Boolean,
    default: false
  },
  redFlags: [{
    type: String
  }]
}, {
  timestamps: true
});

module.exports = mongoose.model('Conversation', conversationSchema);
