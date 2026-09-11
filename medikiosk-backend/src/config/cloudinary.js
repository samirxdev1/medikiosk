const cloudinary = require('cloudinary').v2;

// Initialize Cloudinary SDK using credentials from .env
// Account setup at cloudinary.com (free tier)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

module.exports = cloudinary;
