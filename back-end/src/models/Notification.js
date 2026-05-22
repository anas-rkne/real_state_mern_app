// src/models/Notification.js
const mongoose = require('mongoose');

// Notification schema definition (الإشعارات للمستخدمين)
const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      maxlength: [100, 'Title cannot be more than 100 characters'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      maxlength: [500, 'Message cannot be more than 500 characters'],
      trim: true,
    },
    type: {
      type: String,
      enum: {
        values: ['interest', 'message', 'system', 'promotion', 'property_status', 'payment', 'review', 'verification'],
        message: 'Type must be one of: interest, message, system, promotion, property_status, payment, review, verification',
      },
      default: 'system',
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high', 'urgent'],
        message: 'Priority must be one of: low, medium, high, urgent',
      },
      default: 'low',
    },
    read: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    actionUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Action URL cannot be more than 500 characters'],
    },
    expiresAt: {
      type: Date,
      default: function() {
        // Default expiration: 30 days from creation
        const date = new Date();
        date.setDate(date.getDate() + 30);
        return date;
      },
    },
    // Additional fields
    icon: {
      type: String,
      default: '🔔',
    },
    image: {
      type: String, // URL to an image for the notification
    },
    sentVia: {
      email: {
        type: Boolean,
        default: false,
      },
      sms: {
        type: Boolean,
        default: false,
      },
      push: {
        type: Boolean,
        default: true,
      },
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },
    clicked: {
      type: Boolean,
      default: false,
    },
    clickedAt: {
      type: Date,
    },
    dismissed: {
      type: Boolean,
      default: false,
    },
    dismissedAt: {
      type: Date,
    },
    // For grouping notifications
    groupId: {
      type: String,
    },
    // For scheduling future notifications
    scheduledFor: {
      type: Date,
    },
    // For recurring notifications
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurrenceInterval: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ==================== MIDDLEWARE ====================

// Pre-save middleware: Set sentAt if not set
notificationSchema.pre('save', function (next) {
  if (!this.sentAt && !this.scheduledFor) {
    this.sentAt = new Date();
  }
  
  // Set default icon based on type
  if (!this.icon || this.icon === '🔔') {
    const iconMap = {
      interest: '🏠',
      message: '💬',
      system: '⚙️',
      promotion: '🎉',
      property_status: '📊',
      payment: '💰',
      review: '⭐',
      verification: '✅',
    };
    this.icon = iconMap[this.type] || '🔔';
  }
  
  next();
});

// Pre-save middleware: Validate scheduled notifications
notificationSchema.pre('save', function (next) {
  if (this.scheduledFor && this.scheduledFor < new Date()) {
    const error = new Error('Scheduled date cannot be in the past');
    error.status = 400;
    return next(error);
  }
  next();
});

// Pre-save middleware: Set priority based on type if not specified
notificationSchema.pre('save', function (next) {
  if (this.priority === 'low' && this.type !== 'promotion') {
    const priorityMap = {
      urgent: ['payment', 'verification'],
      high: ['interest', 'property_status'],
      medium: ['message', 'review'],
      low: ['system', 'promotion'],
    };
    
    for (const [priority, types] of Object.entries(priorityMap)) {
      if (types.includes(this.type)) {
        this.priority = priority;
        break;
      }
    }
  }
  next();
});

// ==================== INSTANCE METHODS ====================

// Mark notification as read
notificationSchema.methods.markAsRead = async function () {
  if (!this.read) {
    this.read = true;
    this.readAt = new Date();
    await this.save();
  }
  return this;
};

// Mark notification as clicked
notificationSchema.methods.markAsClicked = async function () {
  if (!this.clicked) {
    this.clicked = true;
    this.clickedAt = new Date();
    await this.save();
  }
  return this;
};

// Dismiss notification
notificationSchema.methods.dismiss = async function () {
  if (!this.dismissed) {
    this.dismissed = true;
    this.dismissedAt = new Date();
    await this.save();
  }
  return this;
};

// Check if notification is expired
notificationSchema.methods.isExpired = function () {
  const now = new Date();
  return this.expiresAt && this.expiresAt < now;
};

// Check if notification is scheduled for future
notificationSchema.methods.isScheduled = function () {
  return this.scheduledFor && this.scheduledFor > new Date();
};

// Check if notification is ready to be sent
notificationSchema.methods.isReadyToSend = function () {
  if (this.scheduledFor) {
    return this.scheduledFor <= new Date();
  }
  return true;
};

// Get time ago string
notificationSchema.methods.getTimeAgo = function () {
  const now = new Date();
  const diffTime = Math.abs(now - this.createdAt);
  const diffMinutes = Math.floor(diffTime / (1000 * 60));
  const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffMinutes < 1) return 'الآن';
  if (diffMinutes < 60) return `منذ ${diffMinutes} دقيقة`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  if (diffDays === 1) return 'أمس';
  if (diffDays < 7) return `منذ ${diffDays} يوم`;
  if (diffDays < 30) return `منذ ${Math.floor(diffDays / 7)} أسبوع`;
  return `منذ ${Math.floor(diffDays / 30)} شهر`;
};

// Get priority level number (for sorting)
notificationSchema.methods.getPriorityLevel = function () {
  const levels = {
    urgent: 4,
    high: 3,
    medium: 2,
    low: 1,
  };
  return levels[this.priority] || 0;
};

// ==================== STATIC METHODS ====================

