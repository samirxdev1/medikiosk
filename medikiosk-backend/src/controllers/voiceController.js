const multer = require('multer');
const { transcribeAudio, synthesizeSpeech } = require('../services/voiceService');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept common audio types
    const allowedTypes = ['audio/wav', 'audio/mpeg', 'audio/mp3', 'audio/webm'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('INVALID_AUDIO_FORMAT', 400, 'Invalid audio format. Allowed: wav, mpeg, mp3, webm'), false);
    }
  }
}).single('audio');

exports.transcribe = (req, res, next) => {
  upload(req, res, async (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('AUDIO_TOO_LARGE', 413, 'Audio file exceeds the 10MB limit'));
      }
      return next(err);
    }

    try {
      const audioFile = req.file;
      const { languageCode } = req.body;

      if (!audioFile) {
        throw new AppError('NO_AUDIO_PROVIDED', 400, 'No audio file provided in request');
      }

      if (!languageCode) {
        throw new AppError('MISSING_LANGUAGE_CODE', 400, 'languageCode is required');
      }

      const transcribedText = await transcribeAudio(audioFile.buffer, audioFile.originalname, languageCode);

      // We always return 200 even if transcript is empty (silent audio)
      sendSuccess(res, { transcribedText }, 'Transcription completed', 200);

    } catch (error) {
      next(error);
    }
  });
};

exports.synthesize = async (req, res, next) => {
  try {
    const { text, languageCode } = req.body;

    if (!text || !languageCode) {
      throw new AppError('MISSING_REQUIRED_FIELD', 400, 'text and languageCode are required');
    }

    if (text.length > 2000) {
      throw new AppError('TEXT_TOO_LONG', 400, 'Text exceeds the maximum length of 2000 characters');
    }

    const { audioBase64, fallbackUsed, actualLanguageUsed } = await synthesizeSpeech(text, languageCode);

    sendSuccess(res, {
      audioBase64,
      fallbackUsed,
      actualLanguageUsed
    }, 'Speech synthesized', 200);

  } catch (error) {
    next(error);
  }
};
