// src/routes/conversationRoutes.js
const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversationController');
const { protect } = require('../middleware/authMiddleware');
const {
  validateMessage,
  validateMongoId,
  handleValidationErrors,
} = require('../middleware/validationMiddleware');
const { apiLimiter, messageLimiter } = require('../middleware/rateLimiter');
const Conversation = require('../models/Conversation');

router.use(protect);
router.use(apiLimiter);

// Helper middleware
const checkAccess = async (req, res, next) => {
  try {
    const conversationId = req.params.conversationId;
    
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }
    
    const userId = req.user.id;
    const isParticipant = conversation.participants.some(p => p.equals(userId));
    
    if (!isParticipant && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    
    req.conversation = conversation;
    next();
  } catch (err) {
    console.error('checkAccess error:', err);
    next(err);
  }
};

// ==================== routes ====================

// ✅✅✅ المسار الجديد: بدء محادثة جديدة ✅✅✅
router.post(
  '/',
  conversationController.startConversation
);

// Get all conversations for authenticated user
router.get('/', conversationController.getMyConversations);

// Get total unread count
router.get('/unread/count', conversationController.getUnreadCount);

// Get single conversation by ID
router.get(
  '/:conversationId', 
  validateMongoId('conversationId'), 
  handleValidationErrors, 
  checkAccess, 
  conversationController.getConversationById
);

// Send message in conversation
router.post(
  '/:conversationId/messages', 
  validateMongoId('conversationId'), 
  handleValidationErrors, 
  checkAccess, 
  messageLimiter, 
  validateMessage(), 
  handleValidationErrors, 
  conversationController.sendMessage
);

// Delete a message
router.delete(
  '/messages/:messageId', 
  validateMongoId('messageId'), 
  handleValidationErrors, 
  conversationController.deleteMessage
);

// Close conversation
router.put(
  '/:conversationId/close', 
  validateMongoId('conversationId'), 
  handleValidationErrors, 
  checkAccess, 
  conversationController.closeConversation
);

// Mark messages as read
router.put(
  '/:conversationId/read', 
  validateMongoId('conversationId'), 
  handleValidationErrors, 
  checkAccess, 
  conversationController.markMessagesAsRead
);

// Pin conversation
router.put(
  '/:conversationId/pin', 
  validateMongoId('conversationId'), 
  handleValidationErrors, 
  checkAccess, 
  conversationController.pinConversation
);

// Unpin conversation
router.put(
  '/:conversationId/unpin', 
  validateMongoId('conversationId'), 
  handleValidationErrors, 
  checkAccess, 
  conversationController.unpinConversation
);

// Mute conversation
router.put(
  '/:conversationId/mute', 
  validateMongoId('conversationId'), 
  handleValidationErrors, 
  checkAccess, 
  conversationController.muteConversation
);

// Unmute conversation
router.put(
  '/:conversationId/unmute', 
  validateMongoId('conversationId'), 
  handleValidationErrors, 
  checkAccess, 
  conversationController.unmuteConversation
);

module.exports = router;