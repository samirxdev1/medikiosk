const multer = require('multer');

// Use memoryStorage
const storage = multer.memoryStorage();

// File validation
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('INVALID_FILE_TYPE');
    err.code = 'INVALID_FILE_TYPE';
    cb(err, false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter
});

// Wrap the upload middleware to catch Multer errors specifically
const handleUpload = (req, res, next) => {
  const uploadSingle = upload.single('file');
  uploadSingle(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
         if (err.code === 'LIMIT_FILE_SIZE') {
           return res.status(413).json({ success: false, error: 'FILE_TOO_LARGE', message: 'File exceeds 5MB limit' });
         }
         return res.status(400).json({ success: false, error: err.code, message: err.message });
      }
      if (err.code === 'INVALID_FILE_TYPE') {
         return res.status(400).json({ success: false, error: 'INVALID_FILE_TYPE', message: 'Invalid file type. Only JPEG, PNG, and PDF are allowed.' });
      }
      return next(err);
    }
    next();
  });
};

module.exports = { handleUpload };
