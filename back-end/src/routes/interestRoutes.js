// src/routes/interestRoutes.js
const express = require('express');
const router = express.Router();
const interestController = require('../controllers/interestController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
const { canCreateInterest, canUpdateInterest } = require('../middleware/propertyGuards');
const {
  validateInterest,
  validateInterestStatus,
  validateMongoId,
  handleValidationErrors,
} = require('../middleware/validationMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

// ==================== ALL ROUTES REQUIRE AUTHENTICATION ====================
router.use(protect);
router.use(apiLimiter);

// ==================== CREATE INTEREST ====================

// Create new interest request for a property
router.post(
  '/',
  canCreateInterest,
  validateInterest(),
  handleValidationErrors,
  interestController.createInterest
);

// ==================== GET INTERESTS ====================

// Get current user's interests
router.get('/my', interestController.getMyInterests);
router.get('/my/stats', protect, interestController.getMyInterestsStats);

// Check for existing interest on a property
router.get('/check', async (req, res, next) => {
  try {
    const result = await interestController.checkDuplicateInterest(req.query.propertyId, req.user.id);
    res.json({ success: true, isDuplicate: result });
  } catch (error) {
    next(error);
  }
});

// Cancel interest (set status to cancelled)
router.put(
  '/:id/cancel',
  validateMongoId('id'),
  handleValidationErrors,
  canUpdateInterest,
  (req, res, next) => {
    req.body.status = 'cancelled';
    next();
  },
  interestController.updateInterestStatus
);

// Get all interests for a specific property (owner only)
router.get(
  '/property/:propertyId',
  validateMongoId('propertyId'),
  handleValidationErrors,
  interestController.getPropertyInterests
);

// Get single interest by ID
router.get(
  '/:interestId',
  validateMongoId('interestId'),
  handleValidationErrors,
  interestController.getInterestById
);

// ==================== UPDATE INTEREST STATUS ====================

// Update interest status (accept/reject/cancel/complete)
router.put(
  '/:interestId/status',
  validateMongoId('interestId'),
  canUpdateInterest,
  validateInterestStatus(),
  handleValidationErrors,
  interestController.updateInterestStatus
);

// ==================== STATISTICS ROUTES ====================

// Get interest statistics for property owner
router.get('/stats/owner', interestController.getInterestStats);

// ==================== ADMIN ROUTES ====================

// Admin only: Get all interests (for moderation)
// router.get(
//   '/admin/all',
//   restrictTo('admin'),
//   interestController.getAllInterests
// );

// Admin only: Bulk update interest status
// router.put(
//   '/admin/bulk-status',
//   restrictTo('admin'),
//   interestController.bulkUpdateInterestStatus
// );

module.exports = router;