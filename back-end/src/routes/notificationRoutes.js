// src/routes/notificationRoutes.js
const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { protect, restrictTo } = require('../middleware/authMiddleware');
const {
  validateMongoId,
  validateNotificationFilters,
  handleValidationErrors,
} = require('../middleware/validationMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

// ==================== ALL ROUTES REQUIRE AUTHENTICATION ====================
router.use(protect);
router.use(apiLimiter);

// ==================== GET NOTIFICATIONS ====================

// Get user's notifications with filtering and pagination
router.get(
  '/',
  validateNotificationFilters(),
  handleValidationErrors,
  notificationController.getMyNotifications
);

// Get unread notifications count
router.get('/unread/count', notificationController.getUnreadCount);

// Get notification statistics
router.get('/stats', notificationController.getNotificationStats);

// ==================== UPDATE NOTIFICATIONS ====================

// Mark a single notification as read
router.put(
  '/:notificationId/read',
  validateMongoId('notificationId'),
  handleValidationErrors,
  notificationController.markAsRead
);

// Mark all notifications as read
router.put('/read-all', notificationController.markAllAsRead);

// Dismiss a notification (soft delete)
router.put(
  '/:notificationId/dismiss',
  validateMongoId('notificationId'),
  handleValidationErrors,
  notificationController.dismissNotification
);

// ==================== DELETE NOTIFICATIONS ====================

// Delete a single notification
router.delete(
  '/:notificationId',
  validateMongoId('notificationId'),
  handleValidationErrors,
  notificationController.deleteNotification
);

// Delete all read notifications
router.delete('/read-all', notificationController.deleteAllRead);

// Delete all notifications (all notifications for user)
router.delete('/all', notificationController.deleteAllNotifications);

// ==================== ADMIN ROUTES ====================

// Admin only: Send bulk notification
// router.post(
//   '/admin/bulk',
//   restrictTo('admin'),
//   notificationController.adminSendBulkNotification
// );

// Admin only: Send notification to all users
// router.post(
//   '/admin/send-to-all',
//   restrictTo('admin'),
//   notificationController.adminSendToAll
// );

// Admin only: Send notification by role
// router.post(
//   '/admin/send-by-role',
//   restrictTo('admin'),
//   notificationController.adminSendByRole
// );

module.exports = router;