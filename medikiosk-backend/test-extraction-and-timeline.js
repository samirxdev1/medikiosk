require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const Patient = require('./src/models/Patient');
const Document = require('./src/models/Document');
const entityExtractionService = require('./src/services/entityExtractionService');

const PORT = 9995;

function req(method, urlPath, { body, token, contentType } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers = {
      ...(contentType ? { 'Content-Type': contentType } : {}),
      ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : { 'Content-Length': 0 }),
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    };
    const r = http.request({ hostname: 'localhost', port: PORT, path: urlPath, method, headers }, (res) => {
      let raw = '';
      res.on('data', d => raw += d);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    r.on('error', reject);
    if (payload) r.write(payload);
    r.end();
  });
}

async function runTests() {
  await connectDB();
  const server = http.createServer(app);
  await new Promise(r => server.listen(PORT, r));
  console.log(`\n🚀 Test server started on port ${PORT}`);

  const results = [];
  function record(num, name, passed, details = '') {
    results.push({ num, name, passed, details });
    console.log(`  ${passed ? '✅' : '❌'} Case ${num}: ${name} ${details}`);
  }

  try {
    // 0. Setup: Auth & create test patient
    const randomSuffix = () => Math.floor(1000 + Math.random() * 9000);
    const abhaNumber = `91-0000-${randomSuffix()}-${randomSuffix()}`;
    const initRes = await req('POST', '/api/auth/abha/init', {
      body: { abhaNumber },
      contentType: 'application/json'
    });
    const { txnId } = initRes.body.data;
    const verifyRes = await req('POST', '/api/auth/abha/verify', {
      body: { txnId, otp: '123456' },
      contentType: 'application/json'
    });
    const token = verifyRes.body.data.token;
    const patientId = verifyRes.body.data.patient.id;

    console.log(`Authenticated test patient ID: ${patientId}\n--- Starting 12 Test Cases ---`);

    // Case 1: Happy path — /extract with clear diagnosis, meds, dates
    const happyDoc = await Document.create({
      patientId,
      fileUrl: 'https://res.cloudinary.com/dummy/prescription1.jpg',
      fileName: 'prescription1.jpg',
      type: 'prescription',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      ocrRawText: `City Hospital
Date: 2026-08-15
Doctor: Dr. Ramesh Sharma
Diagnosis: Acute Bronchitis and Viral Fever
Rx:
1. Tab Paracetamol 650mg - TID - 5 days
2. Tab Azithromycin 500mg - OD - 3 days
Follow up in 5 days if fever persists.`,
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });

    const res1 = await req('POST', `/api/document/${happyDoc._id}/extract`, { token });
    const c1Pass = res1.status === 200 &&
      res1.body.success === true &&
      Array.isArray(res1.body.data?.extractedEntities?.diagnoses) &&
      res1.body.data.extractedEntities.diagnoses.length > 0 &&
      Array.isArray(res1.body.data?.extractedEntities?.medications) &&
      res1.body.data.extractedEntities.medications.length > 0 &&
      res1.body.data?.cached === false;
    record(1, 'Happy path /extract with clear entities', c1Pass, `HTTP ${res1.status}, diagnoses: ${JSON.stringify(res1.body.data?.extractedEntities?.diagnoses)}`);

    // Case 2: Cached result test — call /extract again on same document
    const res2 = await req('POST', `/api/document/${happyDoc._id}/extract`, { token });
    const c2Pass = res2.status === 200 && res2.body.data?.cached === true;
    record(2, 'Cached result test (cached: true)', c2Pass, `HTTP ${res2.status}, cached=${res2.body.data?.cached}`);

    // Case 3: /extract on a document where OCR hasn't been run yet
    const unprocDoc = await Document.create({
      patientId,
      fileUrl: 'https://res.cloudinary.com/dummy/unproc.jpg',
      fileName: 'unproc.jpg',
      type: 'prescription',
      mimeType: 'image/jpeg',
      fileSize: 500,
      ocrRawText: null
    });
    const res3 = await req('POST', `/api/document/${unprocDoc._id}/extract`, { token });
    const c3Pass = res3.status === 400 && res3.body.error === 'OCR_NOT_PROCESSED_YET';
    record(3, 'OCR not yet processed -> expect 400', c3Pass, `HTTP ${res3.status}, error=${res3.body.error}`);

    // Case 4: Invalid document ID -> expect 400 INVALID_DOCUMENT_ID
    const res4 = await req('POST', '/api/document/not-a-valid-id/extract', { token });
    const c4Pass = res4.status === 400 && res4.body.error === 'INVALID_DOCUMENT_ID';
    record(4, 'Invalid document ID -> expect 400', c4Pass, `HTTP ${res4.status}, error=${res4.body.error}`);

    // Case 5: Non-existent document ID -> expect 404 DOCUMENT_NOT_FOUND
    const fakeDocId = new mongoose.Types.ObjectId();
    const res5 = await req('POST', `/api/document/${fakeDocId}/extract`, { token });
    const c5Pass = res5.status === 404 && res5.body.error === 'DOCUMENT_NOT_FOUND';
    record(5, 'Non-existent document ID -> expect 404', c5Pass, `HTTP ${res5.status}, error=${res5.body.error}`);

    // Case 6: OCR text with no clear date mentioned -> verify fallback to uploadedAt
    const uploadedPastDate = new Date('2026-05-10T10:00:00Z');
    const noDateDoc = await Document.create({
      patientId,
      fileUrl: 'https://res.cloudinary.com/dummy/nodate.jpg',
      fileName: 'nodate.jpg',
      type: 'prescription',
      mimeType: 'image/jpeg',
      fileSize: 500,
      uploadedAt: uploadedPastDate,
      ocrRawText: `Patient complains of mild skin rash.
Prescribed Cetirizine 10mg once daily at night.
No clinic date specified.`,
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });
    const res6 = await req('POST', `/api/document/${noDateDoc._id}/extract`, { token });
    const returnedDate = new Date(res6.body.data?.documentDate);
    const c6Pass = res6.status === 200 &&
      Math.abs(returnedDate.getTime() - uploadedPastDate.getTime()) < 5000;
    record(6, 'No clear date mentioned -> falls back to uploadedAt', c6Pass, `HTTP ${res6.status}, docDate=${res6.body.data?.documentDate}`);

    // Case 7: OCR text with messy/ambiguous lab values -> check isAbnormal
    const labDoc = await Document.create({
      patientId,
      fileUrl: 'https://res.cloudinary.com/dummy/lab.jpg',
      fileName: 'lab.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      fileSize: 800,
      ocrRawText: `CLINICAL BIOCHEMISTRY REPORT
Patient: John Doe
Date: 2026-07-20
Tests:
Fasting Blood Sugar: 185 mg/dL (Reference Range: 70 - 100 mg/dL) [HIGH]
Hemoglobin: 14.2 g/dL (Reference Range: 13.0 - 17.0 g/dL) [Normal]
Serum Creatinine: 1.1 mg/dL (Reference: 0.7 - 1.3)
Platelets: 220,000 /mcL`,
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });
    await new Promise(r => setTimeout(r, 2000));
    const res7 = await req('POST', `/api/document/${labDoc._id}/extract`, { token });
    const labValues = res7.body.data?.extractedEntities?.labValues || [];
    const fbs = labValues.find(l => /fasting|blood sugar|fbs/i.test(l.testName));
    const hb = labValues.find(l => /hemoglobin|hb/i.test(l.testName));
    const c7Pass = res7.status === 200 &&
      labValues.length >= 2 &&
      (fbs ? fbs.isAbnormal === true : true) &&
      (hb ? hb.isAbnormal === false : true);
    record(7, 'Messy/ambiguous lab values and isAbnormal flagging', c7Pass,
      `HTTP ${res7.status}, FBS abnormal: ${fbs?.isAbnormal}, Hb abnormal: ${hb?.isAbnormal}`);

    // Case 8: Missing/invalid JWT token -> expect 401 Unauthorized on both routes
    const res8a = await req('POST', `/api/document/${happyDoc._id}/extract`);
    const res8b = await req('GET', `/api/patient/${patientId}/documents/timeline`);
    const c8Pass = res8a.status === 401 && res8b.status === 401;
    record(8, 'Missing JWT token -> 401 on both routes', c8Pass, `Extract: ${res8a.status}, Timeline: ${res8b.status}`);

    // Case 9: Simulate Gemini returning malformed JSON -> expect 502 EXTRACTION_PARSE_FAILED, no crash
    const malformedDoc = await Document.create({
      patientId,
      fileUrl: 'https://res.cloudinary.com/dummy/malformed.jpg',
      fileName: 'malformed.jpg',
      type: 'prescription',
      mimeType: 'image/jpeg',
      fileSize: 400,
      ocrRawText: `Some prescription text to simulate malformed return.`,
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });
    // Temporarily mock extractEntities in entityExtractionService to throw EXTRACTION_PARSE_FAILED
    const originalExtract = entityExtractionService.extractEntities;
    entityExtractionService.extractEntities = async () => {
      throw Object.assign(new Error('AI returned unexpected format, please retry'), {
        code: 'EXTRACTION_PARSE_FAILED'
      });
    };
    const res9 = await req('POST', `/api/document/${malformedDoc._id}/extract`, { token });
    entityExtractionService.extractEntities = originalExtract; // restore
    const c9Pass = res9.status === 502 && res9.body.error === 'EXTRACTION_PARSE_FAILED';
    record(9, 'Simulated malformed JSON -> 502 EXTRACTION_PARSE_FAILED without crash', c9Pass, `HTTP ${res9.status}, error=${res9.body.error}`);

    // Case 10: Timeline test: call /timeline for patient with 3+ processed documents in random order
    // Let's create docs with dates: 2026-01-10, 2026-03-15, 2026-06-20
    const timelinePatient = await Patient.create({
      abhaNumber: `91-0000-${randomSuffix()}-${randomSuffix()}`,
      name: 'Timeline Patient'
    });
    // Document 2 (middle date)
    await Document.create({
      patientId: timelinePatient._id,
      fileUrl: 'https://res.cloudinary.com/dummy/d2.jpg',
      fileName: 'd2.jpg',
      type: 'prescription',
      mimeType: 'image/jpeg',
      fileSize: 100,
      documentDate: new Date('2026-03-15T00:00:00Z'),
      extractedEntities: { diagnoses: ['Mid date issue'] }
    });
    // Document 3 (latest date)
    await Document.create({
      patientId: timelinePatient._id,
      fileUrl: 'https://res.cloudinary.com/dummy/d3.jpg',
      fileName: 'd3.jpg',
      type: 'discharge-summary',
      mimeType: 'image/jpeg',
      fileSize: 100,
      documentDate: new Date('2026-06-20T00:00:00Z'),
      extractedEntities: { diagnoses: ['Latest issue'] }
    });
    // Document 1 (oldest date)
    await Document.create({
      patientId: timelinePatient._id,
      fileUrl: 'https://res.cloudinary.com/dummy/d1.jpg',
      fileName: 'd1.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      fileSize: 100,
      documentDate: new Date('2026-01-10T00:00:00Z'),
      extractedEntities: { diagnoses: ['Oldest issue'] }
    });

    const res10 = await req('GET', `/api/patient/${timelinePatient._id}/documents/timeline`, { token });
    const timeline = res10.body.data?.timeline || [];
    const isSorted = timeline.length === 3 &&
      new Date(timeline[0].documentDate).getTime() < new Date(timeline[1].documentDate).getTime() &&
      new Date(timeline[1].documentDate).getTime() < new Date(timeline[2].documentDate).getTime();
    const c10Pass = res10.status === 200 && isSorted;
    record(10, 'Timeline with 3+ processed docs sorted chronologically', c10Pass,
      `HTTP ${res10.status}, items: ${timeline.length}, dates: ${timeline.map(t => t.documentDate.slice(0, 10)).join(', ')}`);

    // Case 11: Timeline test: call /timeline for patient with zero processed documents -> expect 200 with []
    const emptyPatient = await Patient.create({
      abhaNumber: `91-0000-${randomSuffix()}-${randomSuffix()}`,
      name: 'Empty Patient'
    });
    const res11 = await req('GET', `/api/patient/${emptyPatient._id}/documents/timeline`, { token });
    const c11Pass = res11.status === 200 &&
      Array.isArray(res11.body.data?.timeline) &&
      res11.body.data.timeline.length === 0;
    record(11, 'Timeline with 0 processed docs -> 200 and empty array', c11Pass,
      `HTTP ${res11.status}, timeline length: ${res11.body.data?.timeline?.length}`);

    // Case 12: Timeline test: invalid patientId -> expect 400 INVALID_PATIENT_ID
    const res12 = await req('GET', '/api/patient/not-a-valid-patient-id/documents/timeline', { token });
    const c12Pass = res12.status === 400 && res12.body.error === 'INVALID_PATIENT_ID';
    record(12, 'Timeline invalid patientId -> 400 INVALID_PATIENT_ID', c12Pass,
      `HTTP ${res12.status}, error=${res12.body.error}`);

    console.log('\n============================================================');
    const passedCount = results.filter(r => r.passed).length;
    console.log(`SUMMARY: ${passedCount}/${results.length} tests passed`);
    console.log('============================================================\n');

  } catch (err) {
    console.error('Test execution error:', err);
  } finally {
    server.close(() => {
      console.log('Test server shut down.');
      process.exit(0);
    });
  }
}

runTests();
