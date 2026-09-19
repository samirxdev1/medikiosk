const mongoose = require('mongoose');
const Visit = require('../models/Visit');
const Patient = require('../models/Patient');
const Conversation = require('../models/Conversation');
const Document = require('../models/Document');
const Summary = require('../models/Summary');
const { buildFhirBundle } = require('./fhirFormatter');

/**
 * Retrieves full conversation object for a visit.
 * Returns null if no conversation exists for the visit.
 */
const getConversationRecordByVisitId = async (visitId) => {
  try {
    return await Conversation.findOne({ visitId });
  } catch (err) {
    console.warn(`[Physician Record Warning] Error fetching conversation for visit ${visitId}:`, err.message);
    return null;
  }
};

/**
 * Retrieves document timeline for a patient, sorted chronologically (oldest first).
 */
const getDocumentTimelineData = async (patientId) => {
  try {
    const docs = await Document.find({
      patientId,
      extractedEntities: { $ne: null }
    });

    docs.sort((a, b) => {
      if (!a.documentDate && !b.documentDate) return 0;
      if (!a.documentDate) return 1;
      if (!b.documentDate) return -1;
      return new Date(a.documentDate).getTime() - new Date(b.documentDate).getTime();
    });

    return docs.map(d => ({
      documentId: d._id,
      documentDate: d.documentDate,
      type: d.type,
      extractedEntities: d.extractedEntities,
      fileUrl: d.fileUrl
    }));
  } catch (err) {
    console.warn(`[Physician Record Warning] Error fetching document timeline for patient ${patientId}:`, err.message);
    return [];
  }
};

/**
 * Retrieves summary record for a visit.
 */
const getSummaryRecordByVisitId = async (visitId) => {
  try {
    return await Summary.findOne({ visitId });
  } catch (err) {
    console.warn(`[Physician Record Warning] Error fetching summary for visit ${visitId}:`, err.message);
    return null;
  }
};

/**
 * Composes the complete patient visit record in a single response payload.
 */
const getFullRecordByVisitId = async (visitId) => {
  if (!mongoose.Types.ObjectId.isValid(visitId)) {
    const err = new Error('Invalid visitId format');
    err.code = 'INVALID_ID_FORMAT';
    err.statusCode = 400;
    throw err;
  }

  const visit = await Visit.findById(visitId);
  if (!visit) {
    const err = new Error('Visit not found');
    err.code = 'VISIT_NOT_FOUND';
    err.statusCode = 404;
    throw err;
  }

  const patient = await Patient.findById(visit.patientId);

  // Parallel lookup of sub-parts with graceful error omission
  const [conversation, documents, summary, fhirBundle] = await Promise.all([
    getConversationRecordByVisitId(visit._id),
    getDocumentTimelineData(visit.patientId),
    getSummaryRecordByVisitId(visit._id),
    buildFhirBundle(visit.patientId).catch(err => {
      console.warn(`[Physician Record Warning] Error shaping FHIR bundle for patient ${visit.patientId}:`, err.message);
      return null;
    })
  ]);

  return {
    visit: {
      visitId: visit._id,
      patientId: visit.patientId,
      department: visit.department,
      status: visit.status,
      createdAt: visit.createdAt,
      updatedAt: visit.updatedAt
    },
    patient: patient ? {
      id: patient._id,
      name: patient.name,
      gender: patient.gender,
      dateOfBirth: patient.dateOfBirth,
      abhaNumber: patient.abhaNumber,
      aadhaarNumber: patient.aadhaarNumber,
      mobile: patient.mobile,
      abhaAddress: patient.abhaAddress
    } : null,
    conversation: conversation ? {
      conversationId: conversation._id,
      chiefComplaint: conversation.chiefComplaint,
      status: conversation.status,
      isAyushMode: conversation.isAyushMode,
      redFlags: conversation.redFlags || [],
      messages: conversation.messages || []
    } : null,
    documents: documents || [],
    summary: summary ? {
      summaryId: summary._id,
      structuredSummary: summary.structuredSummary,
      drugAllergyHistory: summary.drugAllergyHistory,
      editedByPhysician: summary.editedByPhysician,
      status: summary.status,
      generatedAt: summary.generatedAt
    } : null,
    fhirBundle
  };
};

module.exports = {
  getConversationRecordByVisitId,
  getDocumentTimelineData,
  getSummaryRecordByVisitId,
  getFullRecordByVisitId
};
