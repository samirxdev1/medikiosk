require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const Patient = require('./src/models/Patient');
const Document = require('./src/models/Document');
const Visit = require('./src/models/Visit');
const Conversation = require('./src/models/Conversation');
const Summary = require('./src/models/Summary');
const entityExtractionService = require('./src/services/entityExtractionService');
const { checkAbnormalValues } = require('./src/services/abnormalValueService');
const { buildFhirBundle } = require('./src/services/fhirFormatter');

const PORT = 9996;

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

async function runAllTests() {
  await connectDB();
  const server = http.createServer(app);
  await new Promise(r => server.listen(PORT, r));
  console.log(`\n============================================================`);
  console.log(`🚀 MediKiosk Test Suite Running on Port ${PORT}`);
  console.log(`============================================================\n`);

  const results = [];
  function record(num, category, name, passed, details = '') {
    results.push({ num, category, name, passed, details });
    console.log(`  ${passed ? '✅ PASS' : '❌ FAIL'} [Case ${num}] ${name} -> ${details}`);
  }

  // Preserve original extraction service function
  const originalExtract = entityExtractionService.extractEntities;

  try {
    const randomSuffix = () => Math.floor(1000 + Math.random() * 9000);

    // Create a base authenticated patient
    const abhaNumber = `91-5555-${randomSuffix()}-${randomSuffix()}`;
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
    const basePatientId = verifyRes.body.data.patient.id;

    // Set demographic info for base male patient (adult, 36 years old)
    await Patient.findByIdAndUpdate(basePatientId, {
      name: 'Ramesh Kumar',
      gender: 'M',
      dateOfBirth: '1990-01-01'
    });

    console.log(`Base authenticated patient: ${basePatientId} (Male, DOB: 1990-01-01)\n`);
    console.log('--- PART 1: Abnormal Lab Value Flagging Tests ---');

    // -------------------------------------------------------------
    // Case 1: Lab value clearly below range (low Hemoglobin)
    // -------------------------------------------------------------
    const doc1 = await Document.create({
      patientId: basePatientId,
      fileUrl: 'https://res.cloudinary.com/dummy/low_hb.jpg',
      fileName: 'low_hb.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      ocrRawText: 'CBC Report: Hemoglobin 9.8 g/dL',
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });

    entityExtractionService.extractEntities = async () => ({
      extractedEntities: {
        documentDate: '2026-08-10',
        diagnoses: ['Anemia'],
        medications: [],
        labValues: [
          { testName: 'Hemoglobin', value: '9.8', unit: 'g/dL', referenceRange: null, isAbnormal: null }
        ],
        doctorName: 'Dr. Mehta',
        facilityName: 'Metro Lab'
      },
      rawDocumentDate: '2026-08-10'
    });

    const res1 = await req('POST', `/api/document/${doc1._id}/extract`, { token });
    const lv1 = res1.body.data?.extractedEntities?.labValues?.[0];
    const c1Pass = res1.status === 200 && lv1 && lv1.isAbnormal === true && lv1.note === null;
    record(1, 'Abnormal Values', 'Lab value clearly below range (low Hb 9.8)', c1Pass,
      `status=${res1.status}, isAbnormal=${lv1?.isAbnormal}, note=${lv1?.note}`);

    // -------------------------------------------------------------
    // Case 2: Lab value clearly within range (normal Hemoglobin)
    // -------------------------------------------------------------
    const doc2 = await Document.create({
      patientId: basePatientId,
      fileUrl: 'https://res.cloudinary.com/dummy/normal_hb.jpg',
      fileName: 'normal_hb.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      ocrRawText: 'CBC Report: Hemoglobin 14.5 g/dL',
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });

    entityExtractionService.extractEntities = async () => ({
      extractedEntities: {
        documentDate: '2026-08-10',
        diagnoses: [],
        medications: [],
        labValues: [
          { testName: 'Hemoglobin', value: '14.5', unit: 'g/dL', referenceRange: null, isAbnormal: null }
        ],
        doctorName: 'Dr. Mehta',
        facilityName: 'Metro Lab'
      },
      rawDocumentDate: '2026-08-10'
    });

    const res2 = await req('POST', `/api/document/${doc2._id}/extract`, { token });
    const lv2 = res2.body.data?.extractedEntities?.labValues?.[0];
    const c2Pass = res2.status === 200 && lv2 && lv2.isAbnormal === false && lv2.note === null;
    record(2, 'Abnormal Values', 'Lab value clearly within range (normal Hb 14.5)', c2Pass,
      `status=${res2.status}, isAbnormal=${lv2?.isAbnormal}, note=${lv2?.note}`);

    // -------------------------------------------------------------
    // Case 3: Lab test NOT in reference table
    // -------------------------------------------------------------
    const doc3 = await Document.create({
      patientId: basePatientId,
      fileUrl: 'https://res.cloudinary.com/dummy/obscure_test.jpg',
      fileName: 'obscure_test.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      ocrRawText: 'Trace Elements: Serum Zinc 85 ug/dL',
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });

    entityExtractionService.extractEntities = async () => ({
      extractedEntities: {
        documentDate: '2026-08-10',
        diagnoses: [],
        medications: [],
        labValues: [
          { testName: 'Serum Zinc', value: '85', unit: 'ug/dL', referenceRange: '70-120', isAbnormal: false }
        ],
        doctorName: 'Dr. Mehta',
        facilityName: 'Metro Lab'
      },
      rawDocumentDate: '2026-08-10'
    });

    const res3 = await req('POST', `/api/document/${doc3._id}/extract`, { token });
    const lv3 = res3.body.data?.extractedEntities?.labValues?.[0];
    const c3Pass = res3.status === 200 && lv3 && lv3.isAbnormal === null &&
      lv3.note === 'No reference range available for this test';
    record(3, 'Abnormal Values', 'Lab test NOT in reference table', c3Pass,
      `status=${res3.status}, isAbnormal=${lv3?.isAbnormal}, note="${lv3?.note}"`);

    // -------------------------------------------------------------
    // Case 4: Non-numeric text value (e.g. "trace", "positive")
    // -------------------------------------------------------------
    const doc4 = await Document.create({
      patientId: basePatientId,
      fileUrl: 'https://res.cloudinary.com/dummy/non_numeric.jpg',
      fileName: 'non_numeric.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      ocrRawText: 'Urine Analysis: Glucose trace',
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });

    entityExtractionService.extractEntities = async () => ({
      extractedEntities: {
        documentDate: '2026-08-10',
        diagnoses: [],
        medications: [],
        labValues: [
          { testName: 'Blood Glucose (Fasting)', value: 'trace', unit: 'mg/dL', referenceRange: null, isAbnormal: null }
        ],
        doctorName: 'Dr. Mehta',
        facilityName: 'Metro Lab'
      },
      rawDocumentDate: '2026-08-10'
    });

    const res4 = await req('POST', `/api/document/${doc4._id}/extract`, { token });
    const lv4 = res4.body.data?.extractedEntities?.labValues?.[0];
    const c4Pass = res4.status === 200 && lv4 && lv4.isAbnormal === null &&
      lv4.note === 'Value could not be evaluated numerically';
    record(4, 'Abnormal Values', 'Non-numeric text value ("trace") handled gracefully', c4Pass,
      `status=${res4.status}, isAbnormal=${lv4?.isAbnormal}, note="${lv4?.note}"`);

    // -------------------------------------------------------------
    // Case 5: Patient with missing/invalid dateOfBirth
    // -------------------------------------------------------------
    const noDobPatient = await Patient.create({
      abhaNumber: `91-7777-${randomSuffix()}-${randomSuffix()}`,
      name: 'No DOB Patient',
      gender: 'M',
      dateOfBirth: null
    });

    const doc5 = await Document.create({
      patientId: noDobPatient._id,
      fileUrl: 'https://res.cloudinary.com/dummy/no_dob.jpg',
      fileName: 'no_dob.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      ocrRawText: 'Glucose Test: Fasting Blood Sugar 185 mg/dL',
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });

    entityExtractionService.extractEntities = async () => ({
      extractedEntities: {
        documentDate: '2026-08-10',
        diagnoses: ['Hyperglycemia'],
        medications: [],
        labValues: [
          { testName: 'Fasting Blood Sugar', value: '185', unit: 'mg/dL', referenceRange: null, isAbnormal: null }
        ],
        doctorName: 'Dr. Mehta',
        facilityName: 'Metro Lab'
      },
      rawDocumentDate: '2026-08-10'
    });

    const res5 = await req('POST', `/api/document/${doc5._id}/extract`, { token });
    const lv5 = res5.body.data?.extractedEntities?.labValues?.[0];
    const c5Pass = res5.status === 200 && lv5 && lv5.isAbnormal === true && lv5.note === null;
    record(5, 'Abnormal Values', 'Missing DOB graceful fallback without crash', c5Pass,
      `status=${res5.status}, isAbnormal=${lv5?.isAbnormal}, note=${lv5?.note}`);

    // -------------------------------------------------------------
    // Case 6: Gender-specific test (Creatinine 1.2 mg/dL)
    // Male: normal (0.7-1.3) -> false
    // Female: abnormal (0.5-1.1) -> true
    // -------------------------------------------------------------
    const femalePatient = await Patient.create({
      abhaNumber: `91-8888-${randomSuffix()}-${randomSuffix()}`,
      name: 'Anita Sharma',
      gender: 'female',
      dateOfBirth: '1988-05-15'
    });

    const doc6Male = await Document.create({
      patientId: basePatientId, // Male
      fileUrl: 'https://res.cloudinary.com/dummy/creat_m.jpg',
      fileName: 'creat_m.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      ocrRawText: 'KFT: Serum Creatinine 1.2 mg/dL',
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });

    const doc6Female = await Document.create({
      patientId: femalePatient._id, // Female
      fileUrl: 'https://res.cloudinary.com/dummy/creat_f.jpg',
      fileName: 'creat_f.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      fileSize: 1024,
      ocrRawText: 'KFT: Serum Creatinine 1.2 mg/dL',
      ocrProcessedAt: new Date(),
      ocrMethod: 'gemini-vision'
    });

    entityExtractionService.extractEntities = async () => ({
      extractedEntities: {
        documentDate: '2026-08-10',
        diagnoses: [],
        medications: [],
        labValues: [
          { testName: 'Serum Creatinine', value: '1.2', unit: 'mg/dL', referenceRange: null, isAbnormal: null }
        ],
        doctorName: 'Dr. Mehta',
        facilityName: 'Metro Lab'
      },
      rawDocumentDate: '2026-08-10'
    });

    const res6m = await req('POST', `/api/document/${doc6Male._id}/extract`, { token });
    const res6f = await req('POST', `/api/document/${doc6Female._id}/extract`, { token });

    const lv6m = res6m.body.data?.extractedEntities?.labValues?.[0];
    const lv6f = res6f.body.data?.extractedEntities?.labValues?.[0];

    const c6Pass = res6m.status === 200 && res6f.status === 200 &&
      lv6m?.isAbnormal === false && lv6f?.isAbnormal === true;
    record(6, 'Abnormal Values', 'Gender-specific range (Creatinine 1.2: Male normal vs Female abnormal)', c6Pass,
      `Male isAbnormal=${lv6m?.isAbnormal} (${lv6m?.referenceRange}), Female isAbnormal=${lv6f?.isAbnormal} (${lv6f?.referenceRange})`);

    console.log('\n--- PART 2: FHIR-shaped Data Formatter Tests ---');

    // -------------------------------------------------------------
    // Case 7 (FHIR 1): Happy path: patient with visits, docs, labs, diagnoses, allergies
    // -------------------------------------------------------------
    const fullPatient = await Patient.create({
      abhaNumber: `91-1111-${randomSuffix()}-${randomSuffix()}`,
      name: 'Sunil Verma',
      gender: 'male',
      dateOfBirth: '1985-04-12'
    });

    const visit = await Visit.create({
      patientId: fullPatient._id,
      department: 'General Medicine',
      status: 'completed'
    });

    await Conversation.create({
      visitId: visit._id,
      patientId: fullPatient._id,
      chiefComplaint: 'Persistent dry cough and mild fever',
      messages: [{ sender: 'patient', text: 'Cough for 4 days' }]
    });

    await Document.create({
      patientId: fullPatient._id,
      fileUrl: 'https://res.cloudinary.com/dummy/sunil_rx.pdf',
      fileName: 'sunil_rx.pdf',
      type: 'prescription',
      mimeType: 'application/pdf',
      fileSize: 2048,
      documentDate: new Date('2026-07-15T00:00:00Z'),
      extractedEntities: {
        diagnoses: ['Bronchitis'],
        medications: [{ name: 'Amoxicillin', dosage: '500mg' }],
        labValues: [
          { testName: 'Hemoglobin', value: '14.2', unit: 'g/dL', isAbnormal: false, referenceRange: '13.5-17.5 g/dL' },
          { testName: 'TSH', value: '6.8', unit: 'uIU/mL', isAbnormal: true, referenceRange: '0.4-4.5 uIU/mL' }
        ]
      }
    });

    await Summary.create({
      visitId: visit._id,
      patientId: fullPatient._id,
      drugAllergyHistory: 'Penicillin, Sulfa drugs',
      status: 'confirmed'
    });

    const res7 = await req('GET', `/api/patient/${fullPatient._id}/fhir-record`, { token });
    const bundle7 = res7.body.data?.fhirBundle;
    const entries7 = bundle7?.entry || [];
    const hasPatient = entries7.some(e => e.resource.resourceType === 'Patient' && e.resource.id === fullPatient._id.toString());
    const hasCondition = entries7.some(e => e.resource.resourceType === 'Condition' && (e.resource.code.text.includes('cough') || e.resource.code.text.includes('Bronchitis')));
    const hasObservation = entries7.some(e => e.resource.resourceType === 'Observation' && e.resource.code.text === 'Hemoglobin');
    const hasAllergy = entries7.some(e => e.resource.resourceType === 'AllergyIntolerance' && e.resource.code.text.includes('Penicillin'));
    const hasDocRef = entries7.some(e => e.resource.resourceType === 'DocumentReference' && e.resource.type.text === 'prescription');

    const c7Pass = res7.status === 200 && bundle7?.resourceType === 'Bundle' &&
      hasPatient && hasCondition && hasObservation && hasAllergy && hasDocRef;
    record(7, 'FHIR Formatter', 'Happy path complete Bundle with all resource types', c7Pass,
      `HTTP ${res7.status}, entries=${entries7.length} (Patient=${hasPatient}, Condition=${hasCondition}, Observation=${hasObservation}, Allergy=${hasAllergy}, DocRef=${hasDocRef})`);

    // -------------------------------------------------------------
    // Case 8 (FHIR 2): Patient with zero documents/visits
    // -------------------------------------------------------------
    const emptyPatient = await Patient.create({
      abhaNumber: `91-2222-${randomSuffix()}-${randomSuffix()}`,
      name: 'New Registered Patient',
      gender: 'female',
      dateOfBirth: '2000-01-01'
    });

    const res8 = await req('GET', `/api/patient/${emptyPatient._id}/fhir-record`, { token });
    const bundle8 = res8.body.data?.fhirBundle;
    const entries8 = bundle8?.entry || [];
    const c8Pass = res8.status === 200 && bundle8?.resourceType === 'Bundle' &&
      entries8.length === 1 && entries8[0]?.resource?.resourceType === 'Patient';
    record(8, 'FHIR Formatter', 'Patient with zero documents/visits -> Bundle with just Patient resource', c8Pass,
      `HTTP ${res8.status}, entries=${entries8.length}, resource=${entries8[0]?.resource?.resourceType}`);

    // -------------------------------------------------------------
    // Case 9 (FHIR 3): Invalid patientId format -> expect 400 INVALID_PATIENT_ID
    // -------------------------------------------------------------
    const res9 = await req('GET', '/api/patient/invalid-patient-id-123/fhir-record', { token });
    const c9Pass = res9.status === 400 && res9.body.error === 'INVALID_PATIENT_ID';
    record(9, 'FHIR Formatter', 'Invalid patientId format -> 400 INVALID_PATIENT_ID', c9Pass,
      `HTTP ${res9.status}, error=${res9.body.error}`);

    // -------------------------------------------------------------
    // Case 10 (FHIR 4): Non-existent patientId -> expect 404 PATIENT_NOT_FOUND
    // -------------------------------------------------------------
    const nonExistentId = new mongoose.Types.ObjectId();
    const res10 = await req('GET', `/api/patient/${nonExistentId}/fhir-record`, { token });
    const c10Pass = res10.status === 404 && res10.body.error === 'PATIENT_NOT_FOUND';
    record(10, 'FHIR Formatter', 'Non-existent patientId -> 404 PATIENT_NOT_FOUND', c10Pass,
      `HTTP ${res10.status}, error=${res10.body.error}`);

    // -------------------------------------------------------------
    // Case 11 (FHIR 5): Patient with a document missing documentDate
    // -------------------------------------------------------------
    const missingDatePatient = await Patient.create({
      abhaNumber: `91-3333-${randomSuffix()}-${randomSuffix()}`,
      name: 'Missing Date Patient',
      gender: 'male',
      dateOfBirth: '1992-06-20'
    });

    // Valid document WITH date
    await Document.create({
      patientId: missingDatePatient._id,
      fileUrl: 'https://res.cloudinary.com/dummy/valid_date.jpg',
      fileName: 'valid_date.jpg',
      type: 'prescription',
      mimeType: 'image/jpeg',
      documentDate: new Date('2026-05-01')
    });

    // Malformed document WITHOUT date
    await Document.create({
      patientId: missingDatePatient._id,
      fileUrl: 'https://res.cloudinary.com/dummy/no_date.jpg',
      fileName: 'no_date.jpg',
      type: 'lab-report',
      mimeType: 'image/jpeg',
      documentDate: null // missing
    });

    const res11 = await req('GET', `/api/patient/${missingDatePatient._id}/fhir-record`, { token });
    const bundle11 = res11.body.data?.fhirBundle;
    const docRefs11 = (bundle11?.entry || []).filter(e => e.resource.resourceType === 'DocumentReference');
    const c11Pass = res11.status === 200 && docRefs11.length === 1 && docRefs11[0].resource.type.text === 'prescription';
    record(11, 'FHIR Formatter', 'Document missing documentDate skipped gracefully without failing bundle', c11Pass,
      `HTTP ${res11.status}, valid DocRefs=${docRefs11.length} (missing docDate skipped gracefully)`);

    // -------------------------------------------------------------
    // Case 12 (FHIR 6): Missing/invalid JWT token -> expect 401 Unauthorized
    // -------------------------------------------------------------
    const res12a = await req('GET', `/api/patient/${basePatientId}/fhir-record`);
    const res12b = await req('GET', `/api/patient/${basePatientId}/fhir-record`, { token: 'invalid.token.here' });
    const c12Pass = res12a.status === 401 && res12b.status === 401;
    record(12, 'FHIR Formatter', 'Missing/invalid JWT token -> 401 Unauthorized', c12Pass,
      `no token status=${res12a.status}, invalid token status=${res12b.status}`);

    console.log('\n============================================================');
    const passedCount = results.filter(r => r.passed).length;
    console.log(`FINAL SUMMARY: ${passedCount}/${results.length} tests passed!`);
    console.log('============================================================\n');

  } catch (err) {
    console.error('Test execution error:', err);
  } finally {
    entityExtractionService.extractEntities = originalExtract;
    server.close(() => {
      console.log('Test server shut down.');
      process.exit(0);
    });
  }
}

runAllTests();
