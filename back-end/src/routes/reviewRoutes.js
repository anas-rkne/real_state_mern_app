// src/routes/reviewRoutes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');
const {
  createReview,
  getPropertyReviews,
  getMyReviews,
  getOwnerReviews,
  updateReview,
  deleteReview,
  toggleLikeReview,
  reportReview,
  getReviewStats,
} = require('../controllers/reviewController');
const {
  validateMongoId,
  handleValidationErrors,
} = require('../middleware/validationMiddleware');

// ==================== PUBLIC ROUTES ====================
router.get('/property/:propertyId', getPropertyReviews);
router.get('/property/:propertyId/stats', getReviewStats);

// ==================== PROTECTED ROUTES ====================
router.use(protect);
router.use(apiLimiter);

// CRUD operations
router.post('/', createReview);
router.get('/my-reviews', getMyReviews);
router.get('/owner-reviews', getOwnerReviews);
router.put('/:id', validateMongoId('id'), handleValidationErrors, updateReview);
router.delete('/:id', validateMongoId('id'), handleValidationErrors, deleteReview);

// Interactions
router.post('/:id/like', validateMongoId('id'), handleValidationErrors, toggleLikeReview);
router.post('/:id/report', validateMongoId('id'), handleValidationErrors, reportReview);

module.exports = router;