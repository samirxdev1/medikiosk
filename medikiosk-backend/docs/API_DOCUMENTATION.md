# MediKiosk API Documentation

## Error Response Reference
All errors are centrally handled via `src/middleware/errorHandler.js`. 
Controllers throw `AppError` instances (`src/utils/AppError.js`) with a specific errorCode 
and statusCode; unexpected/unhandled errors default to 500 INTERNAL_SERVER_ERROR with 
a generic message — raw error details are never exposed to the client, only logged server-side.

```json
{ 
  "success": false, 
  "error": "ERROR_CODE_STRING", 
  "message": "Human-readable message" 
}
```

## GET /api/languages
**Description:** Returns the list of supported languages for the kiosk UI language selector, shown before login.
**Auth Required:** No
**Request Body:** None
**Success Response (200):**
```json
{ 
  "success": true, 
  "data": { 
    "languages": [ 
      { "code": "en", "name": "English", "nativeName": "English" }, 
      { "code": "hi", "name": "Hindi", "nativeName": "हिन्दी" },
      { "code": "gu", "name": "Gujarati", "nativeName": "ગુજરાતી" },
      { "code": "mr", "name": "Marathi", "nativeName": "मराठी" }
    ] 
  }, 
  "message": "Languages retrieved" 
}
```
**Error Responses:** None expected (static data, no failure paths)
**Tested:** ✅ (manually via Postman on 2026-09-12)
**Notes:** No database call — served directly from src/utils/constants.js

## GET /api/departments
**Description:** Returns the list of OPD departments (including Ayurveda specialties) for visit-start selection. Supports ?ayushOnly=true query filter.
**Auth Required:** No
**Query Params:** ayushOnly (optional, boolean)
**Success Response (200):**
```json
{ 
  "success": true, 
  "data": { 
    "departments": [ 
      { "code": "general-medicine", "name": "General Medicine", "isAyush": false }, 
      { "code": "ayurveda-general", "name": "Ayurveda - General (Kayachikitsa)", "isAyush": true } 
    ] 
  }, 
  "message": "Departments retrieved" 
}
```
**Error Responses:** None expected (static data, no failure paths)
**Tested:** ✅ (manually via Postman on 2026-09-12)
**Notes:** isAyush flag determines whether the Conversational Engine triggers the extended Dashavidha Pariksha question flow (see Hard Task 15). No database call.

## POST /api/auth/abha/init
**Description:** Initiates mock ABHA authentication by validating ABHA number format and generating a mock OTP
**Auth Required:** No
**Request Body:**
```json
{ "abhaNumber": "91-2345-6789-0123" }
```
**Success Response (200):**
```json
{ "success": true, "data": { "txnId": "uuid" }, "message": "OTP sent" }
```
**Error Responses:**
- 400: Invalid ABHA number format
- 400: Missing abhaNumber field
**Tested:** ✅ (manually via Postman on 2026-09-11)
**Notes:** Mock OTP is now randomly generated per request and logged to server console for testing (no longer a fixed value)

## POST /api/auth/abha/verify
**Description:** Verifies mock ABHA OTP and generates a JWT token for the patient session
**Auth Required:** No
**Request Body:**
```json
{ "txnId": "uuid", "otp": "random-6-digit-otp" }
```
**Success Response (200):**
```json
{ 
  "success": true, 
  "data": { 
    "token": "jwt-token-string", 
    "patient": { 
      "id": "mongo-object-id", 
      "name": "Dummy Patient 0123", 
      "gender": "M", 
      "dateOfBirth": "1990-01-01", 
      "abhaNumber": "91-2345-6789-0123", 
      "abhaAddress": "91234567890123@abdm" 
    } 
  }, 
  "message": "Authentication successful" 
}
```
**Error Responses:**
- 400: Invalid or expired transaction ID
- 401: Incorrect OTP
- 410: OTP has expired
**Tested:** ✅ (manually via Postman on 2026-09-11)
**Notes:** Creates a dummy patient if one doesn't exist for the ABHA number. Mock OTP is now randomly generated per request and logged to server console for testing (no longer a fixed value).

