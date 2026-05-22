// src/routes/cityRoutes.js
const express = require('express');
const router = express.Router();
const cityController = require('../controllers/cityController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
const {
  validateCity,
  validateMongoId,
  handleValidationErrors,
} = require('../middleware/validationMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

// ==================== PUBLIC ROUTES ====================

// Get all cities (active only) with filtering and pagination
router.get('/', cityController.getCities);

// Get top cities by property count
router.get('/top', cityController.getTopCities);

// Get featured cities
router.get('/featured', cityController.getFeaturedCities);

// Get city by ID
router.get(
  '/:id',
  validateMongoId('id'),
  handleValidationErrors,
  cityController.getCityById
);

// Get city areas (districts/neighborhoods)
router.get(
  '/:id/areas',
  validateMongoId('id'),
  handleValidationErrors,
  cityController.getCityAreas
);

// Get city statistics
router.get(
  '/:id/stats',
  validateMongoId('id'),
  handleValidationErrors,
  cityController.getCityStats
);

// Get nearby cities based on coordinates
router.get(
  '/nearby/:lat/:lng',
  (req, res, next) => {
    const { lat, lng } = req.params;
    const { radius } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Please provide latitude and longitude',
      });
    }
    
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinates format',
      });
    }
    
    next();
  },
  cityController.getNearbyCities
);

// Search cities by name
router.get('/search/:query', cityController.searchCities);

// ==================== ADMIN ONLY ROUTES ====================

// All routes below require authentication and admin role
router.use(protect);
router.use(restrictTo('admin'));
router.use(apiLimiter);

// Create new city
router.post(
  '/',
  validateCity(),
  handleValidationErrors,
  cityController.createCity
);

// Update city
router.put(
  '/:id',
  validateMongoId('id'),
  validateCity(),
  handleValidationErrors,
  cityController.updateCity
);

// Delete city (soft delete)
router.delete(
  '/:id',
  validateMongoId('id'),
  handleValidationErrors,
  cityController.deleteCity
);

// Add area to city
router.post(
  '/:id/areas',
  validateMongoId('id'),
  (req, res, next) => {
    if (!req.body.areaName) {
      return res.status(400).json({
        success: false,
        message: 'areaName is required',
      });
    }
    next();
  },
  cityController.addCityArea
);

// Remove area from city
router.delete(
  '/:id/areas/:areaName',
  validateMongoId('id'),
  cityController.removeCityArea
);

// Refresh all cities statistics
router.post('/refresh-stats', cityController.refreshAllCitiesStats);

module.exports = router;