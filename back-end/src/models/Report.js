// src/models/Report.js
const mongoose = require('mongoose');

// Report schema definition (الإبلاغ عن محتوى غير مناسب)
const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter is required'],
      index: true,
    },
    targetType: {
      type: String,
      enum: {
        values: ['property', 'user', 'message', 'review', 'conversation'],
        message: 'Target type must be one of: property, user, message, review, conversation',
      },
      required: [true, 'Target type is required'],
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Target ID is required'],
      refPath: 'targetType',
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot be more than 1000 characters'],
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'reviewing', 'resolved', 'rejected', 'escalated'],
        message: 'Status must be one of: pending, reviewing, resolved, rejected, escalated',
      },
      default: 'pending',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resolution: {
      type: String,
      maxlength: [500, 'Resolution cannot be more than 500 characters'],
      trim: true,
    },
    resolvedAt: {
      type: Date,
    },
    // Additional fields
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    category: {
      type: String,
      enum: [
        'spam',
        'fraud',
        'inappropriate_content',
        'offensive_language',
        'fake_listing',
        'duplicate',
        'wrong_category',
        'price_mismatch',
        'harassment',
        'illegal_activity',
        'other',
      ],
      required: [true, 'Category is required'],
    },
    evidence: [
      {
        type: String, // URLs to screenshots or evidence files
        trim: true,
      },
    ],
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
    // For tracking
    reviewedAt: {
      type: Date,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    notes: [
      {
        note: {
          type: String,
          required: true,
          maxlength: 500,
        },
        addedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    // Action taken
    actionTaken: {
      type: String,
      enum: ['none', 'warning', 'temporary_ban', 'permanent_ban', 'content_removed', 'content_hidden', 'user_notified'],
      default: 'none',
    },
    actionDetails: {
      type: String,
      maxlength: 500,
    },
    // Auto-resolution
    autoResolved: {
      type: Boolean,
      default: false,
    },
    autoResolvedReason: {
      type: String,
    },
    // For appeals
    appealed: {
      type: Boolean,
      default: false,
    },
    appealReason: {
      type: String,
      maxlength: 1000,
    },
    appealStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
    },
    appealResolvedAt: {
      type: Date,
    },
    // Counters
    reportCount: {
      type: Number,
      default: 1, // Number of times this target has been reported
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ==================== MIDDLEWARE ====================

// Pre-save middleware: Set priority based on category
reportSchema.pre('save', function (next) {
  if (this.isModified('category')) {
    const priorityMap = {
      fraud: 'urgent',
      illegal_activity: 'urgent',
      harassment: 'high',
      fake_listing: 'high',
      inappropriate_content: 'medium',
      offensive_language: 'medium',
      spam: 'low',
      duplicate: 'low',
      wrong_category: 'low',
      price_mismatch: 'low',
      other: 'medium',
    };
    this.priority = priorityMap[this.category] || 'medium';
  }
  next();
});

// Pre-save middleware: Update resolvedAt when status changes to resolved/rejected
reportSchema.pre('save', function (next) {
  if (this.isModified('status') && (this.status === 'resolved' || this.status === 'rejected')) {
    this.resolvedAt = new Date();
  }
  if (this.isModified('status') && this.status === 'reviewing' && !this.reviewedAt) {
    this.reviewedAt = new Date();
  }
  next();
});

// Pre-save middleware: Prevent duplicate reports
reportSchema.pre('save', async function (next) {
  if (this.isNew) {
    const existingReport = await mongoose.model('Report').findOne({
      reporter: this.reporter,
      targetType: this.targetType,
      targetId: this.targetId,
      status: { $in: ['pending', 'reviewing'] },
    });
    
    if (existingReport) {
      const error = new Error('You have already reported this content and it is still being reviewed');
      error.status = 400;
      return next(error);
    }
  }
  next();
});

// Post-save middleware: Update report count on target
reportSchema.post('save', async function (doc) {
  try {
    // Increment report count for this target
    await mongoose.model('Report').updateMany(
      {
        targetType: doc.targetType,
        targetId: doc.targetId,
      },
      {
        $set: { reportCount: await mongoose.model('Report').countDocuments({
          targetType: doc.targetType,
          targetId: doc.targetId,
        }) },
      }
    );
  } catch (error) {
    console.error('Error updating report count:', error.message);
  }
});

// ==================== INSTANCE METHODS ====================

// Resolve the report
reportSchema.methods.resolve = async function (resolvedBy, resolution, actionTaken = null, actionDetails = null) {
  if (this.status === 'resolved') {
    throw new Error('Report is already resolved');
  }
  
  this.status = 'resolved';
  this.resolvedBy = resolvedBy;
  this.resolution = resolution;
  this.resolvedAt = new Date();
  
  if (actionTaken) {
    this.actionTaken = actionTaken;
  }
  if (actionDetails) {
    this.actionDetails = actionDetails;
  }
  
  await this.save();
  return this;
};

// Reject the report
reportSchema.methods.reject = async function (resolvedBy, reason) {
  if (this.status === 'resolved') {
    throw new Error('Report is already resolved');
  }
  
  this.status = 'rejected';
  this.resolvedBy = resolvedBy;
  this.resolution = reason;
  this.resolvedAt = new Date();
  this.actionTaken = 'none';
  
  await this.save();
  return this;
};

// Mark as reviewing
reportSchema.methods.startReview = async function (reviewedBy) {
  if (this.status !== 'pending') {
    throw new Error(`Cannot start review on report with status: ${this.status}`);
  }
  
  this.status = 'reviewing';
  this.reviewedBy = reviewedBy;
  this.reviewedAt = new Date();
  
  await this.save();
  return this;
};

// Add note to report
reportSchema.methods.addNote = async function (note, addedBy) {
  this.notes.push({
    note,
    addedBy,
    addedAt: new Date(),
  });
  
  await this.save();
  return this;
};

// Escalate report
reportSchema.methods.escalate = async function (reason) {
  this.status = 'escalated';
  this.notes.push({
    note: `Report escalated: ${reason}`,
    addedBy: this.resolvedBy || this.reviewedBy,
    addedAt: new Date(),
  });
  
  await this.save();
  return this;
};

// Submit appeal
reportSchema.methods.submitAppeal = async function (appealReason) {
  if (this.status !== 'resolved') {
    throw new Error('Only resolved reports can be appealed');
  }
  
  this.appealed = true;
  this.appealReason = appealReason;
  this.appealStatus = 'pending';
  
  await this.save();
  return this;
};

// Resolve appeal
reportSchema.methods.resolveAppeal = async function (approved, notes) {
  if (this.appealStatus !== 'pending') {
    throw new Error('Appeal is not pending');
  }
  
  this.appealStatus = approved ? 'approved' : 'rejected';
  this.appealResolvedAt = new Date();
  
  if (notes) {
    this.notes.push({
      note: `Appeal ${approved ? 'approved' : 'rejected'}: ${notes}`,
      addedBy: this.resolvedBy,
      addedAt: new Date(),
    });
  }
  
  // If appeal approved, reopen the report or change status
  if (approved && this.status === 'resolved') {
    this.status = 'pending';
    this.resolvedBy = null;
    this.resolution = null;
    this.resolvedAt = null;
  }
  
  await this.save();
  return this;
};

// Get time ago
reportSchema.methods.getTimeAgo = function () {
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

// Get pending reports
reportSchema.statics.getPendingReports = async function (options = {}) {
  const { limit = 50, skip = 0, priority = null } = options;
  
  let query = { status: 'pending' };
  if (priority) {
    query.priority = priority;
  }
  
  const reports = await this.find(query)
    .populate('reporter', 'name email phone avatar')
    .populate('reviewedBy', 'name email')
    .populate('resolvedBy', 'name email')
    .sort({ priority: -1, createdAt: 1 })
    .skip(skip)
    .limit(limit);
  
  return reports;
};

// Get reports by target
reportSchema.statics.getReportsByTarget = async function (targetType, targetId) {
  const reports = await this.find({
    targetType,
    targetId,
  })
    .populate('reporter', 'name email')
    .populate('resolvedBy', 'name email')
    .sort({ createdAt: -1 });
  
  return reports;
};

// Get reports by reporter
reportSchema.statics.getReportsByReporter = async function (reporterId, options = {}) {
  const { limit = 50, skip = 0 } = options;
  
  const reports = await this.find({ reporter: reporterId })
    .populate('resolvedBy', 'name email')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  
  return reports;
};

// Get statistics for dashboard
reportSchema.statics.getStats = async function () {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]);
  
  const priorityStats = await this.aggregate([
    {
      $group: {
        _id: '$priority',
        count: { $sum: 1 },
      },
    },
  ]);
  
  const categoryStats = await this.aggregate([
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
      },
    },
  ]);
  
  const result = {
    total: 0,
    byStatus: {},
    byPriority: {},
    byCategory: {},
  };
  
  stats.forEach(stat => {
    result.byStatus[stat._id] = stat.count;
    result.total += stat.count;
  });
  
  priorityStats.forEach(stat => {
    result.byPriority[stat._id] = stat.count;
  });
  
  categoryStats.forEach(stat => {
    result.byCategory[stat._id] = stat.count;
  });
  
  return result;
};

