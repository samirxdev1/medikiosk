/**
 * End-to-end Sarvam AI OCR test script
 * Flow:
 *  1. ABHA auth → get JWT + patientId
 *  2. Upload JPG, PNG, PDF
 *  3. Run OCR on JPG (happy path)
 *  4. Run OCR on JPG again (cache hit)
 *  5. Run OCR on PNG
 *  6. Run OCR on PDF (Sarvam AI sarvam-vision-v1 supports PDFs)
 *  7. Invalid ID → 400
 *  8. Non-existent ID → 404
 *  9. No token → 401
 */

require('dotenv').config();
const http = require('http');
const fs   = require('fs');
const path = require('path');
const app       = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = 9997;

const pass = (label, got, expected) => {
  const ok = got === expected;
  console.log(`  ${ok ? '✅' : '❌'} ${label.padEnd(42)} HTTP ${got} (expected ${expected})`);
  return ok;
};

// ─── HTTP helpers ─────────────────────────────────────────────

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

function postMultipart(urlPath, filePath, patientId, documentType, token) {
  return new Promise((resolve, reject) => {
    const boundary = `----FB${Date.now()}`;
    const fileBuf  = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const ext      = path.extname(fileName).toLowerCase();
    const mimeMap  = { '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.pdf':'application/pdf' };
    const mime     = mimeMap[ext] || 'application/octet-stream';

    const textParts = `--${boundary}\r\nContent-Disposition: form-data; name="patientId"\r\n\r\n${patientId}\r\n--${boundary}\r\nContent-Disposition: form-data; name="documentType"\r\n\r\n${documentType}\r\n`;
    const fileHead  = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\nContent-Type: ${mime}\r\n\r\n`;
    const footer    = `\r\n--${boundary}--\r\n`;
    const bodyBuf   = Buffer.concat([Buffer.from(textParts,'utf8'), Buffer.from(fileHead,'utf8'), fileBuf, Buffer.from(footer,'utf8')]);

    const r = http.request({
      hostname:'localhost', port:PORT, path:urlPath, method:'POST',
      headers:{ 'Content-Type':`multipart/form-data; boundary=${boundary}`, 'Content-Length':bodyBuf.length, 'Authorization':`Bearer ${token}` }
    }, (res) => {
      let raw = '';
      res.on('data', d => raw += d);
      res.on('end', () => { try { resolve({status:res.statusCode, body:JSON.parse(raw)}); } catch { resolve({status:res.statusCode, body:raw}); } });
    });
    r.on('error', reject);
    r.write(bodyBuf);
    r.end();
  });
}

// ─── Main ─────────────────────────────────────────────────────

async function run() {
  await connectDB();
  const server = http.createServer(app);
  await new Promise(r => server.listen(PORT, r));
  console.log(`\n🚀 Sarvam AI OCR test server on port ${PORT}\n`);

  const results = [];

  try {
    // ── Auth ─────────────────────────────────────────────────
    const initRes    = await req('POST', '/api/auth/abha/init', { body: { abhaNumber: '91-0000-0000-0003' }, contentType: 'application/json' });
    const { txnId }  = initRes.body.data;
    const verifyRes  = await req('POST', '/api/auth/abha/verify', { body: { txnId, otp: '123456' }, contentType: 'application/json' });
    const { token }  = verifyRes.body.data;
    const patientId  = verifyRes.body.data.patient.id;
    console.log(`✅ Authenticated — patientId: ${patientId}`);

    // ── Upload files ─────────────────────────────────────────
    const jpgUp = await postMultipart('/api/documents/upload', path.join(__dirname,'uploads/dummy/JPG_DUMMY.jpg'), patientId, 'prescription', token);
    const pngUp = await postMultipart('/api/documents/upload', path.join(__dirname,'uploads/dummy/PNG_DUMMY.png'), patientId, 'lab-report', token);
    const pdfUp = await postMultipart('/api/documents/upload', path.join(__dirname,'uploads/dummy/pdf-sample_0.pdf'), patientId, 'discharge-summary', token);
    const jpgId = jpgUp.body.data?.documentId;
    const pngId = pngUp.body.data?.documentId;
    const pdfId = pdfUp.body.data?.documentId;
    console.log(`📄 Uploaded — JPG:${jpgId}  PNG:${pngId}  PDF:${pdfId}\n`);

    // ── OCR Tests ────────────────────────────────────────────
    console.log('Running OCR tests (Sarvam AI calls may take a few seconds each)...\n');

    // Test 1: Happy path — JPG
    const t1 = await req('POST', `/api/documents/${jpgId}/process`, { token });
    results.push(pass('1. OCR on JPG (happy path)', t1.status, 200));
    if (t1.status === 200) {
      console.log(`     cached: ${t1.body.data?.cached}  |  method: ${t1.body.data?.ocrMethod}`);
      console.log(`     text snippet: "${(t1.body.data?.ocrRawText || '').substring(0,120).replace(/\n/g,' ')}..."\n`);
    } else {
      console.log(`     ↳ ${JSON.stringify(t1.body)}\n`);
    }

    // Test 2: Cache hit — same doc
    const t2 = await req('POST', `/api/documents/${jpgId}/process`, { token });
    const cacheOk = t2.status === 200 && t2.body.data?.cached === true;
    results.push(cacheOk);
    console.log(`  ${cacheOk ? '✅' : '❌'} ${'2. Cache hit (cached:true)'.padEnd(42)} HTTP ${t2.status}  cached=${t2.body.data?.cached}`);

    // Test 3: OCR on PNG
    const t3 = await req('POST', `/api/documents/${pngId}/process`, { token });
    results.push(pass('3. OCR on PNG', t3.status, 200));
    if (t3.status !== 200) console.log(`     ↳ ${JSON.stringify(t3.body)}`);

    // Test 4: OCR on PDF (Sarvam AI supports PDFs directly)
    const t4 = await req('POST', `/api/documents/${pdfId}/process`, { token });
    results.push(pass('4. OCR on PDF (Sarvam AI supports PDF)', t4.status, 200));
    if (t4.status !== 200) console.log(`     ↳ ${JSON.stringify(t4.body)}`);
    else console.log(`     text snippet: "${(t4.body.data?.ocrRawText || '').substring(0,80).replace(/\n/g,' ')}..."`);

    // Test 5: Invalid ID format → 400
    const t5 = await req('POST', '/api/documents/not-a-real-id/process', { token });
    results.push(pass('5. Invalid ID → 400', t5.status, 400));

    // Test 6: Non-existent ObjectId → 404
    const t6 = await req('POST', '/api/documents/aaaaaaaaaaaaaaaaaaaaaaaa/process', { token });
    results.push(pass('6. Non-existent ID → 404', t6.status, 404));

    // Test 7: No JWT token → 401
    const t7 = await req('POST', `/api/documents/${jpgId}/process`);
    results.push(pass('7. No JWT token → 401', t7.status, 401));

    // Summary
    const passed = results.filter(Boolean).length;
    console.log(`\n${'█'.repeat(60)}`);
    console.log(`  SARVAM AI OCR SUMMARY   ${passed}/${results.length} passed`);
    console.log('█'.repeat(60));

    if (t1.status === 200) {
      console.log('\n📝 Full extracted text from JPG_DUMMY.jpg:');
      console.log('─'.repeat(60));
      console.log(t1.body.data?.ocrRawText || '(empty)');
      console.log('─'.repeat(60));
    }
    if (t3.status === 200) {
      console.log('\n📝 Full extracted text from PNG_DUMMY.png:');
      console.log('─'.repeat(60));
      console.log(t3.body.data?.ocrRawText || '(empty)');
      console.log('─'.repeat(60));
    }
    if (t4.status === 200) {
      console.log('\n📝 Full extracted text from PDF:');
      console.log('─'.repeat(60));
      console.log(t4.body.data?.ocrRawText || '(empty)');
      console.log('─'.repeat(60));
    }

  } catch (err) {
    console.error('\n❌ Fatal:', err.message, err.stack);
  } finally {
    server.close(() => { console.log('\nTest server closed.'); process.exit(0); });
  }
}

run().catch(err => { console.error(err); process.exit(1); });

