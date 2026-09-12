// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // If response headers have already been sent, delegate to Express's default error handler
  if (res.headersSent) {
    return next(err);
  }

  // Determine status code and error code
  const statusCode = err.statusCode || 500;
  const errorCode = err.errorCode || 'INTERNAL_SERVER_ERROR';

  // Server-side logging of the full error
  console.error(`[Error] ${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  console.error(err.stack || err);

  // Determine safe message
  let safeMessage = "An unexpected error occurred.";
  if (err.statusCode && err.statusCode < 500) {
    // If it's a client error (e.g. validation), it's safe to send the message
    safeMessage = err.message;
  } else if (err.isOperational) {
    // Or if we specifically mark it as operational/safe
    safeMessage = err.message;
  }

  // Send the standard error response
  res.status(statusCode).json({
    success: false,
    error: errorCode,
    message: safeMessage,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
