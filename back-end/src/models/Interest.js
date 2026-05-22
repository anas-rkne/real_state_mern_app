// src/models/Interest.js
const mongoose = require('mongoose');

// Interest schema definition (طلبات الاهتمام بالعقارات)
const interestSchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property reference is required'],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'accepted', 'rejected', 'cancelled', 'completed'],
        message: 'Status must be one of: pending, accepted, rejected, cancelled, completed',
      },
      default: 'pending',
    },
    message: {
      type: String,
      maxlength: [500, 'Message cannot be more than 500 characters'],
      trim: true,
    },
    ownerViewed: {
      type: Boolean,
      default: false,
    },
    // Additional fields for negotiation
    proposedPrice: {
      type: Number,
      min: [0, 'Proposed price cannot be negative'],
    },
    proposedDeposit: {
      type: Number,
      min: [0, 'Proposed deposit cannot be negative'],
    },
    preferredVisitDate: {
      type: Date,
    },
    // Contact information for the interested user
    contactPhone: {
      type: String,
      trim: true,
    },
    contactEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },
    // Owner response fields
    ownerResponse: {
      type: String,
      maxlength: [500, 'Response cannot be more than 500 characters'],
      trim: true,
    },
    respondedAt: {
      type: Date,
    },
    // Completion fields
    completedAt: {
      type: Date,
    },
    completionNotes: {
      type: String,
      maxlength: [1000, 'Completion notes cannot be more than 1000 characters'],
      trim: true,
    },
    // Tracking
    viewedAt: {
      type: Date,
    },
    lastInteractionAt: {
      type: Date,
    },
    interactionHistory: [
      {
        action: {
          type: String,
          enum: ['created', 'viewed', 'accepted', 'rejected', 'cancelled', 'completed', 'responded'],
        },
        performedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
        notes: {
          type: String,
          maxlength: [500, 'Notes cannot be more than 500 characters'],
        },
      },
    ],
  },
  {
    timestamps: true, // This will handle createdAt and updatedAt automatically
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ==================== MIDDLEWARE ====================

// Pre-save middleware: Update updatedAt timestamp
interestSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Pre-save middleware: Check for duplicate interest requests
interestSchema.pre('save', async function (next) {
  // Only check for duplicates when creating a new document or changing property/user
  if (this.isNew || (this.isModified('property') && this.isModified('user'))) {
    try {
      const existingInterest = await mongoose.model('Interest').findOne({
        property: this.property,
        user: this.user,
        status: { $in: ['pending', 'accepted'] }, // Only check active requests
      });
      
      if (existingInterest && existingInterest._id.toString() !== this._id.toString()) {
        const error = new Error('Duplicate interest request: User already has an active request for this property');
        error.status = 400;
        return next(error);
      }
    } catch (error) {
      return next(error);
    }
  }
  next();
});

// Pre-save middleware: Log interaction history for status changes
interestSchema.pre('save', function (next) {
  if (this.isModified('status')) {
    const oldStatus = this._originalStatus || this.status;
    const actionMap = {
      accepted: 'accepted',
      rejected: 'rejected',
      cancelled: 'cancelled',
      completed: 'completed',
    };
    
    const action = actionMap[this.status];
    if (action) {
      this.interactionHistory.push({
        action,
        timestamp: new Date(),
        notes: `Status changed from ${oldStatus} to ${this.status}`,
      });
    }
  }
  
  if (this.isModified('ownerViewed') && this.ownerViewed && !this.viewedAt) {
    this.viewedAt = new Date();
    this.interactionHistory.push({
      action: 'viewed',
      timestamp: new Date(),
      notes: 'Owner viewed the interest request',
    });
  }
  
  if (this.isModified('ownerResponse') && this.ownerResponse) {
    this.respondedAt = new Date();
    this.lastInteractionAt = new Date();
    this.interactionHistory.push({
      action: 'responded',
      timestamp: new Date(),
      notes: 'Owner responded to the interest request',
    });
  }
  
  // Store original status for comparison
  // Track original status for comparison in subsequent hooks
  if (this.isModified('status') && !this._originalStatus) {
    this._originalStatus = this._original || this.status;
  }
  
  next();
});

// Pre-validate middleware: Set contact info from user if not provided
interestSchema.pre('validate', async function (next) {
  if ((!this.contactPhone || !this.contactEmail) && this.user) {
    try {
      const User = mongoose.model('User');
      const user = await User.findById(this.user);
      if (user) {
        if (!this.contactPhone && user.phone) {
          this.contactPhone = user.phone;
        }
        if (!this.contactEmail && user.email) {
          this.contactEmail = user.email;
        }
      }
    } catch (error) {
      // Continue even if user not found
      console.error('Error fetching user for contact info:', error.message);
    }
  }
  next();
});

// ==================== INSTANCE METHODS ====================

// Accept the interest request
interestSchema.methods.accept = async function (responseMessage = null) {
  if (this.status !== 'pending') {
    throw new Error(`Cannot accept interest request with status: ${this.status}`);
  }
  
  this.status = 'accepted';
  if (responseMessage) {
    this.ownerResponse = responseMessage;
  }
  this.respondedAt = new Date();
  this.lastInteractionAt = new Date();
  
  await this.save();
  return this;
};

// Reject the interest request
interestSchema.methods.reject = async function (responseMessage = null) {
  if (this.status !== 'pending') {
    throw new Error(`Cannot reject interest request with status: ${this.status}`);
  }
  
  this.status = 'rejected';
  if (responseMessage) {
    this.ownerResponse = responseMessage;
  }
  this.respondedAt = new Date();
  this.lastInteractionAt = new Date();
  
  await this.save();
  return this;
};

// Cancel the interest request (by the user)
interestSchema.methods.cancel = async function (reason = null) {
  if (this.status !== 'pending' && this.status !== 'accepted') {
    throw new Error(`Cannot cancel interest request with status: ${this.status}`);
  }
  
  this.status = 'cancelled';
  if (reason) {
    this.interactionHistory.push({
      action: 'cancelled',
      notes: reason,
      timestamp: new Date(),
    });
  }
  this.lastInteractionAt = new Date();
  
  await this.save();
  return this;
};

// Complete the transaction (by the owner)
interestSchema.methods.complete = async function (notes = null) {
  if (this.status !== 'accepted') {
    throw new Error(`Cannot complete interest request with status: ${this.status}. Only accepted requests can be completed.`);
  }
  
  this.status = 'completed';
  this.completedAt = new Date();
  this.lastInteractionAt = new Date();
  if (notes) {
    this.completionNotes = notes;
  }
  
  await this.save();
  return this;
};

// Mark as viewed by owner
interestSchema.methods.markAsViewed = async function () {
  if (!this.ownerViewed) {
    this.ownerViewed = true;
    this.viewedAt = new Date();
    await this.save();
  }
  return this;
};

// Add proposed price for negotiation
interestSchema.methods.makeOffer = async function (proposedPrice, proposedDeposit = null) {
  if (this.status !== 'pending' && this.status !== 'accepted') {
    throw new Error(`Cannot make offer with status: ${this.status}`);
  }
  
  this.proposedPrice = proposedPrice;
  if (proposedDeposit) {
    this.proposedDeposit = proposedDeposit;
  }
  this.lastInteractionAt = new Date();
  
  this.interactionHistory.push({
    action: 'responded',
    notes: `Made offer: ${proposedPrice} USD${proposedDeposit ? ` with deposit ${proposedDeposit} USD` : ''}`,
    timestamp: new Date(),
  });
  
  await this.save();
  return this;
};

// Set preferred visit date
interestSchema.methods.setVisitDate = async function (visitDate) {
  this.preferredVisitDate = visitDate;
  this.lastInteractionAt = new Date();
  
  this.interactionHistory.push({
    action: 'responded',
    notes: `Preferred visit date set to: ${visitDate.toLocaleDateString()}`,
    timestamp: new Date(),
  });
  
  await this.save();
  return this;
};

// Check if interest is active
interestSchema.methods.isActive = function () {
  return this.status === 'pending' || this.status === 'accepted';
};

// Check if interest can be modified
interestSchema.methods.canModify = function () {
  return this.status === 'pending';
};

// Get days since created
interestSchema.methods.getAgeInDays = function () {
  const now = new Date();
  const diffTime = Math.abs(now - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// ==================== STATIC METHODS ====================

// Get all pending interests for a property owner
interestSchema.statics.findPendingForOwner = async function (ownerId) {
  const Property = mongoose.model('Property');
  
  // First get all properties owned by this user
  const properties = await Property.find({ owner: ownerId }).select('_id');
  const propertyIds = properties.map(p => p._id);
  
  // Then find pending interests for those properties
  return this.find({
    property: { $in: propertyIds },
    status: 'pending',
  })
    .populate('property', 'title price type location.city thumbnail')
    .populate('user', 'name email phone avatar')
    .sort({ createdAt: -1 });
};

// Get all interests for a specific user
interestSchema.statics.findByUser = function (userId, status = null) {
  const query = { user: userId };
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .populate('property', 'title price type location.city thumbnail status')
    .sort({ createdAt: -1 });
};

// Get all interests for a specific property
interestSchema.statics.findByProperty = function (propertyId, status = null) {
  const query = { property: propertyId };
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .populate('user', 'name email phone avatar')
    .sort({ createdAt: -1 });
};

// Get statistics for a property owner
interestSchema.statics.getStatsForOwner = async function (ownerId) {
  const Property = mongoose.model('Property');
  
  // Get properties owned by this user
  const properties = await Property.find({ owner: ownerId }).select('_id');
  const propertyIds = properties.map(p => p._id);
  
  const stats = await this.aggregate([
    {
      $match: {
        property: { $in: propertyIds },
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
    pending: 0,
    accepted: 0,
    rejected: 0,
    cancelled: 0,
    completed: 0,
  };
  
  stats.forEach(stat => {
    result[stat._id] = stat.count;
    result.total += stat.count;
  });
  
  return result;
};

// Get recent interests (last 7 days)
interestSchema.statics.getRecentInterests = function (days = 7) {
  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - days);
  
  return this.find({
    createdAt: { $gte: sinceDate },
  })
    .populate('property', 'title price')
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
};

// ==================== VIRTUAL FIELDS ====================

// Virtual for formatted status in Arabic
interestSchema.virtual('statusAr').get(function () {
  const statusMap = {
    pending: 'قيد الانتظار',
    accepted: 'تم القبول',
    rejected: 'مرفوض',
    cancelled: 'ملغي',
    completed: 'مكتمل',
  };
  return statusMap[this.status] || this.status;
});

// Virtual for property details (populated)
interestSchema.virtual('propertyDetails', {
  ref: 'Property',
  localField: 'property',
  foreignField: '_id',
  justOne: true,
});

// Virtual for user details (populated)
interestSchema.virtual('userDetails', {
  ref: 'User',
  localField: 'user',
  foreignField: '_id',
  justOne: true,
  options: { select: 'name email phone avatar role' },
});

// Virtual for response time (in hours)
interestSchema.virtual('responseTimeHours').get(function () {
  if (!this.respondedAt) return null;
  const diffTime = Math.abs(this.respondedAt - this.createdAt);
  return Math.ceil(diffTime / (1000 * 60 * 60));
});

// ==================== INDEXES ====================

// Create indexes for better query performance
interestSchema.index({ property: 1 });
interestSchema.index({ user: 1 });
interestSchema.index({ status: 1 });
interestSchema.index({ createdAt: -1 });
interestSchema.index({ ownerViewed: 1 });
interestSchema.index({ updatedAt: -1 });
interestSchema.index({ property: 1, status: 1 });
interestSchema.index({ user: 1, status: 1 });
interestSchema.index({ property: 1, user: 1 }, { unique: true }); // Prevent duplicate active requests

// Compound indexes for common queries
interestSchema.index({ status: 1, createdAt: -1 });
interestSchema.index({ property: 1, status: 1, createdAt: -1 });
interestSchema.index({ user: 1, status: 1, createdAt: -1 });
interestSchema.index({ property: 1, user: 1, status: 1 });

// TTL index to automatically remove old cancelled/rejected interests after 90 days
interestSchema.index(
  { createdAt: 1 },
  {
    expireAfterSeconds: 7776000, // 90 days
    partialFilterExpression: { status: { $in: ['cancelled', 'rejected'] } },
  }
);

// ==================== EXPORT MODEL ====================

const Interest = mongoose.model('Interest', interestSchema);

module.exports = Interest;