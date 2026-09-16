const axios = require('axios');
const fs = require('fs');
const gTTS = require('node-gtts');
const FormData = require('form-data');
const path = require('path');

const BASE_URL = 'http://localhost:3000/api';

async function generateAudio(text, lang, filename) {
  return new Promise((resolve, reject) => {
    const gtts = gTTS(lang);
    const filepath = path.join(__dirname, filename);
    gtts.save(filepath, text, (err) => {
      if (err) return reject(err);
      resolve(filepath);
    });
  });
}

async function test() {
  try {
    console.log('1. Registering new patient to get token...');
    const registerRes = await axios.post(`${BASE_URL}/patient/register-new`, {
      name: `Test Patient ${Date.now()}`,
      mobile: `999${Math.floor(Math.random() * 10000000).toString().padStart(7, '0')}`,
      gender: 'M',
      dateOfBirth: '1990-01-01'
    });
    
    const token = registerRes.data.data.token;
    const patientId = registerRes.data.data.patientId;
    console.log('Token acquired.');

    // --- FIX 2 TEST: STT ---
    console.log('\n2. Testing STT (Hindi)...');
    const hindiAudioPath = await generateAudio('मुझे साँस लेने में तकलीफ हो रही है', 'hi', 'test_hi.mp3');
    
    const formDataHi = new FormData();
    formDataHi.append('audio', fs.createReadStream(hindiAudioPath), 'test_hi.mp3');
    formDataHi.append('languageCode', 'hi-IN');
    
    const sttHiRes = await axios.post(`${BASE_URL}/voice/transcribe`, formDataHi, {
      headers: {
        'Authorization': `Bearer ${token}`,
        ...formDataHi.getHeaders()
      }
    });
    console.log('Hindi STT Result:', sttHiRes.data.data.transcribedText);

    console.log('\n3. Testing STT (English)...');
    const enAudioPath = await generateAudio('I have a severe headache.', 'en', 'test_en.mp3');
    
    const formDataEn = new FormData();
    formDataEn.append('audio', fs.createReadStream(enAudioPath), 'test_en.mp3');
    formDataEn.append('languageCode', 'en-IN');
    
    const sttEnRes = await axios.post(`${BASE_URL}/voice/transcribe`, formDataEn, {
      headers: {
        'Authorization': `Bearer ${token}`,
        ...formDataEn.getHeaders()
      }
    });
    console.log('English STT Result:', sttEnRes.data.data.transcribedText);

    // --- FIX 1 & 3 TEST: Converse Next and Red Flag Timeout ---
    console.log('\n4. Starting visit...');
    const visitRes = await axios.post(`${BASE_URL}/visit/start`, {
      patientId,
      department: 'general-medicine'
    }, { headers: { 'Authorization': `Bearer ${token}` } });
    const visitId = visitRes.data.data.visitId;

    console.log('5. Starting conversation...');
    const startRes = await axios.post(`${BASE_URL}/converse/start`, {
      visitId,
      chiefComplaint: 'chest pain'
    }, { headers: { 'Authorization': `Bearer ${token}` } });
    const conversationId = startRes.data.data.conversationId;

    console.log('6. Testing /converse/next with Red Flag (measuring time)...');
    const startTime = Date.now();
    const nextRes = await axios.post(`${BASE_URL}/converse/next`, {
      conversationId,
      answer: 'I cannot breathe properly and my chest feels heavy',
      inputMode: 'text'
    }, { headers: { 'Authorization': `Bearer ${token}` } });
    const duration = Date.now() - startTime;
    
    console.log(`Time taken: ${duration}ms`);
    console.log('Next Question:', nextRes.data.data.question);
    console.log('Is Red Flag?', nextRes.data.data.isRedFlag);
    console.log('Red Flag Symptom:', nextRes.data.data.redFlagSymptom);

  } catch (error) {
    console.error('Error in test:', error.response?.data || error.message);
  }
}

test();
