// src/middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');

// ==================== GENERAL LIMITER ====================
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==================== AUTH LIMITER ====================
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==================== API LIMITER ====================
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  message: {
    success: false,
    message: 'Too many requests, please slow down.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==================== STRICT LIMITER ====================
const strictLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  message: {
    success: false,
    message: 'Too many requests for this sensitive operation, please try again after 1 hour.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==================== PROPERTY LIMITER ====================
const propertyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  message: {
    success: false,
    message: 'Too many property operations, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==================== SEARCH LIMITER ====================
const searchLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  message: {
    success: false,
    message: 'Too many search requests, please wait a moment.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==================== UPLOAD LIMITER ====================
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  message: {
    success: false,
    message: 'Too many upload requests, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==================== MESSAGE LIMITER ====================
const messageLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  message: {
    success: false,
    message: 'Too many messages, please slow down.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  limiter,
  authLimiter,
  apiLimiter,
  strictLimiter,
  propertyLimiter,
  searchLimiter,
  uploadLimiter,
  messageLimiter,
};