// Get reports by date range
reportSchema.statics.getReportsByDateRange = async function (startDate, endDate) {
  const reports = await this.find({
    createdAt: {
      $gte: startDate,
      $lte: endDate,
    },
  })
    .populate('reporter', 'name email')
    .sort({ createdAt: -1 });
  
  return reports;
};

// Get top reported targets
reportSchema.statics.getTopReportedTargets = async function (limit = 10) {
  const targets = await this.aggregate([
    {
      $group: {
        _id: {
          targetType: '$targetType',
          targetId: '$targetId',
        },
        reportCount: { $sum: 1 },
        latestReport: { $max: '$createdAt' },
      },
    },
    {
      $sort: { reportCount: -1 },
    },
    {
      $limit: limit,
    },
  ]);
  
  return targets;
};

// Auto-resolve old pending reports (older than 30 days)
reportSchema.statics.autoResolveOldReports = async function (daysOld = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  
  const result = await this.updateMany(
    {
      status: 'pending',
      createdAt: { $lt: cutoffDate },
    },
    {
      status: 'resolved',
      resolution: 'Auto-resolved due to age',
      autoResolved: true,
      autoResolvedReason: `No action taken for ${daysOld} days`,
      resolvedAt: new Date(),
    }
  );
  
  return result;
};

