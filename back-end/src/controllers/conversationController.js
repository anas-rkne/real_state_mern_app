// src/controllers/conversationController.js
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Property = require('../models/Property');
const Interest = require('../models/Interest');
const Notification = require('../models/Notification');
const User = require('../models/User');

// ==================== HELPER FUNCTIONS ====================

// @desc    Send notification to user about new message
// @access  Private
const sendMessageNotification = async (conversation, message, sender, receiverId) => {
  try {
    const property = await Property.findById(conversation.property).select('title');
    
    await Notification.create({
      user: receiverId,
      title: 'رسالة جديدة',
      message: `${sender.name} أرسل رسالة بخصوص: ${property?.title || 'عقار غير معروف'}`,
      type: 'message',
      priority: 'medium',
      metadata: {
        conversationId: conversation._id,
        messageId: message._id,
        propertyId: conversation.property,
      },
      actionUrl: `/conversations/${conversation._id}`,
    });
    
    console.log(`Notification sent to user ${receiverId}`);
  } catch (error) {
    console.error('Error sending message notification:', error);
  }
};

// @desc    Add system message to conversation
// @access  Private
const addSystemMessage = async (conversationId, content) => {
  try {
    const systemMessage = await Message.create({
      conversation: conversationId,
      isSystemMessage: true,
      content: content,
      messageType: 'system',
      read: true,
    });
    return systemMessage;
  } catch (error) {
    console.error('Error adding system message:', error);
    return null;
  }
};

// ==================== MAIN CONTROLLER FUNCTIONS ====================

