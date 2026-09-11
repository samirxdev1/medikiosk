require('dotenv').config();
const http = require('http');
const fs   = require('fs');
const path = require('path');
const app       = require('./src/app');
const connectDB = require('./src/config/db');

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

async function run() {
  await connectDB();
  const server = http.createServer(app);
  await new Promise(r => server.listen(PORT, r));

  try {
    const initRes    = await req('POST', '/api/auth/abha/init', { body: { abhaNumber: '91-0000-0000-0004' }, contentType: 'application/json' });
    const { txnId }  = initRes.body.data;
    const verifyRes  = await req('POST', '/api/auth/abha/verify', { body: { txnId, otp: '123456' }, contentType: 'application/json' });
    const { token }  = verifyRes.body.data;
    const patientId  = verifyRes.body.data.patient.id;

    console.log('Uploading PDF...');
    const pdfUp = await postMultipart('/api/documents/upload', path.join(__dirname,'uploads/dummy/pdf-sample_0.pdf'), patientId, 'discharge-summary', token);
    const pdfId = pdfUp.body.data?.documentId;
    
    console.log('Document uploaded. ID:', pdfId);
    console.log('Running OCR via Gemini...');

    const t4 = await req('POST', `/api/documents/${pdfId}/process`, { token });
    
    if (t4.status === 200) {
        const outputPath = path.join(__dirname, 'temp_ocr_pdf_output.txt');
        fs.writeFileSync(outputPath, t4.body.data.ocrRawText);
        console.log(`\n✅ SUCCESS! Output saved to: ${outputPath}`);
    } else {
        console.log('\n❌ FAILED:', JSON.stringify(t4.body, null, 2));
    }
  } catch (err) {
    console.error(err);
  } finally {
    server.close(() => process.exit(0));
  }
}
run();
