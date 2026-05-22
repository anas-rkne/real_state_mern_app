// src/middleware/validationMiddleware.js
const { body, param, query, validationResult } = require('express-validator');

// @desc    Handle validation errors
// @access  Middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
        value: err.value,
      })),
    });
  }
  
  next();
};

// @desc    Validate user registration
// @access  Public
const validateRegister = () => [
  body('name')
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  
  body('email')
    .isEmail().withMessage('Please provide a valid email'),
  
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/[0-9]/).withMessage('Password must contain a number'),
  
  body('phone').optional().isLength({ min: 10, max: 15 }),
  
  body('role').optional().trim().isIn(['user', 'owner', 'broker']),

  handleValidationErrors,
];
// @desc    Validate user login
// @access  Public
const validateLogin = () => [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .trim(),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  
  handleValidationErrors,
];

const validateProperty = (isUpdate = false) => {
  const parseJsonFields = (req, res, next) => {
    if (req.body.location && typeof req.body.location === 'string') {
      try { req.body.location = JSON.parse(req.body.location); } catch (e) {}
    }
    if (req.body.specs && typeof req.body.specs === 'string') {
      try { req.body.specs = JSON.parse(req.body.specs); } catch (e) {}
    }
    if (req.body.features && typeof req.body.features === 'string') {
      try { req.body.features = JSON.parse(req.body.features); } catch (e) {}
    }
    next();
  };

  const baseValidation = [
    parseJsonFields,
    body('title')
      .notEmpty().withMessage('Title is required')
      .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters')
      .trim(),
    body('description')
      .notEmpty().withMessage('Description is required')
      .isLength({ max: 5000 }).withMessage('Description cannot exceed 5000 characters')
      .trim(),
    body('price')
      .notEmpty().withMessage('Price is required')
      .isNumeric().withMessage('Price must be a number')
      .isFloat({ min: 0 }).withMessage('Price cannot be negative'),
    body('type')
      .notEmpty().withMessage('Property type is required')
      .isIn(['sale', 'rent']).withMessage('Type must be either "sale" or "rent"'),
    body('location.city')
      .notEmpty().withMessage('City is required')
      .trim(),
    body('location.area')
      .notEmpty().withMessage('Area/District is required')
      .trim(),
    body('specs.area')
      .notEmpty().withMessage('Property area is required')
      .isNumeric().withMessage('Area must be a number')
      .isFloat({ min: 1 }).withMessage('Area must be at least 1 square meter'),
    handleValidationErrors,
  ];

  return isUpdate
    ? [parseJsonFields, handleValidationErrors]
    : baseValidation;
};

// @desc    Validate property status update
// @access  Private
const validatePropertyStatus = () => [
  body('newStatus')
    .notEmpty()
    .withMessage('New status is required')
    .isIn(['draft', 'published', 'negotiation', 'reserved', 'sold', 'rented', 'archived'])
    .withMessage('Invalid status value'),
  
  handleValidationErrors,
];

// @desc    Validate interest creation
// @access  Private
const validateInterest = () => [
  body('propertyId')
    .notEmpty()
    .withMessage('Property ID is required')
    .isMongoId()
    .withMessage('Invalid property ID format'),
  
  body('message')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Message cannot exceed 500 characters')
    .trim(),
  
  body('proposedPrice')
    .optional()
    .isNumeric()
    .withMessage('Proposed price must be a number')
    .isFloat({ min: 0 })
    .withMessage('Proposed price cannot be negative'),
  
  body('preferredVisitDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format')
    .toDate(),
  
  handleValidationErrors,
];

// @desc    Validate interest status update
// @access  Private
const validateInterestStatus = () => [
  body('newStatus')
    .notEmpty()
    .withMessage('New status is required')
    .isIn(['accepted', 'rejected', 'cancelled', 'completed'])
    .withMessage('Invalid status value'),
  
  body('responseMessage')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Response message cannot exceed 500 characters'),
  
  handleValidationErrors,
];

// @desc    Validate message creation
// @access  Private
const validateMessage = () => [
  body('content')
    .notEmpty()
    .withMessage('Message content is required')
    .isLength({ max: 2000 })
    .withMessage('Message cannot exceed 2000 characters')
    .trim(),
  
  body('messageType')
    .optional()
    .isIn(['text', 'image', 'file', 'location', 'contact', 'offer'])
    .withMessage('Invalid message type'),
  
  body('replyToId')
    .optional()
    .isMongoId()
    .withMessage('Invalid replyTo ID format'),
  
  body('attachments')
    .optional()
    .isArray()
    .withMessage('Attachments must be an array'),
  
  handleValidationErrors,
];