## POST /api/auth/aadhaar/init
**Description:** Initiates mock Aadhaar authentication by validating 12-digit Aadhaar format and generating a random mock OTP
**Auth Required:** No
**Request Body:**
```json
{ "aadhaarNumber": "1234 5678 9012" }
```
**Success Response (200):**
```json
{ "success": true, "data": { "txnId": "uuid" }, "message": "OTP sent" }
```
**Error Responses:**
- 400: Missing aadhaarNumber field
- 400: Invalid Aadhaar number format. Expected 12 digits
**Tested:** ✅ (tested via automated node script on 2026-09-14)
**Notes:** Mock OTP is randomly generated per request and logged to server console for testing (`[MOCK OTP] For txnId ...: ...`). Spaces in input are cleaned before processing.

## POST /api/auth/aadhaar/verify
**Description:** Verifies mock Aadhaar OTP and generates a JWT token for the patient session
**Auth Required:** No
**Request Body:**
```json
{ "txnId": "uuid", "otp": "random-6-digit-otp" }
```
**Success Response (200):**
```json
{ 
  "success": true, 
  "data": { 
    "token": "jwt-token-string", 
    "patient": { 
      "id": "mongo-object-id", 
      "name": "Aadhaar Patient 9012", 
      "gender": "M", 
      "dateOfBirth": "1990-01-01", 
      "abhaNumber": null,
      "aadhaarNumber": "123456789012",
      "abhaAddress": null 
    } 
  }, 
  "message": "Authentication successful" 
}
```
**Error Responses:**
- 400: Invalid or expired transaction ID
- 401: Incorrect OTP
- 410: OTP has expired
**Tested:** ✅ (tested via automated node script on 2026-09-14)
**Notes:** Since Aadhaar itself does not map to an ABHA number, abhaNumber is initialized as null. Aadhaar-based ABHA creation via ABDM's Aadhaar-linked ABHA generation API is a future integration point, not implemented here.

## POST /api/patient/register-new
**Description:** Registers a new patient with real submitted demographic data (Name, Mobile, Gender, Date of Birth, optional Aadhaar Number)
**Auth Required:** No
**Request Body:**
```json
{ 
  "name": "Ramesh Kumar", 
  "mobile": "9876543210", 
  "gender": "M", 
  "dateOfBirth": "1985-06-15",
  "aadhaarNumber": "1234 5678 9012"
}
```
**Success Response (201):**
```json
{ 
  "success": true, 
  "data": { 
    "patientId": "mongo-object-id", 
    "name": "Ramesh Kumar", 
    "mobile": "9876543210", 
    "gender": "M", 
    "dateOfBirth": "1985-06-15",
    "token": "jwt-token-string"
  }, 
  "message": "Patient registered successfully" 
}
```
**Error Responses:**
- 400: MISSING_NAME - Name is required
- 400: INVALID_MOBILE_FORMAT - Mobile number must be a valid 10-digit number
- 400: INVALID_GENDER - Gender must be 'M', 'F', or 'O'
- 400: INVALID_DOB - Date of birth must be a valid past date in YYYY-MM-DD format
- 400: INVALID_AADHAAR_FORMAT - Aadhaar number must be a 12-digit number
- 409: PATIENT_ALREADY_EXISTS - A patient with this mobile or Aadhaar number is already registered. Please log in instead
**Tested:** ✅ (tested via automated node script on 2026-09-14)
**Notes:** abhaNumber is left null initially (to be linked later if patient creates or connects ABHA). Returns JWT token directly to enable a seamless transition to consent and department selection.

## POST /api/auth/logout
**Description:** Formality endpoint for patient logout / ending session
**Auth Required:** Yes (Bearer Token)
**Request Body:** None
**Success Response (200):**
```json
{ 
  "success": true, 
  "data": null, 
  "message": "Logged out successfully" 
}
```
**Error Responses:**
- 401: Not authorized, token failed / no token
**Tested:** ✅ (tested via automated node script on 2026-09-14)
**Notes:** Clears session state on client; server acknowledges token invalidation.

