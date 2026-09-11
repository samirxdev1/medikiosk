# MediKiosk API Documentation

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
**Notes:** Mock OTP is hardcoded as "123456" for demo purposes

## POST /api/auth/abha/verify
**Description:** Verifies mock ABHA OTP and generates a JWT token for the patient session
**Auth Required:** No
**Request Body:**
```json
{ "txnId": "uuid", "otp": "123456" }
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
**Notes:** Creates a dummy patient if one doesn't exist for the ABHA number.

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
**Description:** Extracts text from an already-uploaded document using Google Gemini's multimodal vision capabilities. Chosen over traditional OCR because ~60% of documents are handwritten prescriptions, and Gemini's context-aware reading handles messy handwriting significantly better than character-based OCR engines. Supports both JPEG/PNG images and PDFs directly. Results are cached — re-calling on an already-processed document returns the cached result.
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
    "ocrMethod": "gemini-vision",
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
**Tested:** ✅ (2026-09-11) — error cases pass; happy path requires GEMINI_API_KEY set in .env
**Notes:** Supports JPEG, PNG, and PDF directly (no separate PDF handling needed, unlike Cloud Vision). File is fetched from Cloudinary URL as a buffer and sent to Gemini as base64 inline data. Results cached in MongoDB (`ocrMethod: "gemini-vision"`) to avoid re-consuming quota. Since Gemini is a generative model, results are context-inferred — review output, never treat as clinical ground truth.
