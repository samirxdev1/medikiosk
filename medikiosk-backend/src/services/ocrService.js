const https = require('https');
const http  = require('http');
const { geminiModel } = require('../config/gemini');
const cloudinary = require('../config/cloudinary');

// ─── Timeout helper ───────────────────────────────────────────
const withTimeout = (promise, ms) => {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(Object.assign(new Error('OCR_TIMEOUT'), { code: 'OCR_TIMEOUT' })), ms)
  );
  return Promise.race([promise, timeout]);
};

// ─── File fetcher — downloads Cloudinary URL to Buffer ───────
const fetchFileAsBuffer = (url) => {
  return new Promise((resolve, reject) => {
    const transport = url.startsWith('https') ? https : http;
    const req = transport.get(url, (res) => {
      if (res.statusCode >= 400) {
        return reject(Object.assign(
          new Error(`Failed to fetch file: HTTP ${res.statusCode}`),
          { code: 'FILE_FETCH_FAILED' }
        ));
      }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.on('error', err => reject(Object.assign(err, { code: 'FILE_FETCH_FAILED' })));
    req.setTimeout(15_000, () => {
      req.destroy();
      reject(Object.assign(new Error('Timeout fetching file from Cloudinary'), { code: 'FILE_FETCH_FAILED' }));
    });
  });
};

// ─── Supported MIME types ─────────────────────────────────────
const SUPPORTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];

/**
 * Runs Gemini multimodal vision on a document.
 * Downloads the file from Cloudinary, sends as inline base64 data to Gemini.
 * Returns: { ocrRawText: string }
 * Throws with err.code = 'FILE_FETCH_FAILED' | 'UNSUPPORTED_FILE_TYPE' |
 *                         'OCR_QUOTA_EXCEEDED' | 'OCR_SERVICE_FAILED' | 'OCR_TIMEOUT'
 */
exports.runOCR = async (fileUrl, mimeType, cloudinaryPublicId) => {
  if (!geminiModel) {
    throw Object.assign(new Error('Gemini client not initialized — check GEMINI_API_KEY in .env'), { code: 'OCR_SERVICE_FAILED' });
  }

  // Validate MIME type before spending network bandwidth
  const normalizedMime = mimeType || 'image/jpeg';
  if (!SUPPORTED_MIME_TYPES.includes(normalizedMime)) {
    throw Object.assign(new Error(`Unsupported file type: ${normalizedMime}`), { code: 'UNSUPPORTED_FILE_TYPE' });
  }

  // Step 1 — fetch file from Cloudinary as buffer (with signed private URL fallback for restricted PDFs)
  let fileBuffer;
  try {
    fileBuffer = await fetchFileAsBuffer(fileUrl);
  } catch (err) {
    if (err.message && err.message.includes('HTTP 401') && cloudinaryPublicId) {
      try {
        const ext = normalizedMime === 'application/pdf' ? 'pdf' : undefined;
        const privateUrl = cloudinary.utils.private_download_url(cloudinaryPublicId, ext, {
          resource_type: 'image',
          type: 'upload'
        });
        fileBuffer = await fetchFileAsBuffer(privateUrl);
      } catch (fallbackErr) {
        throw err;
      }
    } else {
      // Re-throw as-is (already tagged with FILE_FETCH_FAILED)
      throw err;
    }
  }

  // Step 2 — convert to base64 inline data
  const base64Data = fileBuffer.toString('base64');

  // Step 3 — build multimodal Gemini prompt
  // Context-aware medical prompt improves handwriting recognition vs raw character OCR.
  const prompt = `This is a medical document (possibly a handwritten doctor's prescription, lab report, or discharge summary). Extract ALL visible text exactly as written, preserving the original structure as much as possible. If handwriting is unclear, make your best clinical judgment based on context (e.g., common drug names, standard medical abbreviations) but do not fabricate information that isn't reasonably inferable. Return ONLY the extracted text, no additional commentary.`;

  const imagePart = {
    inlineData: {
      data: base64Data,
      mimeType: normalizedMime,
    },
  };

  // Step 4 — call Gemini with 45-second timeout
  let result;
  try {
    result = await withTimeout(
      geminiModel.generateContent([prompt, imagePart]),
      45_000
    );
  } catch (err) {
    if (err.code === 'OCR_TIMEOUT') {
      throw Object.assign(new Error('Gemini OCR request timed out after 45s'), { code: 'OCR_SERVICE_FAILED' });
    }
    // Detect rate-limit / quota errors from Gemini SDK
    const msg = (err.message || '').toLowerCase();
    const status = err.status || err.statusCode || err.code;
    if (
      status === 429 ||
      msg.includes('quota') ||
      msg.includes('rate limit') ||
      msg.includes('resource_exhausted')
    ) {
      throw Object.assign(new Error('Gemini API rate limit exceeded'), { code: 'OCR_QUOTA_EXCEEDED' });
    }
    // Invalid key / auth failure
    if (status === 400 || status === 401 || status === 403 || msg.includes('api key')) {
      throw Object.assign(new Error('Gemini API auth failure'), { code: 'OCR_SERVICE_FAILED', originalError: err });
    }
    throw Object.assign(new Error(err.message || 'Gemini API call failed'), { code: 'OCR_SERVICE_FAILED', originalError: err });
  }

  // Step 5 — extract text from response
  const ocrRawText = result.response.text() || '';

  // Sanity checks — log warnings but don't reject
  if (ocrRawText.length < 5) {
    console.warn(`[OCR Warning] Very short response (${ocrRawText.length} chars) for ${fileUrl} — image may be blank or unreadable`);
  }
  if (ocrRawText.length > 5000) {
    console.warn(`[OCR Warning] Unusually long response (${ocrRawText.length} chars) for ${fileUrl} — review for possible hallucination`);
  }

  return { ocrRawText };
};
