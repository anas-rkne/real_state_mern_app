// src/models/Message.js
const mongoose = require('mongoose');

// Message schema definition (الرسائل داخل المحادثات)
const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: [true, 'Conversation reference is required'],
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: function() {
        // System messages don't require a sender
        return !this.isSystemMessage;
      },
    },
    content: {
      type: String,
      required: [true, 'Message content is required'],
      maxlength: [2000, 'Message cannot be more than 2000 characters'],
      trim: true,
    },
    read: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
    attachments: {
      type: [String],
      default: [],
      validate: {
        validator: function (value) {
          return value.length <= 5; // Max 5 attachments per message
        },
        message: 'Cannot have more than 5 attachments per message',
      },
    },
    isSystemMessage: {
      type: Boolean,
      default: false,
    },
    // Additional fields for message tracking
    edited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
    },
    editedContent: {
      type: String,
      maxlength: [2000, 'Edited content cannot be more than 2000 characters'],
      trim: true,
    },
    deleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Message type for different kinds of messages
    messageType: {
      type: String,
      enum: {
        values: ['text', 'image', 'file', 'location', 'contact', 'system', 'offer'],
        message: 'Message type must be one of: text, image, file, location, contact, system, offer',
      },
      default: 'text',
    },
    // For location messages
    location: {
      lat: Number,
      lng: Number,
      address: String,
    },
    // For offer messages
    offer: {
      price: Number,
      deposit: Number,
      status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected'],
      },
    },
    // Reply to specific message
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
    },
    // Reactions to message
    reactions: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        reaction: {
          type: String,
          enum: ['👍', '❤️', '😂', '😮', '😢', '🙏'],
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    // IP address for security (optional)
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
  },
  {
    timestamps: true, // This adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ==================== MIDDLEWARE ====================

// Pre-save middleware: Handle system messages
messageSchema.pre('save', function (next) {
  // For system messages, we don't need a sender
  if (this.isSystemMessage && !this.sender) {
    // System message doesn't require sender
    this.messageType = 'system';
  }
  
  // Ensure content is not empty
  if (!this.content && this.messageType === 'text') {
    const error = new Error('Message content cannot be empty');
    error.status = 400;
    return next(error);
  }
  
  next();
});

// Pre-save middleware: Track edit history
messageSchema.pre('save', function (next) {
  if (this.isModified('content') && !this.isNew) {
    this.edited = true;
    this.editedAt = new Date();
    this.editedContent = this.content;
  }
  next();
});

// Pre-save middleware: Validate attachments exist
messageSchema.pre('save', function (next) {
  if (this.attachments && this.attachments.length > 0) {
    // Validate that attachment paths are strings
    const invalidAttachments = this.attachments.filter(att => typeof att !== 'string');
    if (invalidAttachments.length > 0) {
      const error = new Error('Invalid attachment format');
      return next(error);
    }
  }
  next();
});

// Post-save middleware: Update conversation's last message
messageSchema.post('save', async function (doc) {
  try {
    const Conversation = mongoose.model('Conversation');
    const conversation = await Conversation.findById(doc.conversation);
    
    if (conversation) {
      // Update last message and timestamp
      await conversation.updateLastMessage(doc.content, doc.sender);
    }
  } catch (error) {
    console.error('Error updating conversation last message:', error.message);
  }
});

// Socket event emitting is handled by the controller

// Pre-remove middleware: Clean up before deleting message
messageSchema.pre('remove', async function (next) {
  try {
    // If this is the last message in conversation, update conversation
    const Conversation = mongoose.model('Conversation');
    const lastMessage = await mongoose.model('Message')
      .findOne({ conversation: this.conversation })
      .sort({ createdAt: -1 });
    
    if (lastMessage && lastMessage._id.toString() === this._id.toString()) {
      // Find the previous message to update conversation's last message
      const previousMessage = await mongoose.model('Message')
        .findOne({ 
          conversation: this.conversation,
          _id: { $ne: this._id },
          deleted: false 
        })
        .sort({ createdAt: -1 });
      
      const Conversation = mongoose.model('Conversation');
      if (previousMessage) {
        await Conversation.findByIdAndUpdate(this.conversation, {
          lastMessage: previousMessage.content,
          lastMessageAt: previousMessage.createdAt,
        });
      } else {
        await Conversation.findByIdAndUpdate(this.conversation, {
          lastMessage: '',
          lastMessageAt: null,
        });
      }
    }
    next();
  } catch (error) {
    next(error);
  }
});

// ==================== INSTANCE METHODS ====================

// Mark message as read
messageSchema.methods.markAsRead = async function () {
  if (!this.read) {
    this.read = true;
    this.readAt = new Date();
    await this.save();
  }
  return this;
};

// Edit message content
messageSchema.methods.edit = async function (newContent) {
  if (this.isSystemMessage) {
    throw new Error('System messages cannot be edited');
  }
  
  if (this.deleted) {
    throw new Error('Deleted messages cannot be edited');
  }
  
  this.edited = true;
  this.editedAt = new Date();
  this.editedContent = newContent;
  this.content = newContent;
  
  await this.save();
  return this;
};

// Soft delete message
messageSchema.methods.softDelete = async function (userId) {
  if (this.deleted) {
    throw new Error('Message is already deleted');
  }
  
  this.deleted = true;
  this.deletedAt = new Date();
  this.deletedBy = userId;
  this.content = '[تم حذف هذه الرسالة]';
  
  await this.save();
  return this;
};

// Add reaction to message
messageSchema.methods.addReaction = async function (userId, reaction) {
  // Check if user already reacted
  const existingReaction = this.reactions.find(
    r => r.user.toString() === userId.toString()
  );
  
  if (existingReaction) {
    // Update existing reaction
    existingReaction.reaction = reaction;
    existingReaction.createdAt = new Date();
  } else {
    // Add new reaction
    this.reactions.push({
      user: userId,
      reaction,
      createdAt: new Date(),
    });
  }
  
  await this.save();
  return this;
};

// Remove reaction from message
messageSchema.methods.removeReaction = async function (userId) {
  this.reactions = this.reactions.filter(
    r => r.user.toString() !== userId.toString()
  );
  
  await this.save();
  return this;
};

// Check if message is read by a specific user
messageSchema.methods.isReadBy = function (userId) {
  // For now, we only track if the message is read by anyone
  // This can be expanded to track per-user read status
  return this.read;
};

// Get formatted time ago
messageSchema.methods.getTimeAgo = function () {
  const now = new Date();
  const diffTime = Math.abs(now - this.createdAt);
  const diffMinutes = Math.floor(diffTime / (1000 * 60));
  const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffMinutes < 1) return 'الآن';
  if (diffMinutes < 60) return `منذ ${diffMinutes} دقيقة`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  if (diffDays === 1) return 'أمس';
  return `منذ ${diffDays} يوم`;
};

