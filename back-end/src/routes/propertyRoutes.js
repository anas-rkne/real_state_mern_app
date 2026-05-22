// src/routes/propertyRoutes.js
const express = require('express');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const { protect, optionalAuth, restrictTo } = require('../middleware/authMiddleware');
const {
  canEditProperty,
  canChangeStatus,
  canDeleteProperty,
} = require('../middleware/propertyGuards');
const {
  validateProperty,
  validatePropertyStatus,
  validateMongoId,
  handleValidationErrors,
} = require('../middleware/validationMiddleware');
const {
  uploadPropertyImages,
  handleMulterError,
} = require('../middleware/uploadMiddleware');
const { apiLimiter, propertyLimiter } = require('../middleware/rateLimiter');

// ==================== PUBLIC ROUTES ====================

// Get all properties with filtering and pagination
router.get('/', optionalAuth, propertyController.getProperties);

// Get most viewed properties
router.get('/most-viewed', propertyController.getMostViewedProperties);

// Get nearby properties by coordinates (public)
router.get('/nearby', propertyController.getNearbyProperties);

// Get public stats for homepage
router.get('/stats/public', propertyController.getPublicStats);

// Get user's favorite properties (requires auth)
router.get('/favorites/list', protect, propertyController.getFavorites);

// Check if property is in user's favorites
router.get('/favorites/check/:id', protect, async (req, res, next) => {
  try {
    const propertyId = req.params.id;
    const user = req.user;
    const isFavorite = user.favorites?.includes(propertyId) || false;
    res.json({ success: true, isFavorite });
  } catch (error) {
    next(error);
  }
});

// Get single property by ID
router.get(
  '/:id',
  validateMongoId('id'),
  handleValidationErrors,
  optionalAuth,
  propertyController.getPropertyById
);

// Get property statistics
router.get('/:id/stats', protect, propertyController.getPropertyStats);

// ==================== PROTECTED ROUTES ====================

// All routes below require authentication
router.use(protect);
router.use(apiLimiter);

// Get user's own properties
router.get('/user/my', propertyController.getMyProperties);

// Create new property
// Create new property
router.post(
  '/',
  uploadPropertyImages,  // ✅ يجب أن يكون أولاً لمعالجة FormData
  propertyLimiter,
  handleMulterError,
  validateProperty(false),
  handleValidationErrors,
  propertyController.createProperty
);

// Update property
router.put(
  '/:id',
  validateMongoId('id'),
  canEditProperty,
  validateProperty(true), // true = update mode (all fields optional)
  handleValidationErrors,
  propertyController.updateProperty
);

// Delete property (soft delete - archive)
router.delete(
  '/:id',
  validateMongoId('id'),
  canDeleteProperty,
  propertyController.deleteProperty
);

// Publish property (draft -> published)
router.put(
  '/:id/publish',
  validateMongoId('id'),
  canEditProperty,
  propertyController.publishProperty
);

// Change property status (with validation)
router.put(
  '/:id/status',
  validateMongoId('id'),
  canChangeStatus,
  validatePropertyStatus(),
  handleValidationErrors,
  propertyController.changePropertyStatus
);

// ==================== IMAGE MANAGEMENT ====================

// Upload property images
router.post(
  '/:id/images',
  validateMongoId('id'),
  canEditProperty,
  uploadPropertyImages,
  handleMulterError,
  async (req, res, next) => {
    try {
      const propertyId = req.params.id;
      const { processPropertyImage } = require('../middleware/uploadMiddleware');
      const Property = require('../models/Property');
      
      const processedImages = [];
      
      for (let i = 0; i < req.files.length; i++) {
        const result = await processPropertyImage(req.files[i].path, propertyId, i);
        processedImages.push(result.main);
      }
      
      // Add images to property
      const property = await Property.findById(propertyId);
      property.images.push(...processedImages);
      if (!property.thumbnail && processedImages.length > 0) {
        property.thumbnail = processedImages[0];
      }
      await property.save();
      
      res.status(200).json({
        success: true,
        message: `${processedImages.length} image(s) uploaded successfully`,
        images: processedImages,
        data: property,
      });
    } catch (error) {
      next(error);
    }
  }
);

// Delete property image
router.delete(
  '/:id/images/:index',
  validateMongoId('id'),
  canEditProperty,
  propertyController.deletePropertyImage
);

// ==================== FAVORITES MANAGEMENT ====================

// Add property to favorites
router.post(
  '/:id/favorite',
  validateMongoId('id'),
  propertyController.addToFavorites
);

// Remove property from favorites
router.delete(
  '/:id/favorite',
  validateMongoId('id'),
  propertyController.removeFromFavorites
);

// ==================== ADMIN ROUTES ====================

// Admin only: Toggle featured status
router.put(
  '/:id/featured',
  validateMongoId('id'),
  restrictTo('admin'),
  propertyController.toggleFeatured
);

// Get property statistics (admin only)
router.get('/stats/admin', restrictTo('admin'), propertyController.getPropertyStats);



module.exports = router;