// src/routes/authRoutes.js
const express = require('express');
const router = express.Router();
const { uploadProfileAvatar, handleMulterError } = require('../middleware/uploadMiddleware');
const { uploadAvatar } = require('../controllers/authController');
const {
  register,
  login,
  logout,
  verifyEmail,
  forgotPassword,
  resetPassword,
  getMe,
  updateMe,
  changePassword,
  resendVerificationEmail,
} = require('../controllers/authController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
const {
  validateRegister,
  validateLogin,
  validateEmail,
  validateResetPassword,
  validateChangePassword,
  validateUpdateProfile,
  handleValidationErrors,
} = require('../middleware/validationMiddleware');
const { authLimiter, strictLimiter } = require('../middleware/rateLimiter');

// ==================== PUBLIC ROUTES ====================

// Register new user (with rate limiting)
router.post(
  '/register',
  authLimiter,
  validateRegister(),
  handleValidationErrors,
  register
);

// Login user (with rate limiting)
router.post(
  '/login',
  authLimiter,
  validateLogin(),
  handleValidationErrors,
  login

  
);

// ==================== AVATAR UPLOAD ====================



// Upload profile avatar
router.post(
  '/avatar',
  protect,
  uploadProfileAvatar,
  handleMulterError,
  uploadAvatar
);
// Verify email
router.get('/verify-email', verifyEmail);

// Forgot password (with strict rate limiting)
router.post(
  '/forgot-password',
  strictLimiter,
  validateEmail(),
  handleValidationErrors,
  forgotPassword
);

// Reset password (with strict rate limiting)
router.post(
  '/reset-password',
  strictLimiter,
  validateResetPassword(),
  handleValidationErrors,
  resetPassword
);

// ==================== PRIVATE ROUTES ====================

// All routes below require authentication
router.use(protect);

// Logout
router.get('/logout', logout);

// Get current user profile
router.get('/me', getMe);

// Update user profile
router.put(
  '/me',
  validateUpdateProfile(),
  handleValidationErrors,
  updateMe
);

// Change password
router.put(
  '/change-password',
  validateChangePassword(),
  handleValidationErrors,
  changePassword
);

// Resend verification email
router.post('/resend-verification', resendVerificationEmail);

// ==================== ADMIN ROUTES ====================

// Example admin-only route (commented for now)
// router.get('/admin-only', restrictTo('admin'), (req, res) => {
//   res.json({ success: true, message: 'Welcome admin!' });
// });

// ==================== TEST ROUTES ====================

// Test route for optional auth (for development)
if (process.env.NODE_ENV === 'development') {
  const { optionalAuth } = require('../middleware/authMiddleware');
  
  router.get('/test-optional', optionalAuth, (req, res) => {
    res.json({
      success: true,
      user: req.user || null,
      message: req.user ? 'Authenticated' : 'Not authenticated',
    });
  });
}

module.exports = router;