## POST /api/auth/consent
**Description:** Updates the patient's consent status
**Auth Required:** Yes (Bearer Token)
**Request Body:**
```json
{ "patientId": "mongo-object-id", "consentGranted": true }
```
**Success Response (200):**
```json
{ 
  "success": true, 
  "data": { 
    "consent": { 
      "status": "granted", 
      "timestamp": "2026-09-11T16:20:00.000Z" 
    } 
  }, 
  "message": "Consent updated successfully" 
}
```
**Error Responses:**
- 400: Invalid patientId format
- 401: Not authorized, token failed / no token
- 403: Not authorized to update this consent
- 404: Patient not found
**Tested:** ✅ (manually via Postman on 2026-09-11)
**Notes:** Requires a valid JWT token obtained from /api/auth/abha/verify.

## POST /api/document/upload
**Description:** Uploads a patient's medical document (prescription/lab report/discharge summary) to Cloudinary and creates a reference record in MongoDB
**Auth Required:** Yes (JWT Bearer token)
**Request Body:** multipart/form-data
- file: <binary> (jpeg/png/pdf, max 5MB)
- patientId: string (MongoDB ObjectId)
- documentType: string ("prescription" | "lab-report" | "discharge-summary")

**Success Response (201):**
```json
{ 
  "success": true, 
  "data": { 
    "documentId": "...", 
    "fileUrl": "https://res.cloudinary.com/your-cloud-name/image/upload/v.../medikiosk/documents/...", 
    "fileName": "...", 
    "type": "prescription", 
    "uploadedAt": "..." 
  }, 
  "message": "Document uploaded successfully" 
}
```
**Error Responses:**
- 400: NO_FILE_PROVIDED / INVALID_FILE_TYPE / INVALID_PATIENT_ID / INVALID_DOCUMENT_TYPE
- 413: FILE_TOO_LARGE
- 502: STORAGE_UPLOAD_FAILED
**Tested:** ✅ (manually via Postman on 2026-09-11)
**Notes:** Files stored in Cloudinary under medikiosk/documents/{patientId}/ folder. cloudinaryPublicId stored in MongoDB for future file management. OCR processing happens separately in a later endpoint.

## POST /api/document/:id/process
**Description:** Extracts text from an already-uploaded document using Sarvam AI NIM's sarvam-vision-v1 vision model. Chosen to conserve Gemini API quota for entity extraction, while providing high accuracy for handwritten medical prescriptions (~60% of documents) and lab reports. Supports JPEG/PNG images and PDFs directly. Results are cached — re-calling on an already-processed document returns the cached result.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` — MongoDB Document `_id`
**Request Body:** None
**Success Response (200):**
```json
{ 
  "success": true, 
  "data": { 
    "documentId": "...", 
    "ocrRawText": "Tab. Paracetamol 500mg...", 
    "ocrProcessedAt": "2026-09-11T10:30:00Z", 
    "ocrMethod": "sarvam-vision-v1",
    "cached": false 
  }, 
  "message": "OCR processing completed" 
}
```
**Error Responses:**
- 400: INVALID_DOCUMENT_ID
- 401: Not authorized
- 404: DOCUMENT_NOT_FOUND
- 422: UNSUPPORTED_FILE_TYPE
- 429: OCR_QUOTA_EXCEEDED
- 502: FILE_FETCH_FAILED / OCR_SERVICE_FAILED
**Tested:** ✅ (2026-09-18) — tested on JPG, PNG, PDF, cache hits, and error cases using Sarvam AI sarvam-vision-v1
**Notes:** Switched from Gemini Vision to Sarvam AI NIM's free tier due to Gemini's stricter free-quota limits being exhausted during testing. Entity extraction (Task 10, /extract) continues using Gemini, as text-only extraction consumes far less quota than image-based OCR. Supports JPEG, PNG, and PDF directly via Sarvam AI's Document Intelligence API (`sarvam-vision-v1`). Results cached in MongoDB (`ocrMethod: "sarvam-vision-v1"`) to avoid re-consuming quota.

