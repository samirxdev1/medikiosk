const cloudinary = require('../config/cloudinary');

exports.uploadDocument = async (fileBuffer, originalName, mimeType, patientId, documentType) => {
  return new Promise((resolve, reject) => {
    // We wrap upload_stream in a Promise because it uses a callback pattern
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `medikiosk/documents/${patientId}`,
        public_id: `${documentType}_${Date.now()}`,
        resource_type: 'auto',
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve({
          fileUrl: result.secure_url,
          cloudinaryPublicId: result.public_id
        });
      }
    );

    // Write the buffer to the upload stream
    uploadStream.end(fileBuffer);
  });
};
