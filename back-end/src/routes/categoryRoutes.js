// src/routes/categoryRoutes.js
const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/authMiddleware');
const {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryStats,
} = require('../controllers/categoryController');
const { validateMongoId, handleValidationErrors } = require('../middleware/validationMiddleware');
const { apiLimiter } = require('../middleware/rateLimiter');

// ==================== PUBLIC ROUTES ====================
router.get('/', getCategories);
router.get('/stats', getCategoryStats);
router.get('/:id', validateMongoId('id'), handleValidationErrors, getCategoryById);

// ==================== ADMIN ROUTES ====================
router.use(protect);
router.use(restrictTo('admin'));
router.use(apiLimiter);

router.post('/', createCategory);
router.put('/:id', validateMongoId('id'), handleValidationErrors, updateCategory);
router.delete('/:id', validateMongoId('id'), handleValidationErrors, deleteCategory);

module.exports = router;