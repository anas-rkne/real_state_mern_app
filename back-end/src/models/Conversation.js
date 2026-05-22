// src/models/Conversation.js
const mongoose = require('mongoose');

// Conversation schema definition (محادثات بين المستخدمين حول العقارات)
const conversationSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'At least one participant is required'],
      },
    ],
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property reference is required'],
    },
    interest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interest',
      required: false  ,
    },
    lastMessage: {
      type: String,
      default: '',
      maxlength: [1000, 'Last message cannot be more than 1000 characters'],
      trim: true,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'closed', 'archived'],
        message: 'Status must be either active, closed, or archived',
      },
      default: 'active',
    },
    closedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    closedAt: {
      type: Date,
    },
    // Additional fields
    unreadCount: {
      type: Map,
      of: Number,
      default: new Map(),
    },
    lastReadAt: {
      type: Map,
      of: Date,
      default: new Map(),
    },
    mutedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    pinnedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    metadata: {
      subject: {
        type: String,
        maxlength: [200, 'Subject cannot be more than 200 characters'],
        trim: true,
      },
      initiatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      initiatedAt: {
        type: Date,
        default: Date.now,
      },
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ==================== MIDDLEWARE ====================

// Pre-save middleware: Update lastMessageAt when lastMessage changes
conversationSchema.pre('save', function (next) {
  if (this.isModified('lastMessage')) {
    this.lastMessageAt = new Date();
  }
  
  // Ensure at least 2 participants (sender and receiver)
  if (this.isNew && this.participants.length < 2) {
    const error = new Error('Conversation must have at least 2 participants');
    error.status = 400;
    return next(error);
  }
  
  next();
});

// Pre-save middleware: Validate that participants are unique
conversationSchema.pre('save', function (next) {
  if (this.isModified('participants')) {
    // Remove duplicates (preserve ObjectId types)
    const seen = new Set();
    this.participants = this.participants.filter(p => {
      const key = p.toString();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  next();
});

// Pre-save middleware: Set metadata initiatedBy if not set
conversationSchema.pre('save', function (next) {
  if (this.isNew && !this.metadata.initiatedBy && this.participants.length > 0) {
    this.metadata.initiatedBy = this.participants[0];
  }
  next();
});

// Pre-validate middleware: Set default subject from property
conversationSchema.pre('validate', async function (next) {
  if (!this.metadata.subject && this.property) {
    try {
      const Property = mongoose.model('Property');
      const property = await Property.findById(this.property).select('title');
      if (property) {
        this.metadata.subject = `بخصوص: ${property.title}`;
      }
    } catch (error) {
      // Continue without subject
    }
  }
  next();
});

// Pre-remove middleware: Clean up messages before deleting conversation
conversationSchema.pre('remove', async function (next) {
  try {
    const Message = mongoose.model('Message');
    // Delete all messages in this conversation
    await Message.deleteMany({ conversation: this._id });
    next();
  } catch (error) {
    next(error);
  }
});

// ==================== INSTANCE METHODS ====================

// Add a new participant to the conversation
conversationSchema.methods.addParticipant = async function (userId, addedBy = null) {
  // Check if user is already a participant
  if (this.participants.includes(userId)) {
    throw new Error('User is already a participant in this conversation');
  }
  
  // Check permission (only admin or existing participant can add)
  if (addedBy && !this.participants.includes(addedBy) && !(await this.isAdmin(addedBy))) {
    throw new Error('Only participants or admin can add new participants');
  }
  
  this.participants.push(userId);
  
  // Reset unread count for new participant
  this.unreadCount.set(userId.toString(), 0);
  
  // If conversation was closed, reopen it
  if (this.status === 'closed') {
    this.status = 'active';
    this.closedBy = null;
    this.closedAt = null;
  }
  
  await this.save();
  return this;
};

// Remove a participant from the conversation
conversationSchema.methods.removeParticipant = async function (userId, removedBy = null) {
  // Check if user is a participant
  if (!this.participants.includes(userId)) {
    throw new Error('User is not a participant in this conversation');
  }
  
  // Cannot remove if only 2 participants left (would leave 1 participant)
  if (this.participants.length <= 2) {
    throw new Error('Cannot remove participant. Conversation would have less than 2 participants');
  }
  
  // Check permission (only admin or the user themselves can remove)
  if (removedBy && removedBy.toString() !== userId.toString() && !(await this.isAdmin(removedBy))) {
    throw new Error('Only the user themselves or admin can remove participants');
  }
  
  this.participants = this.participants.filter(p => p.toString() !== userId.toString());
  
  // Remove from muted and pinned lists
  this.mutedBy = this.mutedBy.filter(m => m.toString() !== userId.toString());
  this.pinnedBy = this.pinnedBy.filter(p => p.toString() !== userId.toString());
  
  // Remove unread count and last read
  this.unreadCount.delete(userId.toString());
  this.lastReadAt.delete(userId.toString());
  
  await this.save();
  return this;
};

// Close the conversation
conversationSchema.methods.close = async function (userId, reason = null) {
  if (!this.participants.includes(userId)) {
    throw new Error('Only participants can close the conversation');
  }
  
  if (this.status === 'closed') {
    throw new Error('Conversation is already closed');
  }
  
  this.status = 'closed';
  this.closedBy = userId;
  this.closedAt = new Date();
  
  await this.save();
  return this;
};

// Reopen a closed conversation
conversationSchema.methods.reopen = async function (userId) {
  if (!this.participants.includes(userId)) {
    throw new Error('Only participants can reopen the conversation');
  }
  
  if (this.status !== 'closed') {
    throw new Error('Conversation is not closed');
  }
  
  this.status = 'active';
  this.closedBy = null;
  this.closedAt = null;
  
  await this.save();
  return this;
};

// Archive a conversation
conversationSchema.methods.archive = async function (userId) {
  if (!this.participants.includes(userId)) {
    throw new Error('Only participants can archive the conversation');
  }
  
  this.status = 'archived';
  
  await this.save();
  return this;
};

// Check if a user is a participant
// src/models/Conversation.js - أضف أو تحقق من هذه الدالة
conversationSchema.methods.isParticipant = function (userId) {
  const userIdStr = userId.toString();
  return this.participants.some(p => p && p.toString() === userIdStr);
};

// Check if a user is an admin (helper method)
conversationSchema.methods.isAdmin = async function (userId) {
  try {
    const User = mongoose.model('User');
    const user = await User.findById(userId).select('role');
    return user && user.role === 'admin';
  } catch (error) {
    return false;
  }
};

// Get the other participant(s) in the conversation
conversationSchema.methods.getOtherParticipants = function (userId) {
  return this.participants.filter(p => p.toString() !== userId.toString());
};

// Get the primary other participant (for 1-on-1 conversations)
conversationSchema.methods.getOtherParticipant = function (userId) {
  const others = this.getOtherParticipants(userId);
  return others.length > 0 ? others[0] : null;
};

// Update last message
conversationSchema.methods.updateLastMessage = async function (message, senderId) {
  if (!senderId) {
    throw new Error('senderId is required to update last message');
  }
  this.lastMessage = message;
  this.lastMessageAt = new Date();
  
  // Increment unread count for all participants except sender
  for (const participant of this.participants) {
    if (participant.toString() !== senderId.toString()) {
      const currentCount = this.unreadCount.get(participant.toString()) || 0;
      this.unreadCount.set(participant.toString(), currentCount + 1);
    }
  }
  
  await this.save();
  return this;
};

// Mark conversation as read for a user
conversationSchema.methods.markAsRead = async function (userId) {
  if (!this.isParticipant(userId)) {
    throw new Error('User is not a participant in this conversation');
  }
  
  this.unreadCount.set(userId.toString(), 0);
  this.lastReadAt.set(userId.toString(), new Date());
  
  await this.save();
  return this;
};

// Get unread count for a user
conversationSchema.methods.getUnreadCount = function (userId) {
  return this.unreadCount.get(userId.toString()) || 0;
};

// Mute conversation for a user
conversationSchema.methods.mute = async function (userId) {
  if (!this.isParticipant(userId)) {
    throw new Error('User is not a participant in this conversation');
  }
  
  if (!this.mutedBy.includes(userId)) {
    this.mutedBy.push(userId);
    await this.save();
  }
  
  return this;
};

// Unmute conversation for a user
conversationSchema.methods.unmute = async function (userId) {
  if (!this.isParticipant(userId)) {
    throw new Error('User is not a participant in this conversation');
  }
  
  this.mutedBy = this.mutedBy.filter(m => m.toString() !== userId.toString());
  await this.save();
  
  return this;
};

// Pin conversation for a user
conversationSchema.methods.pin = async function (userId) {
  if (!this.isParticipant(userId)) {
    throw new Error('User is not a participant in this conversation');
  }
  
  if (!this.pinnedBy.includes(userId)) {
    this.pinnedBy.push(userId);
    await this.save();
  }
  
  return this;
};

// Unpin conversation for a user
conversationSchema.methods.unpin = async function (userId) {
  if (!this.isParticipant(userId)) {
    throw new Error('User is not a participant in this conversation');
  }
  
  this.pinnedBy = this.pinnedBy.filter(p => p.toString() !== userId.toString());
  await this.save();
  
  return this;
};

// Check if conversation is muted for a user
conversationSchema.methods.isMuted = function (userId) {
  return this.mutedBy.some(m => m.toString() === userId.toString());
};

// Check if conversation is pinned for a user
conversationSchema.methods.isPinned = function (userId) {
  return this.pinnedBy.some(p => p.toString() === userId.toString());
};

// ==================== STATIC METHODS ====================

// Find or create a conversation between users about a property
conversationSchema.statics.findOrCreate = async function (participants, propertyId, interestId, initiatedBy = null) {
  // Check if conversation already exists
  let conversation = await this.findOne({
    participants: { $all: participants, $size: participants.length },
    property: propertyId,
    status: { $ne: 'archived' },
  });
  
  if (!conversation) {
    // Create new conversation
    conversation = new this({
      participants,
      property: propertyId,
      interest: interestId,
      metadata: {
        initiatedBy: initiatedBy || participants[0],
        initiatedAt: new Date(),
      },
    });
    
    // Initialize unread counts
    for (const participant of participants) {
      conversation.unreadCount.set(participant.toString(), 0);
    }
    
    await conversation.save();
  }
  
  return conversation;
};

// Get all conversations for a user
conversationSchema.statics.findByUser = function (userId, options = {}) {
  const { status = 'active', limit = 50, skip = 0 } = options;
  
  const query = {
    participants: userId,
  };
  
  if (status !== 'all') {
    query.status = status;
  }
  
  return this.find(query)
    .populate('participants', 'name email phone avatar role')
    .populate('property', 'title price type location.city thumbnail status')
    .populate('interest', 'status proposedPrice preferredVisitDate')
    .populate('closedBy', 'name')
    .populate('metadata.initiatedBy', 'name')
    .sort({ pinnedBy: -1, lastMessageAt: -1 })
    .skip(skip)
    .limit(limit);
};

// Get active conversations count for a user
conversationSchema.statics.getActiveCount = async function (userId) {
  return this.countDocuments({
    participants: userId,
    status: 'active',
  });
};

// Get conversations by property
conversationSchema.statics.findByProperty = function (propertyId) {
  return this.find({ property: propertyId })
    .populate('participants', 'name email phone avatar')
    .populate('interest', 'status message')
    .sort({ lastMessageAt: -1 });
};

// Get conversations that need attention (unread messages)
conversationSchema.statics.findWithUnreadMessages = async function (userId) {
  const conversations = await this.find({
    participants: userId,
    status: 'active',
  }).populate('participants', 'name email avatar');
  
  return conversations.filter(conv => conv.getUnreadCount(userId) > 0);
};

// Get conversation statistics for a user
conversationSchema.statics.getStats = async function (userId) {
  const stats = await this.aggregate([
    {
      $match: {
        participants: userId,
      },
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]);
  
  const result = {
    total: 0,
    active: 0,
    closed: 0,
    archived: 0,
  };
  
  stats.forEach(stat => {
    result[stat._id] = stat.count;
    result.total += stat.count;
  });
  
  return result;
};

// ==================== VIRTUAL FIELDS ====================

// Virtual for messages in this conversation
conversationSchema.virtual('messages', {
  ref: 'Message',
  localField: '_id',
  foreignField: 'conversation',
  options: { sort: { createdAt: -1 }, limit: 50 },
});

// Virtual for messages count
conversationSchema.virtual('messagesCount', {
  ref: 'Message',
  localField: '_id',
  foreignField: 'conversation',
  count: true,
});

// Virtual for formatted last message time
conversationSchema.virtual('lastMessageTimeAgo').get(function () {
  if (!this.lastMessageAt) return null;
  const now = new Date();
  const diffTime = Math.abs(now - this.lastMessageAt);
  const diffMinutes = Math.floor(diffTime / (1000 * 60));
  const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffMinutes < 1) return 'الآن';
  if (diffMinutes < 60) return `منذ ${diffMinutes} دقيقة`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  if (diffDays === 1) return 'أمس';
  return `منذ ${diffDays} يوم`;
});

// Virtual for conversation title
conversationSchema.virtual('title').get(function () {
  if (this.metadata.subject) {
    return this.metadata.subject;
  }
  return 'محادثة حول عقار';
});

// Virtual for status in Arabic
conversationSchema.virtual('statusAr').get(function () {
  const statusMap = {
    active: 'نشط',
    closed: 'مغلق',
    archived: 'مؤرشف',
  };
  return statusMap[this.status] || this.status;
});

// ==================== INDEXES ====================

// Create indexes for better query performance
conversationSchema.index({ participants: 1 });
conversationSchema.index({ property: 1 });
conversationSchema.index({ status: 1 });
conversationSchema.index({ lastMessageAt: -1 });
conversationSchema.index({ createdAt: -1 });
conversationSchema.index({ participants: 1, status: 1 });
conversationSchema.index({ participants: 1, lastMessageAt: -1 });
conversationSchema.index({ property: 1, status: 1 });
conversationSchema.index({ interest: 1 });

// Compound indexes for common queries
conversationSchema.index({ participants: 1, status: 1, lastMessageAt: -1 });
conversationSchema.index({ status: 1, lastMessageAt: -1 });
conversationSchema.index({ 'metadata.initiatedBy': 1, createdAt: -1 });

// TTL index to automatically archive old closed conversations after 180 days
conversationSchema.index(
  { closedAt: 1 },
  {
    expireAfterSeconds: 15552000, // 180 days
    partialFilterExpression: { status: 'closed' },
  }
);

// ==================== EXPORT MODEL ====================

const Conversation = mongoose.model('Conversation', conversationSchema);

module.exports = Conversation;