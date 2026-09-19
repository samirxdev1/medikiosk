const mongoose = require('mongoose');

const physicianSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  staffId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  department: {
    type: String,
    default: 'all',
    trim: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Physician', physicianSchema);
