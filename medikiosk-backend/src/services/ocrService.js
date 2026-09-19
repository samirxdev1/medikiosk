const https = require('https');
const http  = require('http');
const axios = require('axios');
const FormData = require('form-data');
const { SARVAM_API_KEY, SARVAM_VISION_MODEL } = require('../config/sarvam');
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
 * Runs Sarvam AI vision OCR on a document.
 * Downloads the file from Cloudinary, submits to Sarvam AI Document Intelligence API.
 * Returns: { ocrRawText: string }
 * Throws with err.code = 'FILE_FETCH_FAILED' | 'UNSUPPORTED_FILE_TYPE' |
 *                         'OCR_QUOTA_EXCEEDED' | 'OCR_SERVICE_FAILED' | 'OCR_TIMEOUT'
 */
exports.runOCR = async (fileUrl, mimeType, cloudinaryPublicId) => {
  if (!SARVAM_API_KEY) {
    throw Object.assign(new Error('Sarvam API key not initialized — check SARVAM_API_KEY in .env'), { code: 'OCR_SERVICE_FAILED' });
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

  // Step 2 — build concise medical extraction prompt for Sarvam AI
  const prompt = 'All text content extracted from the medical document';

  // Determine appropriate filename from URL
  let filename = 'document.jpg';
  try {
    const urlObj = new URL(fileUrl);
    const base = path.basename(urlObj.pathname);
    if (base && base.length > 3) {
      filename = base;
    }
  } catch (_) {
    const extMap = {
      'image/jpeg': 'prescription.jpg',
      'image/jpg': 'prescription.jpg',
      'image/png': 'lab-report.png',
      'application/pdf': 'discharge-summary.pdf'
    };
    filename = extMap[normalizedMime] || 'document.jpg';
  }

  // Step 3 — submit Sarvam AI extraction job with 45-second timeout wrapper
  const executeSarvamOCR = async () => {
    const form = new FormData();
    form.append('file', fileBuffer, { filename, contentType: normalizedMime });
    form.append('schema', JSON.stringify({
      type: 'object',
      properties: {
        text: { type: 'string', description: prompt }
      }
    }));

    const startRes = await axios.post('https://api.sarvam.ai/doc-ai/v1/job/extract', form, {
      headers: {
        'api-subscription-key': SARVAM_API_KEY,
        ...form.getHeaders()
      }
    });

    const jobId = startRes.data?.job_id;
    if (!jobId) {
      throw new Error('Sarvam AI failed to return a valid job ID');
    }

    // Poll until terminal status
    let status = startRes.data?.status || 'pending';
    let pollAttempts = 0;
    while ((status === 'pending' || status === 'running') && pollAttempts < 30) {
      await new Promise(resolve => setTimeout(resolve, 1500));
      pollAttempts++;
      const statusRes = await axios.get(`https://api.sarvam.ai/doc-ai/v1/job/${jobId}/status`, {
        headers: { 'api-subscription-key': SARVAM_API_KEY }
      });
      status = statusRes.data?.status;
    }

    if (status !== 'completed') {
      throw new Error(`Sarvam AI OCR job did not complete successfully (status: ${status})`);
    }

    // Retrieve results with retry buffer in case storage write lags status update
    let extractedText = '';
    for (let attempt = 0; attempt < 3; attempt++) {
      const resultsRes = await axios.get(`https://api.sarvam.ai/doc-ai/v1/job/${jobId}/results`, {
        headers: { 'api-subscription-key': SARVAM_API_KEY }
      });
      const resultObj = resultsRes.data?.result || {};
      extractedText = resultObj.text || resultObj.raw_text || resultObj.content || '';
      if (extractedText) break;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    return extractedText;
  };

  let ocrRawText;
  try {
    ocrRawText = await withTimeout(executeSarvamOCR(), 45_000);
  } catch (err) {
    if (err.code === 'OCR_TIMEOUT') {
      throw Object.assign(new Error('Sarvam AI OCR request timed out after 45s'), { code: 'OCR_SERVICE_FAILED' });
    }
    const msg = (err.message || '').toLowerCase();
    const status = err.response?.status || err.status || err.statusCode || err.code;

    if (
      status === 429 ||
      msg.includes('quota') ||
      msg.includes('rate limit') ||
      msg.includes('too many requests')
    ) {
      throw Object.assign(new Error('Sarvam AI API rate limit exceeded'), { code: 'OCR_QUOTA_EXCEEDED' });
    }

    if (status === 400 || status === 401 || status === 403 || msg.includes('api key') || msg.includes('unauthorized')) {
      throw Object.assign(new Error('Sarvam AI API auth failure'), { code: 'OCR_SERVICE_FAILED', originalError: err });
    }

    throw Object.assign(new Error(err.message || 'Sarvam AI OCR processing failed'), { code: 'OCR_SERVICE_FAILED', originalError: err });
  }

  // Sanity checks — log warnings but don't reject
  if (ocrRawText.length < 5) {
    console.warn(`[OCR Warning] Very short response (${ocrRawText.length} chars) for ${fileUrl} — image may be blank or unreadable`);
  }
  if (ocrRawText.length > 5000) {
    console.warn(`[OCR Warning] Unusually long response (${ocrRawText.length} chars) for ${fileUrl} — review for possible hallucination`);
  }

  return { ocrRawText };
};