// ==================== STATIC METHODS ====================

// Get messages for a conversation
messageSchema.statics.getConversationMessages = async function (conversationId, options = {}) {
  const { limit = 50, skip = 0, before = null } = options;
  
  let query = { 
    conversation: conversationId,
    deleted: false,
  };
  
  if (before) {
    query.createdAt = { $lt: before };
  }
  
  const messages = await this.find(query)
    .populate('sender', 'name email avatar role')
    .populate('replyTo', 'content sender')
    .populate('deletedBy', 'name')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  
  // Mark messages as read for the current user
  // This should be handled separately
  
  return messages.reverse(); // Return in chronological order
};

// Get unread messages count for a user in a conversation
messageSchema.statics.getUnreadCount = async function (conversationId, userId) {
  // First get the user's last read time from conversation
  const Conversation = mongoose.model('Conversation');
  const conversation = await Conversation.findById(conversationId);
  
  if (!conversation) return 0;
  
  const lastReadAt = conversation.lastReadAt?.get(userId.toString()) || new Date(0);
  
  return this.countDocuments({
    conversation: conversationId,
    sender: { $ne: userId },
    read: false,
    createdAt: { $gt: lastReadAt },
    deleted: false,
  });
};

// Mark all messages in conversation as read for a user
messageSchema.statics.markAllAsRead = async function (conversationId, userId) {
  const result = await this.updateMany(
    {
      conversation: conversationId,
      sender: { $ne: userId },
      read: false,
    },
    {
      read: true,
      readAt: new Date(),
    }
  );
  
  // Update conversation's lastReadAt for this user
  const Conversation = mongoose.model('Conversation');
  await Conversation.findByIdAndUpdate(conversationId, {
    [`lastReadAt.${userId}`]: new Date(),
    [`unreadCount.${userId}`]: 0,
  });
  
  return result;
};

