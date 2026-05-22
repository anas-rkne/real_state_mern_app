// src/routes/contactRoutes.js
const express = require('express');
const router = express.Router();
const { protect, restrictTo } = require('../middleware/authMiddleware');
const {
  submitContactForm,
  getContactMessages,
  getContactMessageById,
  replyToContactMessage,
  updateContactStatus,
  deleteContactMessage,
} = require('../controllers/contactController');
const { validateMongoId, handleValidationErrors } = require('../middleware/validationMiddleware');
const { limiter } = require('../middleware/rateLimiter');

// ==================== PUBLIC ROUTES ====================
router.post('/', limiter, submitContactForm);

// ==================== ADMIN ROUTES ====================
router.use(protect);
router.use(restrictTo('admin'));

// Get all messages
router.get('/', getContactMessages);

// Get single message
router.get('/:id', validateMongoId('id'), handleValidationErrors, getContactMessageById);

// Reply to message
router.post('/:id/reply', validateMongoId('id'), handleValidationErrors, replyToContactMessage);

// Update status
router.put('/:id/status', validateMongoId('id'), handleValidationErrors, updateContactStatus);

// Delete message
router.delete('/:id', validateMongoId('id'), handleValidationErrors, deleteContactMessage);

module.exports = router;