const sendSuccess = (res, data, message = 'Success', statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    data,
    message
  });
};

const sendError = (res, error_code, message = 'An error occurred', statusCode = 500) => {
  res.status(statusCode).json({
    success: false,
    error: error_code,
    message
  });
};

module.exports = {
  sendSuccess,
  sendError
};
