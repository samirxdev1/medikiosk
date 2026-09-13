const mongoose = require('mongoose');

const summarySchema = new mongoose.Schema({
  visitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Visit'
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient'
  },
  structuredSummary: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  drugAllergyHistory: {
    type: String,
    default: null
  },
  fhirFormatted: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  editedByPhysician: {
    type: Boolean,
    default: false
  },
  generatedAt: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['draft', 'confirmed', 'exported'],
    default: 'draft'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Summary', summarySchema);