// Get notifications for a user
notificationSchema.statics.getUserNotifications = async function (userId, options = {}) {
  const {
    limit = 20,
    skip = 0,
    unreadOnly = false,
    type = null,
    priority = null,
    includeExpired = false,
  } = options;
  
  let query = { user: userId };
  
  if (unreadOnly) {
    query.read = false;
  }
  
  if (type) {
    query.type = type;
  }
  
  if (priority) {
    query.priority = priority;
  }
  
  if (!includeExpired) {
    query.$or = [
      { expiresAt: { $gt: new Date() } },
      { expiresAt: { $exists: false } },
    ];
  }
  
  const notifications = await this.find(query)
    .sort({ priority: -1, createdAt: -1 })
    .skip(skip)
    .limit(limit);
  
  // Get unread count
  const unreadCount = await this.countDocuments({
    user: userId,
    read: false,
    expiresAt: { $gt: new Date() },
  });
  
  return {
    notifications,
    unreadCount,
    total: notifications.length,
    hasMore: notifications.length === limit,
  };
};

// Get unread notifications count for a user
notificationSchema.statics.getUnreadCount = async function (userId) {
  const count = await this.countDocuments({
    user: userId,
    read: false,
    expiresAt: { $gt: new Date() },
  });
  return count;
};

// Mark all notifications as read for a user
notificationSchema.statics.markAllAsRead = async function (userId) {
  const result = await this.updateMany(
    {
      user: userId,
      read: false,
    },
    {
      read: true,
      readAt: new Date(),
    }
  );
  return result;
};

// Delete old notifications (hard delete)
notificationSchema.statics.deleteOldNotifications = async function (daysOld = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  
  const result = await this.deleteMany({
    createdAt: { $lt: cutoffDate },
    read: true,
  });
  
  return result;
};

// Create notification for multiple users
notificationSchema.statics.createBulk = async function (users, notificationData) {
  const notifications = users.map(userId => ({
    user: userId,
    ...notificationData,
  }));
  
  const result = await this.insertMany(notifications);
  return result;
};

// Get notification statistics for a user
notificationSchema.statics.getStats = async function (userId) {
  const stats = await this.aggregate([
    {
      $match: {
        user: userId,
        expiresAt: { $gt: new Date() },
      },
    },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        unread: {
          $sum: {
            $cond: [{ $eq: ['$read', false] }, 1, 0],
          },
        },
      },
    },
  ]);
  
  const result = {
    total: 0,
    unread: 0,
    byType: {},
  };
  
  stats.forEach(stat => {
    result.byType[stat._id] = {
      total: stat.count,
      unread: stat.unread,
    };
    result.total += stat.count;
    result.unread += stat.unread;
  });
  
  return result;
};

// Get notifications that need to be sent (scheduled)
notificationSchema.statics.getScheduledNotifications = async function () {
  const now = new Date();
  return this.find({
    scheduledFor: { $lte: now },
    sentAt: { $exists: false },
  });
};

// Archive old read notifications (soft archive by setting expiresAt)
notificationSchema.statics.archiveOldRead = async function (daysOld = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  
  const result = await this.updateMany(
    {
      read: true,
      readAt: { $lt: cutoffDate },
      expiresAt: { $exists: false },
    },
    {
      expiresAt: cutoffDate,
    }
  );
  
  return result;
};

// ==================== VIRTUAL FIELDS ====================

// Virtual for formatted priority in Arabic
notificationSchema.virtual('priorityAr').get(function () {
  const priorityMap = {
    low: 'منخفضة',
    medium: 'متوسطة',
    high: 'عالية',
    urgent: 'عاجلة',
  };
  return priorityMap[this.priority] || this.priority;
});

// Virtual for formatted type in Arabic
notificationSchema.virtual('typeAr').get(function () {
  const typeMap = {
    interest: 'اهتمام',
    message: 'رسالة',
    system: 'نظام',
    promotion: 'ترويج',
    property_status: 'حالة عقار',
    payment: 'دفع',
    review: 'تقييم',
    verification: 'تحقق',
  };
  return typeMap[this.type] || this.type;
});

// Virtual for notification age in days
notificationSchema.virtual('ageInDays').get(function () {
  const now = new Date();
  const diffTime = Math.abs(now - this.createdAt);
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for full action URL (with base URL)
notificationSchema.virtual('fullActionUrl').get(function () {
  if (!this.actionUrl) return null;
  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  if (this.actionUrl.startsWith('http')) {
    return this.actionUrl;
  }
  return `${baseUrl}${this.actionUrl}`;
});

// Virtual to check if notification is still valid
notificationSchema.virtual('isValid').get(function () {
  return !this.isExpired() && !this.dismissed;
});

// ==================== INDEXES ====================

// Create indexes for better query performance
notificationSchema.index({ user: 1 });
notificationSchema.index({ read: 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ expiresAt: 1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ priority: 1 });
notificationSchema.index({ user: 1, read: 1 });
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, type: 1, createdAt: -1 });
notificationSchema.index({ user: 1, priority: 1, createdAt: -1 });
notificationSchema.index({ scheduledFor: 1 });
notificationSchema.index({ groupId: 1 });

// Compound indexes for common queries
notificationSchema.index({ user: 1, read: 1, createdAt: -1 });
notificationSchema.index({ user: 1, type: 1, read: 1 });
notificationSchema.index({ type: 1, createdAt: -1 });
notificationSchema.index({ priority: 1, createdAt: -1 });

// TTL index for automatic deletion of expired notifications
notificationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 } // Documents expire exactly at expiresAt time
);

// TTL index for cleaning up old dismissed notifications after 60 days
notificationSchema.index(
  { dismissedAt: 1 },
  {
    expireAfterSeconds: 5184000, // 60 days
    partialFilterExpression: { dismissed: true },
  }
);

// ==================== EXPORT MODEL ====================

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;