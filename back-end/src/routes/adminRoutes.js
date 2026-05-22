// src/routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const cityController = require('../controllers/cityController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
const {
  validateMongoId,
  validatePagination,
  handleValidationErrors,
} = require('../middleware/validationMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

// ==================== ALL ADMIN ROUTES REQUIRE AUTHENTICATION AND ADMIN ROLE ====================
router.use(protect);
router.use(restrictTo('admin'));
router.use(apiLimiter);

// ==================== DASHBOARD STATISTICS ====================

// Get main dashboard statistics
router.get('/stats', adminController.getDashboardStats);

// Frontend compatibility alias
router.get('/dashboard', adminController.getDashboardStats);

// Get activity statistics (daily visits, popular properties, etc.)
router.get('/activity', adminController.getActivityStats);

// Get system health status
router.get('/health', adminController.getSystemHealth);

// ==================== USER MANAGEMENT ====================

// Get all users with filtering and pagination
router.get(
  '/users',
  validatePagination(),
  handleValidationErrors,
  adminController.getAllUsers
);

// Get single user by ID with full details
router.get(
  '/users/:id',
  validateMongoId('id'),
  handleValidationErrors,
  adminController.getUserById
);

// Update user (role, verification status, active status)
router.put(
  '/users/:id',
  validateMongoId('id'),
  handleValidationErrors,
  adminController.updateUser
);

// Delete user (soft delete - deactivate)
router.delete(
  '/users/:id',
  validateMongoId('id'),
  handleValidationErrors,
  adminController.deleteUser
);

// ==================== PROPERTY MANAGEMENT ====================

// Get all properties (admin view - sees all statuses)
router.get(
  '/properties',
  validatePagination(),
  handleValidationErrors,
  adminController.getAllProperties
);

// Approve property (set status to published)
router.put(
  '/properties/:id/approve',
  validateMongoId('id'),
  handleValidationErrors,
  adminController.approveProperty
);

// Reject property with reason
router.put(
  '/properties/:id/reject',
  validateMongoId('id'),
  handleValidationErrors,
  adminController.rejectProperty
);

// Toggle featured property status
router.put(
  '/properties/:id/feature',
  validateMongoId('id'),
  handleValidationErrors,
  adminController.featureProperty
);

// Delete property (admin force delete)
router.delete(
  '/properties/:id',
  validateMongoId('id'),
  handleValidationErrors,
  adminController.deleteProperty
);

// Get system settings
router.get('/settings', adminController.getSettings);

// Update system settings
router.put('/settings', adminController.updateSettings);

// ==================== REPORT MANAGEMENT ====================

// Get all reports with filtering
router.get(
  '/reports',
  validatePagination(),
  handleValidationErrors,
  adminController.getReports
);

// Resolve a report (accept or reject)
router.post(
  '/reports/:id/resolve',
  validateMongoId('id'),
  handleValidationErrors,
  adminController.resolveReport
);

// ==================== SYSTEM MANAGEMENT ====================

// Get system logs
router.get('/logs', adminController.getSystemLogs);

// ==================== CITY MANAGEMENT ====================

// Get all cities (admin)
router.get('/cities', cityController.getCities);

// Create new city
router.post('/cities', cityController.createCity);

// Update city
router.put('/cities/:id', validateMongoId('id'), handleValidationErrors, cityController.updateCity);

// Delete city
router.delete('/cities/:id', validateMongoId('id'), handleValidationErrors, cityController.deleteCity);

// ==================== ADDITIONAL ADMIN ROUTES ====================

// Get all interests (admin overview)
// router.get('/interests', adminController.getAllInterests);

// Get all conversations (admin overview)
// router.get('/conversations', adminController.getAllConversations);

// Get all notifications (admin overview)
// router.get('/notifications', adminController.getAllNotifications);

// Clear system cache
// router.post('/cache/clear', adminController.clearCache);

// Backup database
// router.post('/backup', adminController.backupDatabase);

// Send system announcement to all users
// router.post('/announcement', adminController.sendAnnouncement);

module.exports = router;