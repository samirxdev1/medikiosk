const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  fileUrl: {
    type: String,
    required: true
  },
  cloudinaryPublicId: {
    type: String
  },
  fileName: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['prescription', 'lab-report', 'discharge-summary'],
    required: true
  },
  mimeType: {
    type: String
  },
  fileSize: {
    type: Number
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  ocrRawText: {
    type: String,
    default: null
  },
  ocrProcessedAt: {
    type: Date,
    default: null
  },
  ocrMethod: {
    type: String,
    default: null   // 'gemini-vision' once processed
  },
  extractedEntities: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  documentDate: {
    type: Date,
    default: null
  },
  extractionProcessedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Document', documentSchema);
