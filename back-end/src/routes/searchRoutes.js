// src/routes/searchRoutes.js
const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const searchController = require('../controllers/searchController');
const { searchLimiter } = require('../middleware/rateLimiter');

// ==================== PUBLIC ROUTES ====================

// البحث عن عقارات مع فلترة متقدمة
router.get('/properties', optionalAuth, searchLimiter, searchController.searchProperties);

// اقتراحات البحث (AutoComplete)
router.get('/suggestions', searchController.getSuggestions);

// عقارات مشابهة
router.get('/similar/:propertyId', searchController.getSimilarProperties);

// خيارات الفلترة (للواجهة)
router.get('/filters/options', searchController.getFilterOptions);

// بحث جغرافي (عقارات قريبة)
router.get('/nearby', searchController.searchNearby);

// البحث المتقدم (POST)
router.post('/advanced', searchLimiter, searchController.advancedSearch);

// أكثر الكلمات بحثاً
router.get('/popular', searchController.getPopularSearches);

// إحصائيات الأسعار
router.get('/price-range', searchController.getPriceRangeStats);

// ==================== PROTECTED ROUTES (تتطلب تسجيل دخول) ====================

// سجل البحث
router.get('/history', protect, searchController.getSearchHistory);
router.post('/history', protect, searchController.saveSearchHistory);
router.delete('/history', protect, searchController.clearSearchHistory);

module.exports = router;