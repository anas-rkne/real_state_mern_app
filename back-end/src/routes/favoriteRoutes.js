// src/routes/favoriteRoutes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  checkFavorite,
  getFavoriteIds,
  clearAllFavorites,
} = require('../controllers/favoriteController');
const { validateMongoId, handleValidationErrors } = require('../middleware/validationMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

// جميع المسارات تتطلب مصادقة
router.use(protect);
router.use(apiLimiter);

// Get all favorites
router.get('/', getFavorites);

// Get favorite IDs only
router.get('/ids', getFavoriteIds);

// Check if property is favorite
router.get('/check/:propertyId', validateMongoId('propertyId'), handleValidationErrors, checkFavorite);

// Clear all favorites
router.delete('/clear-all', clearAllFavorites);

// Add/Remove favorite
router.post('/:propertyId', validateMongoId('propertyId'), handleValidationErrors, addToFavorites);
router.delete('/:propertyId', validateMongoId('propertyId'), handleValidationErrors, removeFromFavorites);

module.exports = router;