// src/routes/dashboardRoutes.js
const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/authMiddleware');
const {
  getUserDashboardStats,
  getOwnerAnalytics,
  getPropertyPerformance,
  getRecentActivities,
} = require('../controllers/dashboardController');
const { validateMongoId, handleValidationErrors } = require('../middleware/validationMiddleware');

// جميع المسارات تتطلب مصادقة
router.use(protect);

// إحصائيات المستخدم العامة
router.get('/stats', getUserDashboardStats);

// آخر النشاطات
router.get('/activities', getRecentActivities);

// تحليلات المالك (للمالكين والوسطاء فقط)
router.get('/owner/analytics', restrictTo('owner', 'broker', 'admin'), getOwnerAnalytics);

// أداء عقار محدد
router.get(
  '/property/:propertyId/performance',
  validateMongoId('propertyId'),
  handleValidationErrors,
  getPropertyPerformance
);

module.exports = router;