## POST /api/document/:id/extract
**Description:** Extracts structured clinical entities (diagnoses, medications, lab values, dates) from a document's OCR text using Gemini API with a structured JSON prompt. Requires OCR (/process) to have been run first. Results are cached.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` (MongoDB Document _id)
**Request Body:** None
**Success Response (200):**
```json
{ 
  "success": true, 
  "data": { 
    "documentId": "...", 
    "extractedEntities": { 
      "documentDate": "2026-08-15", 
      "diagnoses": ["Viral fever"], 
      "medications": [
        { "name": "Paracetamol", "dosage": "500mg", "frequency": "TID", "duration": "5 days" }
      ], 
      "labValues": [
        { "testName": "Hemoglobin", "value": "9.8", "unit": "g/dL", "referenceRange": "13.5-17.5", "isAbnormal": true, "note": null }
      ], 
      "doctorName": "Dr. Sharma", 
      "facilityName": null 
    }, 
    "documentDate": "2026-08-15T00:00:00.000Z", 
    "cached": false 
  }, 
  "message": "Entity extraction completed" 
}
```
**Error Responses:**
- 400: INVALID_DOCUMENT_ID / OCR_NOT_PROCESSED_YET
- 401: Not authorized
- 404: DOCUMENT_NOT_FOUND
- 429: EXTRACTION_QUOTA_EXCEEDED
- 502: EXTRACTION_SERVICE_FAILED / EXTRACTION_PARSE_FAILED
**Tested:** ✅ (manually via Postman on 2026-09-11)
**Notes:** Uses same Gemini client as OCR step. Falls back to document's uploadedAt date if no date is found in the text, ensuring chronological sorting always works. labValues now include rule-based isAbnormal flagging (true/false/null) using a static clinical reference-range table (src/utils/labReferenceRanges.js), cross-checked against patient's gender and age. This overrides Gemini's own guess for reliability. isAbnormal is null if no matching reference range exists or the value couldn't be parsed numerically.

## GET /api/patient/:patientId/documents/timeline
**Description:** Returns all of a patient's processed documents sorted chronologically (oldest to newest) by documentDate, forming a medical history timeline for physician review.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `patientId` (MongoDB Patient _id)
**Request Body:** None
**Success Response (200):**
```json
{ 
  "success": true, 
  "data": { 
    "patientId": "...", 
    "timeline": [ 
      { 
        "documentId": "...", 
        "documentDate": "2026-06-10T00:00:00.000Z", 
        "type": "lab-report", 
        "extractedEntities": { ... }, 
        "fileUrl": "..." 
      },
      { 
        "documentId": "...", 
        "documentDate": "2026-08-15T00:00:00.000Z", 
        "type": "prescription", 
        "extractedEntities": { ... }, 
        "fileUrl": "..." 
      }
    ] 
  }, 
  "message": "Timeline retrieved" 
}
```
**Error Responses:**
- 400: INVALID_PATIENT_ID
- 401: Not authorized
- 404: PATIENT_NOT_FOUND
**Tested:** ✅ (manually via Postman on 2026-09-11)
**Notes:** Only includes documents where entity extraction has been completed. Documents without extraction are excluded from the timeline (run /extract on them first).