// Delete all messages in a conversation (hard delete - admin only)
messageSchema.statics.deleteConversationMessages = async function (conversationId) {
  const result = await this.deleteMany({ conversation: conversationId });
  return result;
};

// Get message statistics for a conversation
messageSchema.statics.getStats = async function (conversationId) {
  const stats = await this.aggregate([
    {
      $match: { conversation: conversationId, deleted: false },
    },
    {
      $group: {
        _id: null,
        totalMessages: { $sum: 1 },
        unreadMessages: { $sum: { $cond: ['$read', 0, 1] } },
        systemMessages: { $sum: { $cond: ['$isSystemMessage', 1, 0] } },
        uniqueSenders: { $addToSet: '$sender' },
      },
    },
  ]);
  
  if (stats.length === 0) {
    return {
      totalMessages: 0,
      unreadMessages: 0,
      systemMessages: 0,
      uniqueSendersCount: 0,
    };
  }
  
  return {
    totalMessages: stats[0].totalMessages,
    unreadMessages: stats[0].unreadMessages,
    systemMessages: stats[0].systemMessages,
    uniqueSendersCount: stats[0].uniqueSenders.length,
  };
};

// ==================== VIRTUAL FIELDS ====================

// Virtual for sender info (populated)
messageSchema.virtual('senderInfo', {
  ref: 'User',
  localField: 'sender',
  foreignField: '_id',
  justOne: true,
  options: { select: 'name email avatar role' },
});

// Virtual for formatted content (with mentions, links, etc.)
messageSchema.virtual('formattedContent').get(function () {
  if (this.deleted) {
    return this.content;
  }
  
  let content = this.content;
  
  // Convert URLs to links
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  content = content.replace(urlRegex, '<a href="$1" target="_blank">$1</a>');
  
  // Convert @mentions to links (if we implement mentions)
  const mentionRegex = /@(\w+)/g;
  content = content.replace(mentionRegex, '<span class="mention">@$1</span>');
  
  return content;
});

// Virtual for attachment URLs
messageSchema.virtual('attachmentUrls').get(function () {
  if (!this.attachments || this.attachments.length === 0) return [];
  
  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  return this.attachments.map(attachment => `${baseUrl}/uploads/messages/${attachment}`);
});

// Virtual for message status (sent, delivered, read)
messageSchema.virtual('status').get(function () {
  if (this.read) return 'read';
  return 'sent';
});

// Virtual for Arabic message type
messageSchema.virtual('messageTypeAr').get(function () {
  const typeMap = {
    text: 'نص',
    image: 'صورة',
    file: 'ملف',
    location: 'موقع',
    contact: 'جهة اتصال',
    system: 'نظام',
    offer: 'عرض',
  };
  return typeMap[this.messageType] || this.messageType;
});

// ==================== INDEXES ====================

// Create indexes for better query performance
messageSchema.index({ conversation: 1 });
messageSchema.index({ createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ read: 1 });
messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ conversation: 1, read: 1 });
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ isSystemMessage: 1 });
messageSchema.index({ deleted: 1 });
messageSchema.index({ messageType: 1 });

// Compound indexes for common queries
messageSchema.index({ conversation: 1, createdAt: -1, deleted: 1 });
messageSchema.index({ conversation: 1, read: 1, sender: 1 });
messageSchema.index({ createdAt: -1, read: 1 });

// TTL index to automatically delete old soft-deleted messages after 30 days
messageSchema.index(
  { deletedAt: 1 },
  {
    expireAfterSeconds: 2592000, // 30 days
    partialFilterExpression: { deleted: true },
  }
);

// ==================== EXPORT MODEL ====================

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;