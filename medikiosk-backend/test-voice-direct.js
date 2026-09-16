require('dotenv').config();
const { transcribeAudio } = require('./src/services/voiceService');
const fs = require('fs');
const gTTS = require('node-gtts');
const path = require('path');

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

async function run() {
  try {
    const hindiAudioPath = await generateAudio('मुझे सांस लेने में तकलीफ़ हो रही है', 'hi', 'test_hi.mp3');
    const audioBuffer = fs.readFileSync(hindiAudioPath);
    console.log('Testing STT with key:', process.env.SARVAM_API_KEY);
    const result = await transcribeAudio(audioBuffer, 'test_hi.mp3', 'hi-IN');
    console.log('Result:', result);
  } catch (err) {
    console.error('Error:', err);
  }
}
run();