## GET /api/patient/:id/fhir-record
**Description:** Returns the patient's complete clinical data (demographics, conditions, lab observations, allergies, document references) shaped as a FHIR R4-style Bundle resource. This is a data-shaping utility for ABDM interoperability readiness — NOT full FHIR spec validation/compliance.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` (MongoDB Patient _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "fhirBundle": {
      "resourceType": "Bundle",
      "type": "collection",
      "entry": [
        { "resource": { "resourceType": "Patient", "id": "...", "identifier": [{ "system": "https://healthid.ndhm.gov.in", "value": "..." }], "name": [{ "text": "..." }], "gender": "male", "birthDate": "1990-01-01" } },
        { "resource": { "resourceType": "Condition", "subject": { "reference": "Patient/..." }, "code": { "text": "..." }, "recordedDate": "..." } }
      ]
    }
  },
  "message": "FHIR record retrieved"
}
```
**Error Responses:**
- 400: INVALID_PATIENT_ID
- 401: UNAUTHORIZED
- 404: PATIENT_NOT_FOUND
**Tested:** ✅ (2026-09-12)
**Notes:** Shapes internal MongoDB data into FHIR-style resources (Patient, Condition, Observation, AllergyIntolerance, DocumentReference) bundled together. Missing data categories are simply omitted from the bundle, not treated as errors.
## GET /api/patient/:id/history
**Description:** Retrieves a patient's visit history along with summary previews.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` (MongoDB Patient _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "patientId": "...",
    "visits": [
      {
        "visitId": "...",
        "department": "General Medicine",
        "status": "completed",
        "startedAt": "2026-09-12T10:00:00.000Z",
        "completedAt": "2026-09-12T10:30:00.000Z",
        "summaryPreview": {
          "chiefComplaint": "Fever for 3 days",
          "status": "confirmed"
        }
      }
    ]
  },
  "message": "Visit history retrieved"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 404: PATIENT_NOT_FOUND
**Tested:** ✅ (2026-09-12)
**Notes:** Read-only listing route, no data processing — returns raw DB records formatted for dashboard display. If the patient has zero visits, it returns a 200 with an empty array.

## GET /api/patient/:id/documents
**Description:** Retrieves a lightweight listing of a patient's documents (metadata only).
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` (MongoDB Patient _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "patientId": "...",
    "documents": [
      {
        "documentId": "...",
        "fileName": "blood_report.pdf",
        "type": "lab-report",
        "documentDate": "2026-08-15T00:00:00.000Z",
        "uploadedAt": "2026-08-16T12:00:00.000Z",
        "ocrProcessedAt": "2026-08-16T12:05:00.000Z",
        "extractionProcessedAt": "2026-08-16T12:10:00.000Z"
      }
    ]
  },
  "message": "Document list retrieved"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 404: PATIENT_NOT_FOUND
**Tested:** ✅ (2026-09-12)
**Notes:** Read-only listing route, no data processing — returns raw DB records formatted for dashboard display. Full text and entities are excluded.

## POST /api/visit/start
**Description:** Starts a new visit session for a patient.
**Auth Required:** Yes (JWT Bearer token)
**Request Body:**
```json
{
  "patientId": "...",
  "department": "general-medicine"
}
```
**Success Response (201):**
```json
{
  "success": true,
  "data": {
    "visitId": "...",
    "patientId": "...",
    "department": "general-medicine",
    "status": "in-progress",
    "startedAt": "2026-09-12T10:00:00.000Z"
  },
  "message": "Visit started"
}
```
**Error Responses:**
- 400: MISSING_REQUIRED_FIELD
- 400: INVALID_ID_FORMAT
- 400: INVALID_DEPARTMENT
- 401: Unauthorized
- 404: PATIENT_NOT_FOUND
**Tested:** ✅ (2026-09-13)
**Notes:** The `department` field must be a valid department **code** from the DEPARTMENTS array in constants.js. Valid codes: `general-medicine`, `pediatrics`, `orthopedics`, `cardiology`, `dermatology`, `gynecology`, `neurology`, `oncology`, `ophthalmology`, `psychiatry`, `urology`, `ayurveda-general`, `ayurveda-panchakarma`, `ayurveda-shalya`, `ayurveda-prasuti`. Ayurveda codes (isAyush: true) trigger AYUSH-specific conversation flow in the Conversational History Engine.

## GET /api/visit/:id
**Description:** Retrieves a visit by ID.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` (MongoDB Visit _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "visitId": "...",
    "patientId": "...",
    "department": "general-medicine",
    "status": "in-progress",
    "startedAt": "2026-09-12T10:00:00.000Z",
    "completedAt": null
  },
  "message": "Visit status retrieved"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 404: VISIT_NOT_FOUND
