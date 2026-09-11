const mongoose = require('mongoose');
const Document = require('../models/Document');
const { runOCR } = require('../services/ocrService');
const { sendSuccess, sendError } = require('../utils/apiResponse');

exports.processOCR = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate document ID format
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, 'INVALID_DOCUMENT_ID', 'Invalid document ID format', 400);
    }

    // Fetch document from MongoDB
    const doc = await Document.findById(id);
    if (!doc) {
      return sendError(res, 'DOCUMENT_NOT_FOUND', 'Document not found', 404);
    }

    // Return cached result if already processed (avoid re-consuming free-tier quota)
    if (doc.ocrRawText !== null && doc.ocrRawText !== undefined) {
      return sendSuccess(res, {
        documentId: doc._id,
        ocrRawText: doc.ocrRawText,
        ocrProcessedAt: doc.ocrProcessedAt,
        ocrMethod: doc.ocrMethod,
        cached: true
      }, 'OCR result returned from cache');
    }

    // Validate MIME type (defensive — upload already validated, but check here too)
    const supportedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!supportedMimes.includes(doc.mimeType)) {
      return sendError(res, 'UNSUPPORTED_FILE_TYPE', `Unsupported file type: ${doc.mimeType}`, 422);
    }

    // Run Gemini OCR — pass fileUrl, mimeType, and cloudinaryPublicId
    let ocrRawText;
    try {
      const result = await runOCR(doc.fileUrl, doc.mimeType, doc.cloudinaryPublicId);
      ocrRawText = result.ocrRawText;
    } catch (ocrErr) {
      console.error(`[OCR Error] documentId=${id} fileUrl=${doc.fileUrl}`, ocrErr.originalError || ocrErr.message || ocrErr);

      switch (ocrErr.code) {
        case 'FILE_FETCH_FAILED':
          return sendError(res, 'FILE_FETCH_FAILED', 'Failed to fetch document from storage URL — it may be expired or inaccessible', 502);
        case 'UNSUPPORTED_FILE_TYPE':
          return sendError(res, 'UNSUPPORTED_FILE_TYPE', ocrErr.message, 422);
        case 'OCR_QUOTA_EXCEEDED':
          return sendError(res, 'OCR_QUOTA_EXCEEDED', 'Gemini API rate limit exceeded — please wait a moment and try again', 429);
        default:
          return sendError(res, 'OCR_SERVICE_FAILED', 'OCR processing failed — please try again', 502);
      }
    }

    // Persist result to MongoDB
    const ocrProcessedAt = new Date();
    doc.ocrRawText = ocrRawText;
    doc.ocrProcessedAt = ocrProcessedAt;
    doc.ocrMethod = 'gemini-vision';
    await doc.save();

    return sendSuccess(res, {
      documentId: doc._id,
      ocrRawText,
      ocrProcessedAt,
      ocrMethod: 'gemini-vision',
      cached: false
    }, 'OCR processing completed');

  } catch (error) {
    next(error);
  }
};