// @desc    Validate city creation/update
// @access  Private (Admin only)
const validateCity = () => [
  body('name')
    .notEmpty()
    .withMessage('City name is required')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('City name must be between 2 and 50 characters'),
  
  body('nameAr')
    .notEmpty()
    .withMessage('Arabic city name is required')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Arabic city name must be between 2 and 50 characters'),
  
  body('region')
    .notEmpty()
    .withMessage('Region is required')
    .trim(),
  
  body('areas')
    .optional()
    .isArray()
    .withMessage('Areas must be an array'),
  
  body('coordinates')
    .optional()
    .isArray({ min: 2, max: 2 })
    .withMessage('Coordinates must be [longitude, latitude]'),
  
  body('description')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  
  body('population')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Population must be a positive integer'),
  
  body('featured')
    .optional()
    .isBoolean()
    .withMessage('Featured must be a boolean'),
  
  handleValidationErrors,
];

// @desc    Validate report creation
// @access  Private
const validateReport = () => [
  body('targetType')
    .notEmpty()
    .withMessage('Target type is required')
    .isIn(['property', 'user', 'message', 'review', 'conversation'])
    .withMessage('Invalid target type'),
  
  body('targetId')
    .notEmpty()
    .withMessage('Target ID is required')
    .isMongoId()
    .withMessage('Invalid target ID format'),
  
  body('reason')
    .notEmpty()
    .withMessage('Reason is required')
    .trim()
    .isLength({ max: 200 })
    .withMessage('Reason cannot exceed 200 characters'),
  
  body('description')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters')
    .trim(),
  
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn([
      'spam', 'fraud', 'inappropriate_content', 'offensive_language',
      'fake_listing', 'duplicate', 'wrong_category', 'price_mismatch',
      'harassment', 'illegal_activity', 'other'
    ])
    .withMessage('Invalid category'),
  
  handleValidationErrors,
];

// @desc    Validate pagination query parameters
// @access  Public
const validatePagination = () => [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt(),
  
  query('sort')
    .optional()
    .trim(),
  
  handleValidationErrors,
];

// @desc    Validate MongoDB ID parameter
// @access  Public
const validateMongoId = (paramName = 'id') => [
  param(paramName)
    .isMongoId()
    .withMessage(`Invalid ${paramName} format`),
  
  handleValidationErrors,
];

// @desc    Validate email for forgot password
// @access  Public
const validateEmail = () => [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail()
    .trim(),
  
  handleValidationErrors,
];

// @desc    Validate reset password
// @access  Public
const validateResetPassword = () => [
  body('resetToken')
    .notEmpty()
    .withMessage('Reset token is required'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('Password must contain at least one letter and one number'),
  
  handleValidationErrors,
];

// @desc    Validate change password
// @access  Private
const validateChangePassword = () => [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('New password must contain at least one letter and one number'),
  
  handleValidationErrors,
];

// @desc    Validate user profile update
// @access  Private
const validateUpdateProfile = () => [
  body('name')
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .trim(),
  
  body('phone')
    .optional()
    .matches(/^[0-9]{10,15}$/)
    .withMessage('Phone number must be between 10 and 15 digits'),
  
  body('bio')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Bio cannot exceed 500 characters')
    .trim(),
  
  body('company')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Company name cannot exceed 100 characters')
    .trim(),
  
  handleValidationErrors,
];

// @desc    Validate notification query filters
// @access  Private
const validateNotificationFilters = () => [
  query('type')
    .optional()
    .isIn(['interest', 'message', 'system', 'promotion', 'property_status', 'payment', 'review', 'verification'])
    .withMessage('Invalid notification type'),
  
  query('priority')
    .optional()
    .isIn(['low', 'medium', 'high', 'urgent'])
    .withMessage('Invalid priority level'),
  
  query('read')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('Read must be true or false'),
  
  handleValidationErrors,
];

module.exports = {
  // Main error handler
  handleValidationErrors,
  
  // Auth validations
  validateRegister,
  validateLogin,
  validateEmail,
  validateResetPassword,
  validateChangePassword,
  validateUpdateProfile,
  
  // Property validations
  validateProperty,
  validatePropertyStatus,
  
  // Interest validations
  validateInterest,
  validateInterestStatus,
  
  // Message validation
  validateMessage,
  
  // City validation
  validateCity,
  
  // Report validation
  validateReport,
  
  // Common validations
  validatePagination,
  validateMongoId,
  validateNotificationFilters,
};