**Tested:** ✅ (2026-09-12)
**Notes:** 

## PUT /api/visit/:id/complete
**Description:** Marks a visit as completed.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` (MongoDB Visit _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "visitId": "...",
    "status": "completed",
    "completedAt": "2026-09-12T10:30:00.000Z"
  },
  "message": "Visit marked as completed"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 404: VISIT_NOT_FOUND
**Tested:** ✅ (2026-09-12)
**Notes:** Idempotent behavior — calling this on an already completed visit will return a success response with a note, rather than failing.

## POST /api/converse/start
**Description:** Starts a new AI dialogue session (Conversational History Engine) for a specific visit.
**Auth Required:** Yes (JWT Bearer token)
**Request Body:**
```json
{
  "visitId": "...",
  "chiefComplaint": "chest pain",
  "languageCode": "en"
}
```
**Success Response (201):**
```json
{
  "success": true,
  "data": {
    "conversationId": "...",
    "question": "When did the chest pain start?",
    "questionType": "open_ended",
    "touchOptions": null,
    "isRedFlag": false
  },
  "message": "Conversation started"
}
```
**Error Responses:**
- 400: MISSING_REQUIRED_FIELD / INVALID_ID_FORMAT
- 401: Unauthorized
- 404: VISIT_NOT_FOUND
**Tested:** ✅
**Notes:** Determines `isAyushMode` automatically based on the visit's department.

## POST /api/converse/next
**Description:** Submits a patient's answer and generates the next adaptive follow-up question.
**Auth Required:** Yes (JWT Bearer token)
**Request Body:**
```json
{
  "conversationId": "...",
  "answer": "It started 2 days ago",
  "inputMode": "voice"
}
```
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "conversationId": "...",
    "question": "...",
    "questionType": "multiple_choice",
    "touchOptions": ["Option 1", "Option 2"],
    "isRedFlag": false,
    "redFlagSymptom": null,
    "isReadyToComplete": false
  },
  "message": "Next question generated"
}
```
**Error Responses:**
- 400: MISSING_REQUIRED_FIELD / INVALID_ID_FORMAT / CONVERSATION_ALREADY_COMPLETED
- 401: Unauthorized
- 404: CONVERSATION_NOT_FOUND
- 429: DIALOGUE_QUOTA_EXCEEDED
- 502: DIALOGUE_SERVICE_FAILED / DIALOGUE_PARSE_FAILED
- 504: DIALOGUE_SERVICE_TIMEOUT
**Tested:** ✅
**Notes:** Red-flag detection runs on every patient answer using both a static keyword list (`src/utils/redFlagSymptoms.js`) and a Gemini-based secondary check; either signal triggers `isRedFlag: true`. AYUSH-mode conversations include extended Dashavidha Pariksha questions after standard history is covered, when `isAyushMode` is true on the visit's department.

## GET /api/converse/:id
**Description:** Retrieves a full conversation record.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` (MongoDB Conversation _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "conversation": { ...full record... }
  },
  "message": "Conversation retrieved"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 404: CONVERSATION_NOT_FOUND
**Tested:** ✅
**Notes:** Useful for resuming an interrupted session or for physician review.

## PUT /api/converse/:id/complete
**Description:** Marks a conversation as completed.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` (MongoDB Conversation _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "conversationId": "...",
    "status": "completed"
  },
  "message": "Conversation marked complete"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 404: CONVERSATION_NOT_FOUND
**Tested:** ✅
**Notes:** Idempotent.

