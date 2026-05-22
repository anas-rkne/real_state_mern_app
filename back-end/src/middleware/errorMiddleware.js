// src/middleware/errorMiddleware.js

// ==================== CUSTOM ERROR CLASS ====================

// @desc    Custom error class for operational errors
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    
    // Capture stack trace
    Error.captureStackTrace(this, this.constructor);
  }
}

// ==================== ERROR HANDLERS FOR DATABASE ====================

// @desc    Handle MongoDB CastError (invalid ID)
const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return new AppError(message, 400);
};

// @desc    Handle MongoDB duplicate key error (E11000)
const handleDuplicateFieldsDB = (err) => {
  const field = Object.keys(err.keyPattern)[0];
  const value = err.keyValue[field];
  const message = `Duplicate field value: "${value}". Please use another value for ${field}.`;
  return new AppError(message, 400);
};

// @desc    Handle Mongoose validation error
const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map(el => el.message);
  const message = `Invalid input data. ${errors.join('. ')}`;
  return new AppError(message, 400);
};

// ==================== ERROR HANDLERS FOR JWT ====================

// @desc    Handle JWT invalid token error
const handleJWTError = () => {
  return new AppError('Invalid token. Please log in again.', 401);
};

// @desc    Handle JWT expired token error
const handleJWTExpiredError = () => {
  return new AppError('Your token has expired. Please log in again.', 401);
};

// ==================== PRODUCTION/DEVELOPMENT RESPONSES ====================

// @desc    Send error response in development environment
const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    success: false,
    message: err.message,
    error: err,
    stack: err.stack,
  });
};

// @desc    Send error response in production environment
const sendErrorProd = (err, res) => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  } else {
    // Programming or other unknown error: don't leak error details
    console.error('ERROR 💥:', err);
    
    res.status(500).json({
      success: false,
      message: 'Something went wrong!',
    });
  }
};

// ==================== MAIN ERROR HANDLER ====================

// @desc    Global error handling middleware
const errorHandler = (err, req, res, next) => {
  // Log error to console (could be replaced with logging service)
  console.error('Error:', {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    ip: req.ip,
    statusCode: err.statusCode || 500,
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || 500;

  // Handle specific MongoDB errors
  if (err.name === 'CastError') {
    error = handleCastErrorDB(err);
  }
  
  if (err.code === 11000) {
    error = handleDuplicateFieldsDB(err);
  }
  
  if (err.name === 'ValidationError') {
    error = handleValidationErrorDB(err);
  }
  
  if (err.name === 'JsonWebTokenError') {
    error = handleJWTError();
  }
  
  if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError();
  }

  // Handle multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    error = new AppError('File too large. Maximum size is 10MB.', 400);
  }
  
  if (err.code === 'LIMIT_FILE_COUNT') {
    error = new AppError('Too many files uploaded.', 400);
  }
  
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    error = new AppError('Unexpected field name for file upload.', 400);
  }

  // Send response based on environment
  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, res);
  } else {
    sendErrorProd(error, res);
  }
};

// ==================== ASYNC WRAPPER ====================

// @desc    Wrapper for async route handlers to avoid try-catch blocks
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

// ==================== 404 NOT FOUND HANDLER ====================

// @desc    Handle 404 - Route not found
const notFound = (req, res, next) => {
  const error = new AppError(`Cannot find ${req.originalUrl} on this server`, 404);
  next(error);
};

// ==================== EXPORTS ====================

module.exports = {
  AppError,
  errorHandler,
  catchAsync,
  notFound,
  handleCastErrorDB,
  handleDuplicateFieldsDB,
  handleValidationErrorDB,
  handleJWTError,
  handleJWTExpiredError,
};