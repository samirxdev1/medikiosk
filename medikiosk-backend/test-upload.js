/**
 * End-to-end upload test script
 * 1. Calls /api/auth/abha/init  -> gets txnId
 * 2. Calls /api/auth/abha/verify -> gets JWT + patientId
 * 3. Uploads JPG, PNG, PDF to /api/documents/upload
 */

require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const app = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = 9999; // Use a separate port so we don't clash

const log = (label, data) => {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  ${label}`);
  console.log('═'.repeat(60));
  console.log(JSON.stringify(data, null, 2));
};

// ─── tiny HTTP helpers ────────────────────────────────────────

function postJSON(path, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const opts = {
      hostname: 'localhost', port: PORT, path, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
    };
    const req = http.request(opts, (res) => {
      let raw = '';
      res.on('data', d => raw += d);
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function postMultipart(urlPath, filePath, patientId, documentType, token) {
  return new Promise((resolve, reject) => {
    const boundary = `----FormBoundary${Date.now()}`;
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const ext = path.extname(fileName).toLowerCase();
    const mimeMap = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' };
    const mimeType = mimeMap[ext] || 'application/octet-stream';

    const parts = [];
    // patientId
    parts.push(
      `--${boundary}\r\nContent-Disposition: form-data; name="patientId"\r\n\r\n${patientId}`
    );
    // documentType
    parts.push(
      `--${boundary}\r\nContent-Disposition: form-data; name="documentType"\r\n\r\n${documentType}`
    );

    const header = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\nContent-Type: ${mimeType}\r\n\r\n`;
    const footer = `\r\n--${boundary}--\r\n`;

    const bodyBuf = Buffer.concat([
      Buffer.from(parts.join('\r\n') + '\r\n', 'utf8'),
      Buffer.from(header, 'utf8'),
      fileBuffer,
      Buffer.from(footer, 'utf8')
    ]);

    const opts = {
      hostname: 'localhost', port: PORT, path: urlPath, method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': bodyBuf.length,
        'Authorization': `Bearer ${token}`
      }
    };

    const req = http.request(opts, (res) => {
      let raw = '';
      res.on('data', d => raw += d);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch(e) { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    req.on('error', reject);
    req.write(bodyBuf);
    req.end();
  });
}

// ─── Main ─────────────────────────────────────────────────────

async function run() {
  await connectDB();
  const server = http.createServer(app);
  await new Promise(r => server.listen(PORT, r));
  console.log(`\n🚀 Test server started on port ${PORT}`);

  try {
    // ── Step 1: init ABHA ────────────────────────────────────
    const initRes = await postJSON('/api/auth/abha/init', { abhaNumber: '91-0000-0000-0001' });
    log('STEP 1 — /api/auth/abha/init', initRes);
    if (!initRes.body.data?.txnId) throw new Error('init failed: no txnId');
    const { txnId } = initRes.body.data;

    // ── Step 2: verify ABHA ──────────────────────────────────
    const verifyRes = await postJSON('/api/auth/abha/verify', { txnId, otp: '123456' });
    log('STEP 2 — /api/auth/abha/verify', verifyRes);
    if (!verifyRes.body.data?.token) throw new Error('verify failed: no token');
    const { token } = verifyRes.body.data;
    const patientId = verifyRes.body.data.patient.id;
    console.log(`\n✅ Authenticated. patientId = ${patientId}`);

    // ── Step 3: upload JPG ───────────────────────────────────
    const jpgRes = await postMultipart(
      '/api/documents/upload',
      path.join(__dirname, 'uploads/dummy/JPG_DUMMY.jpg'),
      patientId, 'prescription', token
    );
    log('STEP 3 — Upload JPG (prescription)', jpgRes);

    // ── Step 4: upload PNG ───────────────────────────────────
    const pngRes = await postMultipart(
      '/api/documents/upload',
      path.join(__dirname, 'uploads/dummy/PNG_DUMMY.png'),
      patientId, 'lab-report', token
    );
    log('STEP 4 — Upload PNG (lab-report)', pngRes);

    // ── Step 5: upload PDF ───────────────────────────────────
    const pdfRes = await postMultipart(
      '/api/documents/upload',
      path.join(__dirname, 'uploads/dummy/pdf-sample_0.pdf'),
      patientId, 'discharge-summary', token
    );
    log('STEP 5 — Upload PDF (discharge-summary)', pdfRes);

    // ── Summary ──────────────────────────────────────────────
    console.log('\n\n' + '█'.repeat(60));
    console.log('  UPLOAD SUMMARY');
    console.log('█'.repeat(60));
    for (const [label, result] of [
      ['JPG → prescription', jpgRes],
      ['PNG → lab-report', pngRes],
      ['PDF → discharge-summary', pdfRes]
    ]) {
      const ok = result.status === 201;
      console.log(`  ${ok ? '✅' : '❌'} ${label} — HTTP ${result.status}`);
      if (ok) console.log(`     fileUrl: ${result.body.data.fileUrl}`);
      else console.log(`     error: ${JSON.stringify(result.body)}`);
    }
    console.log('█'.repeat(60) + '\n');

  } catch (err) {
    console.error('\n❌ Fatal error during test:', err.message);
  } finally {
    server.close(() => {
      console.log('Test server closed.');
      process.exit(0);
    });
  }
}

run().catch(err => { console.error(err); process.exit(1); });