## POST /api/summary/generate
**Description:** Generates a new structured summary synthesizing the clinical conversation and extracted document entities into a cohesive report via Gemini. Regenerates automatically if conversation/documents were updated after the last generation; otherwise returns cached result.
**Auth Required:** Yes (JWT Bearer token)
**Request Body:**
```json
{
  "visitId": "..."
}
```
**Success Response (201 for new, 200 for cached):**
```json
{
  "success": true,
  "data": {
    "summaryId": "...",
    "structuredSummary": {
      "chiefComplaint": "chest pain",
      "hpi": "...",
      "pastMedicalSurgical": "...",
      "drugAllergy": "...",
      "family": "...",
      "personal": "...",
      "reviewOfSystems": "...",
      "priorInvestigationsSummary": "..."
    },
    "status": "draft",
    "cached": false
  },
  "message": "Summary generated"
}
```
**Error Responses:**
- 400: MISSING_REQUIRED_FIELD / INVALID_ID_FORMAT / CONVERSATION_NOT_COMPLETED
- 401: Unauthorized
- 404: VISIT_NOT_FOUND / CONVERSATION_NOT_FOUND
- 429: SUMMARY_QUOTA_EXCEEDED
- 502: SUMMARY_PARSE_FAILED
- 504: SUMMARY_SERVICE_TIMEOUT
**Tested:** ✅
**Notes:** Combines completed conversation + all extracted document entities into one synthesized clinical summary via Gemini. Regenerates automatically if conversation/documents were updated after the last generation; otherwise returns cached result.

## GET /api/summary/:id
**Description:** Retrieves a full summary record.
**Auth Required:** Yes (JWT Bearer token)
**URL Params:** `id` (MongoDB Summary _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "summary": { ...full record... }
  },
  "message": "Summary retrieved"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 404: SUMMARY_NOT_FOUND
**Tested:** ✅

## PUT /api/summary/:id/edit
**Description:** Edits a summary (physician action). Allows partial updates to the `structuredSummary` field.
**Auth Required:** Yes (JWT Bearer token, physician role required)
**URL Params:** `id` (MongoDB Summary _id)
**Request Body:**
```json
{
  "structuredSummary": {
    "hpi": "Updated HPI..."
  }
}
```
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "summaryId": "...",
    "structuredSummary": { ...updated fields merged... },
    "editedByPhysician": true
  },
  "message": "Summary updated"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 403: FORBIDDEN_NOT_PHYSICIAN
- 404: SUMMARY_NOT_FOUND
**Tested:** ✅
**Notes:** Sets `editedByPhysician: true`. Requires a valid physician-role JWT token (patient tokens are rejected with 403 FORBIDDEN_NOT_PHYSICIAN).

## POST /api/summary/:id/confirm
**Description:** Confirms the summary and triggers HIS push.
**Auth Required:** Yes (JWT Bearer token, physician role required)
**URL Params:** `id` (MongoDB Summary _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "summaryId": "...",
    "status": "confirmed"
  },
  "message": "Summary confirmed and pushed to HIS (simulated)"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 403: FORBIDDEN_NOT_PHYSICIAN
- 404: SUMMARY_NOT_FOUND
**Tested:** ✅
**Notes:** Idempotent. Requires a valid physician-role JWT token. HIS push is simulated via console log for hackathon scope — no real hospital information system integration exists yet.

## POST /api/voice/transcribe
**Description:** Converts spoken patient audio into text using Sarvam.ai. 
**Auth Required:** Yes (JWT Bearer token)
**Request Body:** multipart/form-data
- `audio`: binary (wav/mpeg/mp3/webm, max 10MB)
- `languageCode`: string (e.g., "hi-IN", "en-IN")
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "transcribedText": "Mujhe do din se bukhar hai"
  },
  "message": "Transcription completed"
}
```
**Error Responses:**
- 400: NO_AUDIO_PROVIDED / INVALID_AUDIO_FORMAT / MISSING_LANGUAGE_CODE
- 401: Unauthorized
- 413: AUDIO_TOO_LARGE
- 502: TRANSCRIPTION_SERVICE_FAILED
**Tested:** ✅
**Notes:** Standalone STT utility — frontend should take the returned `transcribedText` and pass it as the `answer` field to `POST /api/converse/next` separately. Returns a 200 with empty string if audio is silent.

## POST /api/voice/synthesize
**Description:** Converts AI question text into speech audio via Sarvam.ai's Bulbul API.
**Auth Required:** Yes (JWT Bearer token)
**Request Body:**
```json
{
  "text": "How can I help you today?",
  "languageCode": "en"
}
```
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "audioBase64": "SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2Zj...",
    "fallbackUsed": false,
    "actualLanguageUsed": "en"
  },
  "message": "Speech synthesized"
}
```
**Error Responses:**
- 400: MISSING_REQUIRED_FIELD / TEXT_TOO_LONG
- 401: Unauthorized
- 502: SYNTHESIS_SERVICE_FAILED
**Tested:** ✅
**Notes:** Uses Sarvam AI's Bulbul API (`bulbul:v3`). Unsupported languages (like Gujarati) fall back to English with `fallbackUsed: true` in response. Audio returned as base64 to keep consistent JSON response shape across the API (trade-off is larger payload size compared to direct binary streaming).

