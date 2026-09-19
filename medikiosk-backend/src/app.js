const express = require('express');
const cors = require('cors');
// Route imports (uncomment as routes are built)
const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');
const visitRoutes = require('./routes/visitRoutes');
const documentRoutes = require('./routes/documentRoutes');
const conversationRoutes = require('./routes/conversationRoutes');
const summaryRoutes = require('./routes/summaryRoutes');
const voiceRoutes = require('./routes/voiceRoutes');
const referenceRoutes = require('./routes/referenceRoutes');
const physicianRoutes = require('./routes/physicianRoutes');

// Middleware imports
const errorHandler = require('./middleware/errorHandler');
const { requestLogger, morganLogger } = require('./middleware/logger');

const app = express();

// ─── Core Middleware ────────────────────────────────────────────────────────
app.use(cors());
app.use(requestLogger);
app.use(morganLogger);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/document', documentRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/visit', visitRoutes);
app.use('/api/converse', conversationRoutes);
app.use('/api/summary', summaryRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/physician', physicianRoutes);
app.use('/api', referenceRoutes);

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'MediKiosk API is running' });
});

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
