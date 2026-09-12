const morgan = require('morgan');

// Custom middleware to log requests before they are processed (helpful for crashes)
const requestLogger = (req, res, next) => {
  console.log(`[Incoming Request] ${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  next();
};

// Morgan setup for development
const morganLogger = morgan('dev');

module.exports = {
  requestLogger,
  morganLogger
};
