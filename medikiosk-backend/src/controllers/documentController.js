const Document = require('../models/Document');
const { uploadDocument } = require('../services/cloudinaryService');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const mongoose = require('mongoose');

exports.uploadPatientDocument = async (req, res, next) => {
  try {
    const { patientId, documentType } = req.body;
    const file = req.file;

    // Validation
    if (!file) {
      return sendError(res, 'NO_FILE_PROVIDED', 'No file attached to the request', 400);
    }

    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      return sendError(res, 'INVALID_PATIENT_ID', 'Missing or invalid patient ID format', 400);
    }

    const validTypes = ['prescription', 'lab-report', 'discharge-summary'];
    if (!documentType || !validTypes.includes(documentType)) {
      return sendError(res, 'INVALID_DOCUMENT_TYPE', 'Invalid document type', 400);
    }

    // Upload to Cloudinary
    let fileUrl, cloudinaryPublicId, fileName;
    try {
      const result = await uploadDocument(file.buffer, file.originalname, file.mimetype, patientId, documentType);
      fileUrl = result.fileUrl;
      cloudinaryPublicId = result.cloudinaryPublicId;
      fileName = file.originalname; // Or any logic to store filename
    } catch (cloudinaryError) {
      console.error('[Cloudinary Error]', cloudinaryError);
      return sendError(res, 'STORAGE_UPLOAD_FAILED', 'Failed to upload document to storage', 502);
    }

    // Save to MongoDB
    let newDoc;
    try {
      newDoc = await Document.create({
        patientId,
        fileUrl,
        cloudinaryPublicId,
        fileName,
        type: documentType,
        mimeType: file.mimetype,
        fileSize: file.size,
        uploadedAt: new Date()
      });
    } catch (mongoError) {
      console.error('[MongoDB Error] File uploaded to Cloudinary but failed to save in DB', {
        patientId,
        fileUrl,
        cloudinaryPublicId,
        fileName,
        error: mongoError.message
      });
      return sendError(res, 'DB_SAVE_FAILED', 'Document uploaded but failed to save reference', 500);
    }

    return sendSuccess(res, {
      documentId: newDoc._id,
      fileUrl: newDoc.fileUrl,
      fileName: newDoc.fileName,
      type: newDoc.type,
      uploadedAt: newDoc.uploadedAt
    }, 'Document uploaded successfully', 201);

  } catch (error) {
    next(error);
  }
};
