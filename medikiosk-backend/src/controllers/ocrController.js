const mongoose = require('mongoose');
const Document = require('../models/Document');
const { runOCR } = require('../services/ocrService');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

exports.processOCR = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate document ID format
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('INVALID_DOCUMENT_ID', 400, 'Invalid document ID format');
    }

    // Fetch document from MongoDB
    const doc = await Document.findById(id);
    if (!doc) {
      throw new AppError('DOCUMENT_NOT_FOUND', 404, 'Document not found');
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
      throw new AppError('UNSUPPORTED_FILE_TYPE', 422, `Unsupported file type: ${doc.mimeType}`);
    }

    // Run Sarvam AI OCR — pass fileUrl, mimeType, and cloudinaryPublicId
    let ocrRawText;
    try {
      const result = await runOCR(doc.fileUrl, doc.mimeType, doc.cloudinaryPublicId);
      ocrRawText = result.ocrRawText;
    } catch (ocrErr) {
      console.error(`[OCR Error] documentId=${id} fileUrl=${doc.fileUrl}`, ocrErr.originalError || ocrErr.message || ocrErr);

      switch (ocrErr.code) {
        case 'FILE_FETCH_FAILED':
          throw new AppError('FILE_FETCH_FAILED', 502, 'Failed to fetch document from storage URL — it may be expired or inaccessible');
        case 'UNSUPPORTED_FILE_TYPE':
          throw new AppError('UNSUPPORTED_FILE_TYPE', 422, ocrErr.message);
        case 'OCR_QUOTA_EXCEEDED':
          throw new AppError('OCR_QUOTA_EXCEEDED', 429, 'Sarvam AI API rate limit exceeded — please wait a moment and try again');
        default:
          throw new AppError('OCR_SERVICE_FAILED', 502, 'OCR processing failed — please try again');
      }
    }

    // Persist result to MongoDB
    const ocrProcessedAt = new Date();
    doc.ocrRawText = ocrRawText;
    doc.ocrProcessedAt = ocrProcessedAt;
    doc.ocrMethod = 'sarvam-vision-v1';
    await doc.save();

    return sendSuccess(res, {
      documentId: doc._id,
      ocrRawText,
      ocrProcessedAt,
      ocrMethod: 'sarvam-vision-v1',
      cached: false
    }, 'OCR processing completed');

  } catch (error) {
    next(error);
  }
};