// @desc    Start a new conversation
// @route   POST /api/v1/conversations
// @access  Private
// @desc    Start a new conversation
// @route   POST /api/v1/conversations
// @access  Private
const startConversation = async (req, res, next) => {
  try {
    let { propertyId, recipientId, initialMessage } = req.body;
    
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }
    
    // Check if property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    // Auto-derive recipientId from property owner if not provided
    if (!recipientId) {
      recipientId = property.owner?.toString();
    }
    
    if (!recipientId) {
      return res.status(400).json({
        success: false,
        message: 'Could not determine message recipient',
      });
    }
    
    // Check if recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: 'Recipient not found',
      });
    }
    
    // Check if conversation already exists between these users for this property
    const existingConversation = await Conversation.findOne({
      property: propertyId,
      participants: { $all: [req.user.id, recipientId] },
      status: 'active'
    });
    
    if (existingConversation) {
      return res.status(200).json({
        success: true,
        message: 'Conversation already exists',
        data: existingConversation,
      });
    }
    
    // Create conversation
    const participants = [req.user.id, recipientId];
    
    const conversation = await Conversation.create({
      participants,
      property: propertyId,
      status: 'active',
      metadata: {
        initiatedBy: req.user.id,
        subject: `بخصوص: ${property.title}`,
      },
    });
    
    // Initialize unread counts
    for (const participant of participants) {
      conversation.unreadCount.set(participant.toString(), 0);
    }
    await conversation.save();
    
    // Add system message
    await addSystemMessage(conversation._id, 'بداية محادثة جديدة');
    
    //  إذا كانت هناك رسالة أولى، أرسلها
    if (initialMessage && initialMessage.trim()) {
      const message = await Message.create({
        conversation: conversation._id,
        sender: req.user.id,
        content: initialMessage,
        messageType: 'text',
        read: false,
      });
      
      await conversation.updateLastMessage(initialMessage, req.user.id);
    }
    
    // Send notification to recipient
    await Notification.create({
      user: recipientId,
      title: 'محادثة جديدة',
      message: `${req.user.name} بدأ محادثة جديدة بخصوص: ${property.title}`,
      type: 'message',
      priority: 'medium',
      metadata: {
        conversationId: conversation._id,
        propertyId: propertyId,
      },
      actionUrl: `/conversations/${conversation._id}`,
    });
    
    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${recipientId}`).emit('new_conversation', {
        conversationId: conversation._id,
        propertyTitle: property.title,
        initiatedBy: req.user.name,
      });
    }
    
    const populatedConversation = await Conversation.findById(conversation._id)
      .populate('participants', 'name email avatar')
      .populate('property', 'title price images location.city status');
    
    res.status(201).json({
      success: true,
      message: 'Conversation started successfully',
      data: populatedConversation,
    });
  } catch (error) {
    next(error);}
};

// @desc    Get user's conversations
// @route   GET /api/v1/conversations
// @access  Private
const getMyConversations = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status = 'active' } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    const filter = {
      participants: req.user.id,
    };
    
    if (status !== 'all') {
      filter.status = status;
    }
    
    const conversations = await Conversation.find(filter)
      .populate('participants', 'name email avatar role')
      .populate('property', 'title price type location.city images thumbnail status')
      .populate('interest', 'status proposedPrice')
      .sort({ pinnedBy: -1, lastMessageAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    // Add unread count for each conversation
    const conversationsWithUnread = [];
    for (const conv of conversations) {
      const convObj = conv.toObject();
      convObj.unreadCount = conv.getUnreadCount(req.user.id);
      conversationsWithUnread.push(convObj);
    }
    
    const total = await Conversation.countDocuments(filter);
    const totalPages = Math.ceil(total / limitNum);
    
    // Get total unread count across all conversations
    const totalUnread = await Message.countDocuments({
      conversation: { $in: conversations.map(c => c._id) },
      sender: { $ne: req.user.id },
      read: false,
    });
    
    res.status(200).json({
      success: true,
      count: conversations.length,
      total,
      totalUnread,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
      data: conversationsWithUnread,
    });
  } catch (error) {
    next(error);}
};

// @desc    Get conversation by ID with messages
// @route   GET /api/v1/conversations/:conversationId
// @access  Private
// الدالة getConversationById تقوم بإرجاع المحادثة (تتحقق من isParticipant)

const getConversationById = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    const conversation = await Conversation.findById(conversationId)
      .populate('participants', 'name email avatar role')
      .populate('property', 'title price type location.city images thumbnail status owner')
      .populate('interest', 'status message proposedPrice preferredVisitDate')
      .populate('closedBy', 'name');
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    // التحقق من المشارك - نتأكد من isParticipant
    const userId = req.user.id.toString();
    const participantsIds = conversation.participants.map(p => p._id.toString());
    const isParticipant = participantsIds.includes(userId);
    const isAdmin = req.user.role === 'admin';
    
    
    if (!isParticipant && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this conversation',
      });
    }
    
    // Get messages with pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    const messages = await Message.find({ conversation: conversationId, deleted: false })
      .populate('sender', 'name email avatar role')
      .populate('replyTo', 'content sender')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    const totalMessages = await Message.countDocuments({ conversation: conversationId, deleted: false });
    const totalPages = Math.ceil(totalMessages / limitNum);
    
    // Mark messages as read for this user
    if (isParticipant) {
      await Message.updateMany(
        {
          conversation: conversationId,
          sender: { $ne: req.user.id },
          read: false,
        },
        {
          read: true,
          readAt: new Date(),
        }
      );
      
      // Update conversation's lastReadAt for this user
      conversation.lastReadAt.set(req.user.id.toString(), new Date());
      conversation.unreadCount.set(req.user.id.toString(), 0);
      await conversation.save({ validateBeforeSave: false });
      
      // Notify other participants via socket
      const readIo = req.app.get('io');
      if (readIo) {
        const otherParticipants = conversation.participants.filter(
          p => p._id.toString() !== req.user.id
        );
        for (const participant of otherParticipants) {
          readIo.to(`user_${participant._id || participant}`).emit('messages_read', {
            conversationId,
            readBy: req.user.id,
            readAt: new Date(),
          });
        }
      }
    }
    
    res.status(200).json({
      success: true,
      data: conversation,
      messages: messages.reverse(),
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalMessages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
    });
  } catch (error) {
    next(error);}
};

// @desc    Send message in conversation
// @route   POST /api/v1/conversations/:conversationId/messages
// @access  Private
const sendMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { content, messageType = 'text', replyToId = null, attachments = [] } = req.body;
    const io = req.app.get('io');
    
    if (!content && attachments.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message content or attachments are required',
      });
    }
    
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    // Check if conversation is active
    if (conversation.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: `Cannot send messages in ${conversation.status} conversation`,
      });
    }
    
    // Check if user is a participant
    const isParticipant = conversation.isParticipant(req.user.id);
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to send messages in this conversation',
      });
    }
    
    // Create message
    const messageData = {
      conversation: conversationId,
      sender: req.user.id,
      content,
      messageType,
      attachments,
      read: false,
    };
    
    if (replyToId) {
      const replyToMessage = await Message.findById(replyToId);
      if (replyToMessage) {
        messageData.replyTo = replyToId;
      }
    }
    
    const message = await Message.create(messageData);
    
    // Update conversation's last message
    await conversation.updateLastMessage(content, req.user.id);
    
    // Populate sender info
    await message.populate('sender', 'name email avatar role');
    
    const otherParticipants = conversation.participants.filter(
      p => p.toString() !== req.user.id
    );

    if (io) {
      const messagePayload = {
        conversationId: conversation._id,
        message: {
          _id: message._id,
          id: message._id,
          conversation: conversation._id,
          content: message.content,
          messageType: message.messageType,
          sender: {
            _id: req.user.id,
            id: req.user.id,
            name: req.user.name,
            avatar: req.user.avatar,
          },
          createdAt: message.createdAt,
          read: false,
        },
      };

      io.to(`conv_${conversation._id}`).emit('new_message', messagePayload);

      for (const participantId of otherParticipants) {
        io.to(`user_${participantId}`).emit('new_message', messagePayload);

        const isMuted = conversation.isMuted(participantId);
        if (!isMuted) {
          const participant = await User.findById(participantId);
          if (participant) {
            await sendMessageNotification(conversation, message, req.user, participantId);
          }
        }
      }
    }
    
    res.status(201).json({
      success: true,
      data: message,
    });
  } catch (error) {
    next(error);}
};

// @desc    Close conversation
// @route   PUT /api/v1/conversations/:conversationId/close
// @access  Private
// الدالة closeConversation تقوم بإغلاق المحادثة

const closeConversation = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { reason } = req.body;
    const io = req.app.get('io');
    
    const conversation = await Conversation.findById(conversationId)
      .populate('participants', 'name email');
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    // التحقق من المشارك - نتأكد من isParticipant
    const userId = req.user.id.toString();
    const participantsIds = conversation.participants.map(p => p._id.toString());
    const isParticipant = participantsIds.includes(userId);
    const isAdmin = req.user.role === 'admin';
    
    if (!isParticipant && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to close this conversation',
      });
    }
    
    if (conversation.status === 'closed') {
      return res.status(400).json({
        success: false,
        message: 'Conversation is already closed',
      });
    }
    
    // Close conversation
    conversation.status = 'closed';
    conversation.closedBy = req.user.id;
    conversation.closedAt = new Date();
    await conversation.save();
    
    // Add system message
    const systemMessageContent = reason 
      ? `تم إغلاق المحادثة. السبب: ${reason}`
      : `تم إغلاق المحادثة بواسطة ${req.user.name}`;
    
    await addSystemMessage(conversationId, systemMessageContent);
    
    // Notify other participants
    const otherParticipants = conversation.participants.filter(
      p => p._id.toString() !== req.user.id
    );
    
    for (const participant of otherParticipants) {
      await Notification.create({
        user: participant._id,
        title: 'تم إغلاق المحادثة',
        message: 'تم إغلاق المحادثة بخصوص العقار',
        type: 'system',
        priority: 'low',
        metadata: {
          conversationId: conversation._id,
          closedBy: req.user.name,
        },
      });
      
      if (io) {
        io.to(`user_${participant._id}`).emit('conversation_closed', {
          conversationId: conversation._id,
          closedBy: req.user.name,
        });
      }
    }
    
    res.status(200).json({
      success: true,
      message: 'Conversation closed successfully',
    });
  } catch (error) {
    next(error);}
};

// @desc    Mark all messages as read in conversation
// @route   PUT /api/v1/conversations/:conversationId/read
// @access  Private
const markMessagesAsRead = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    // Check if user is a participant
    const isParticipant = conversation.isParticipant(req.user.id);
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }
    
    // Mark all messages as read
    const result = await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: req.user.id },
        read: false,
      },
      {
        read: true,
        readAt: new Date(),
      }
    );
    
    // Update conversation's lastReadAt and unreadCount
    conversation.lastReadAt.set(req.user.id.toString(), new Date());
    conversation.unreadCount.set(req.user.id.toString(), 0);
    await conversation.save({ validateBeforeSave: false });
    
    // Notify other participants via socket
    const io = req.app.get('io');
    if (io) {
      const otherParticipants = conversation.participants.filter(
        p => p.toString() !== req.user.id
      );
      for (const participantId of otherParticipants) {
        io.to(`user_${participantId}`).emit('messages_read', {
          conversationId,
          readBy: req.user.id,
          readAt: new Date(),
        });
      }
    }
    
    res.status(200).json({
      success: true,
      message: 'Messages marked as read',
      count: result.modifiedCount,
    });
  } catch (error) {
    next(error);}
};

// @desc    Get total unread messages count for user
// @route   GET /api/v1/conversations/unread/count
// @access  Private
const getUnreadCount = async (req, res, next) => {
  try {
    // Get all conversations where user is a participant
    const conversations = await Conversation.find({
      participants: req.user.id,
      status: 'active',
    });
    
    let totalUnread = 0;
    
    for (const conversation of conversations) {
      const unreadCount = await Message.countDocuments({
        conversation: conversation._id,
        sender: { $ne: req.user.id },
        read: false,
      });
      totalUnread += unreadCount;
    }
    
    res.status(200).json({
      success: true,
      count: totalUnread,
    });
  } catch (error) {
    next(error);}
};

// @desc    Delete (soft delete) a message
// @route   DELETE /api/v1/conversations/messages/:messageId
// @access  Private
const deleteMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    
    const message = await Message.findById(messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
      });
    }
    
    // Check if user is the sender or admin
    const isSender = message.sender.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    if (!isSender && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this message',
      });
    }
    
    // Soft delete the message
    await message.softDelete(req.user.id);
    
    // Update conversation's last message if this was the last message
    const conversation = await Conversation.findById(message.conversation);
    if (conversation && conversation.lastMessage === message.content) {
      const lastMessage = await Message.findOne({
        conversation: message.conversation,
        deleted: false,
      }).sort({ createdAt: -1 });
      
      if (lastMessage) {
        conversation.lastMessage = lastMessage.content;
        conversation.lastMessageAt = lastMessage.createdAt;
      } else {
        conversation.lastMessage = '';
        conversation.lastMessageAt = null;
      }
      await conversation.save({ validateBeforeSave: false });
    }
    
    res.status(200).json({
      success: true,
      message: 'Message deleted successfully',
    });
  } catch (error) {
    next(error);}
};

// @desc    Pin conversation for user
// @route   PUT /api/v1/conversations/:conversationId/pin
// @access  Private
const pinConversation = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    const isParticipant = conversation.isParticipant(req.user.id);
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }
    
    await conversation.pin(req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'Conversation pinned',
    });
  } catch (error) {
    next(error);}
};

// @desc    Unpin conversation for user
// @route   PUT /api/v1/conversations/:conversationId/unpin
// @access  Private
const unpinConversation = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    const isParticipant = conversation.isParticipant(req.user.id);
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }
    
    await conversation.unpin(req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'Conversation unpinned',
    });
  } catch (error) {
    next(error);}
};

// @desc    Mute conversation for user
// @route   PUT /api/v1/conversations/:conversationId/mute
// @access  Private
const muteConversation = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    const isParticipant = conversation.isParticipant(req.user.id);
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }
    
    await conversation.mute(req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'Conversation muted',
    });
  } catch (error) {
    next(error);}
};

// @desc    Unmute conversation for user
// @route   PUT /api/v1/conversations/:conversationId/unmute
// @access  Private
const unmuteConversation = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    const isParticipant = conversation.isParticipant(req.user.id);
    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }
    
    await conversation.unmute(req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'Conversation unmuted',
    });
  } catch (error) {
    next(error);}
};

module.exports = {
  startConversation,
  getMyConversations,
  getConversationById,
  sendMessage,
  closeConversation,
  markMessagesAsRead,
  getUnreadCount,
  deleteMessage,
  pinConversation,
  unpinConversation,
  muteConversation,
  unmuteConversation,
};