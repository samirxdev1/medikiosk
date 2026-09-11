const vision = require('@google-cloud/vision');

// The Google Cloud Vision API client.
// Authentication is handled automatically via GOOGLE_APPLICATION_CREDENTIALS env var,
// which points to the service account JSON key file.
// Service account needs "Cloud Vision API User" (roles/cloudvision.viewer) role.
// Free tier: 1000 units/month — each image processed counts as 1 unit.
// NEVER commit the service account key file — add it to .gitignore.

let visionClient;
try {
  visionClient = new vision.ImageAnnotatorClient();
  console.log('Google Vision API client initialized');
} catch (error) {
  console.warn('Google Vision API client initialization failed:', error.message);
}

module.exports = { visionClient };
