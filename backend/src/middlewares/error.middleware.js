import logger from '../utils/logger.js';
import ApiError from '../utils/ApiError.js';

export const errorHandler = (err, req, res, next) => {
  let error = err;

  // Convert MongoDB / Mongoose Validation Errors to clean ApiError instances
  if (!(error instanceof ApiError)) {
    const statusCode = 
      error.name === 'ValidationError' || error.name === 'CastError' ? 400 : 500;
    const message = error.message || 'Internal Server Error';
    error = new ApiError(statusCode, message, false, err.stack);
  }

  const { statusCode, message } = error;

  // Log error description using winston
  logger.error(`[${req.method}] ${req.path} - HTTP Status: ${statusCode} - Msg: ${message}`);
  
  if (process.env.NODE_ENV === 'development' && err.stack) {
    logger.error(err.stack);
  }

  // Format clean response
  return res.status(statusCode).json({
    status: 'error',
    statusCode,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
  });
};

export default errorHandler;
