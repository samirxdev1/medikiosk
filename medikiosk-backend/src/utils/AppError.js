/**
 * Custom Error class for the MediKiosk API.
 * ALL controllers going forward should throw AppError instances instead of plain objects,
 * so errorHandler.js can rely on err.errorCode and err.statusCode consistently existing.
 */
class AppError extends Error {
  constructor(errorCode, statusCode, message) {
    super(message);
    this.errorCode = errorCode;
    this.statusCode = statusCode;
    
    // Ensure the name of this error is the same as the class name
    this.name = this.constructor.name;
    
    // Capturing stack trace, excluding constructor call from it
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