## POST /api/physician/seed-demo-account
**Description:** (DEV/DEMO CONVENIENCE ONLY) Creates or resets a demo physician account (`staffId: "DEMO001"`, `password: "demo1234"`).
**Auth Required:** No
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "staffId": "DEMO001"
  },
  "message": "Demo physician account ready"
}
```
**Error Responses:** None expected
**Tested:** ✅
**Notes:** Demo-only convenience endpoint to ensure a known working login exists for hackathon demos without manual DB seeding.

## POST /api/physician/login
**Description:** Authenticates hospital staff/physician and generates a JWT with `role: "physician"`.
**Auth Required:** No
**Request Body:**
```json
{
  "staffId": "DEMO001",
  "password": "demo1234"
}
```
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "token": "jwt-token-string",
    "physician": {
      "id": "mongo-object-id",
      "name": "Dr. Demo Physician",
      "staffId": "DEMO001",
      "department": "all"
    }
  },
  "message": "Login successful"
}
```
**Error Responses:**
- 400: MISSING_CREDENTIALS
- 401: INVALID_CREDENTIALS (same generic message for invalid staffId or wrong password)
**Tested:** ✅
**Notes:** Issues JWT with `role: "physician"`.

## GET /api/physician/queue
**Description:** Returns patient visit queue for physician consultation triage. Filters by department and visit status, and surfaces urgent red flag cases to the top of the queue.
**Auth Required:** Yes (JWT Bearer token, physician role required)
**Query Params:** `department` (optional string), `status` (optional string: "completed" | "in-progress" | "all", default "completed")
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "queue": [
      {
        "visitId": "6aaeb859a272d4a24a691594",
        "patientId": "6aaeb84da272d4a24a691593",
        "patientName": "Dummy Patient 4923",
        "department": "general-medicine",
        "chiefComplaint": "i have several Headach",
        "hasRedFlag": true,
        "conversationStatus": "completed",
        "summaryStatus": "draft",
        "startedAt": "2026-09-19T16:29:35.749Z",
        "completedAt": "2026-09-19T16:36:19.296Z"
      }
    ]
  },
  "message": "Queue retrieved"
}
```
**Error Responses:**
- 401: Unauthorized
- 403: FORBIDDEN_NOT_PHYSICIAN
**Tested:** ✅
**Notes:** Defaults to physician's department if assigned department !== "all". Red flag visits sort to the top regardless of wait time.

## GET /api/physician/visit/:visitId/full-record
**Description:** Retrieves full composite patient record for consultation review (visit, patient demographics, conversation history, document timeline, summary, and FHIR bundle) in one call.
**Auth Required:** Yes (JWT Bearer token, physician role required)
**URL Params:** `visitId` (MongoDB Visit _id)
**Request Body:** None
**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "visit": { ... },
    "patient": { ... },
    "conversation": { ... },
    "documents": [ ... ],
    "summary": { ... },
    "fhirBundle": { ... }
  },
  "message": "Full record retrieved"
}
```
**Error Responses:**
- 400: INVALID_ID_FORMAT
- 401: Unauthorized
- 403: FORBIDDEN_NOT_PHYSICIAN
- 404: VISIT_NOT_FOUND
**Tested:** ✅
**Notes:** Gracefully handles missing sub-objects (e.g. in-progress visits without summary or documents show null/empty array).