// ==================== VIRTUAL FIELDS ====================

// Virtual for target (populated based on targetType)
reportSchema.virtual('target', {
  ref: function () {
    const targetModels = {
      property: 'Property',
      user: 'User',
      message: 'Message',
      review: 'Review',
      conversation: 'Conversation',
    };
    return targetModels[this.targetType] || 'User';
  },
  localField: 'targetId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for formatted status in Arabic
reportSchema.virtual('statusAr').get(function () {
  const statusMap = {
    pending: 'قيد الانتظار',
    reviewing: 'قيد المراجعة',
    resolved: 'تم الحل',
    rejected: 'مرفوض',
    escalated: 'تم التصعيد',
  };
  return statusMap[this.status] || this.status;
});

// Virtual for formatted priority in Arabic
reportSchema.virtual('priorityAr').get(function () {
  const priorityMap = {
    low: 'منخفضة',
    medium: 'متوسطة',
    high: 'عالية',
    urgent: 'عاجلة',
  };
  return priorityMap[this.priority] || this.priority;
});

// Virtual for formatted category in Arabic
reportSchema.virtual('categoryAr').get(function () {
  const categoryMap = {
    spam: 'سبام/إزعاج',
    fraud: 'احتيال',
    inappropriate_content: 'محتوى غير مناسب',
    offensive_language: 'لغة مسيئة',
    fake_listing: 'إعلان مزيف',
    duplicate: 'مكرر',
    wrong_category: 'تصنيف خاطئ',
    price_mismatch: 'سعر غير مطابق',
    harassment: 'تحرش',
    illegal_activity: 'نشاط غير قانوني',
    other: 'أخرى',
  };
  return categoryMap[this.category] || this.category;
});

// Virtual for response time (in hours)
reportSchema.virtual('responseTimeHours').get(function () {
  if (!this.resolvedAt) return null;
  const diffTime = Math.abs(this.resolvedAt - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60));
});

// ==================== INDEXES ====================

// Create indexes for better query performance
reportSchema.index({ status: 1 });
reportSchema.index({ targetType: 1 });
reportSchema.index({ targetId: 1 });
reportSchema.index({ createdAt: -1 });
reportSchema.index({ reporter: 1 });
reportSchema.index({ priority: 1 });
reportSchema.index({ category: 1 });
reportSchema.index({ status: 1, priority: 1 });
reportSchema.index({ targetType: 1, targetId: 1, status: 1 });
reportSchema.index({ reporter: 1, status: 1 });
reportSchema.index({ createdAt: 1, status: 1 });

// Compound indexes for common queries
reportSchema.index({ status: 1, priority: 1, createdAt: 1 });
reportSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });
reportSchema.index({ reporter: 1, createdAt: -1 });
reportSchema.index({ category: 1, status: 1 });

// TTL index to delete old resolved/rejected reports after 180 days
reportSchema.index(
  { resolvedAt: 1 },
  {
    expireAfterSeconds: 15552000, // 180 days
    partialFilterExpression: { status: { $in: ['resolved', 'rejected'] } },
  }
);

// ==================== EXPORT MODEL ====================

const Report = mongoose.model('Report', reportSchema);

module.exports = Report;