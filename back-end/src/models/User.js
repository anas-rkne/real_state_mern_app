// src/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// User schema definition
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a name'],
      trim: true,
      maxlength: [50, 'Name cannot be more than 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password by default in queries
    },
    role: {
      type: String,
      enum: {
        values: ['user', 'owner', 'broker', 'admin'],
        message: '{VALUE} is not a valid role',
      },
      default: 'user',
    },
    phone: {
      type: String,
       required: false,
      trim: true,
       default: '',  
      match: [/^[0-9]{10,15}$/, 'Please add a valid phone number'],
    },
    avatar: {
      type: String,
      default: 'default-avatar.png',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationToken: {
      type: String,
    },
    resetPasswordToken: {
      type: String,
    },
    resetPasswordExpire: {
      type: Date,
    },
    favorites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Property',
      },
    ],
    lastActive: {
      type: Date,
      default: Date.now,
    },
    // Additional fields for owners/brokers
    company: {
      type: String,
      trim: true,
      maxlength: [100, 'Company name cannot be more than 100 characters'],
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot be more than 500 characters'],
    },
    socialMedia: {
      facebook: { type: String, trim: true },
      twitter: { type: String, trim: true },
      instagram: { type: String, trim: true },
      linkedin: { type: String, trim: true },
    },
    // Statistics
    propertiesCount: {
      type: Number,
      default: 0,
    },
    totalViews: {
      type: Number,
      default: 0,
    },
    rating: {
      type: Number,
      min: [0, 'Rating cannot be less than 0'],
      max: [5, 'Rating cannot be more than 5'],
      default: 0,
    },
    // Account status
    isActive: {
      type: Boolean,
      default: true,
    },
    deactivatedAt: {
      type: Date,
    },
    // Login tracking
    lastLogin: {
      type: Date,
    },
    loginCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ==================== MIDDLEWARE ====================

// Pre-save middleware: Hash password before saving
userSchema.pre('save', async function (next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) {
    return next();
  }

  try {
    // Hash password with bcrypt
    const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS) || 10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware: Update lastActive timestamp
userSchema.pre('save', function (next) {
  if (this.isModified()) {
    this.lastActive = Date.now();
  }
  next();
});

// Pre-save middleware: Set company name for brokers and owners if not provided
userSchema.pre('save', function (next) {
  if ((this.role === 'broker' || this.role === 'owner') && !this.company) {
    this.company = `${this.name}'s Agency`;
  }
  next();
});

// Pre-remove middleware: Clean up user's properties before deleting
userSchema.pre('remove', async function (next) {
  try {
    const Property = mongoose.model('Property');
    // Delete all properties owned by this user
    await Property.deleteMany({ owner: this._id });
    // Remove user from favorites in all properties
    await Property.updateMany(
      { 'favoritedBy': this._id },
      { $pull: { favoritedBy: this._id } }
    );
    next();
  } catch (error) {
    next(error);
  }
});

// ==================== INSTANCE METHODS ====================

// Compare entered password with hashed password
userSchema.methods.comparePassword = async function (candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('Password comparison failed');
  }
};

// Generate JWT token for authentication
userSchema.methods.getSignedJwtToken = function () {
  try {
    const token = jwt.sign(
      {
        id: this._id,
        email: this.email,
        role: this.role,
        name: this.name,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      }
    );
    return token;
  } catch (error) {
    throw new Error('Token generation failed');
  }
};

// Generate email verification token
userSchema.methods.generateVerificationToken = function () {
  // Generate random token
  const verificationToken = crypto.randomBytes(32).toString('hex');
  
  // Set verification token (expires in 24 hours)
  this.verificationToken = crypto
    .createHash('sha256')
    .update(verificationToken)
    .digest('hex');
  
  // Save the token (without saving the entire document)
  return this.save({ validateBeforeSave: false });
  
  return verificationToken;
};

// Generate reset password token
userSchema.methods.getResetPasswordToken = function () {
  // Generate token
  const resetToken = crypto.randomBytes(20).toString('hex');
  
  // Hash token and set to resetPasswordToken field
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  // Set expire (10 minutes)
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;
  
  return resetToken;
};

// Update last active timestamp
userSchema.methods.updateLastActive = async function () {
  this.lastActive = Date.now();
  await this.save({ validateBeforeSave: false });
};

// Increment login count and update last login
userSchema.methods.recordLogin = async function () {
  this.loginCount += 1;
  this.lastLogin = Date.now();
  await this.save({ validateBeforeSave: false });
};

// Add property to favorites
userSchema.methods.addToFavorites = async function (propertyId) {
  if (!this.isFavorite(propertyId)) {
    this.favorites.push(propertyId);
    await this.save();
    return true;
  }
  return false;
};

// Remove property from favorites
userSchema.methods.removeFromFavorites = async function (propertyId) {
  this.favorites = this.favorites.filter(
    (fav) => fav.toString() !== propertyId.toString()
  );
  await this.save();
  return true;
};

// Check if property is in favorites
userSchema.methods.isFavorite = function (propertyId) {
  return this.favorites.some((fav) => fav.toString() === propertyId.toString());
};

// Increment properties count
userSchema.methods.incrementPropertiesCount = async function () {
  this.propertiesCount += 1;
  await this.save({ validateBeforeSave: false });
};

// Decrement properties count
userSchema.methods.decrementPropertiesCount = async function () {
  if (this.propertiesCount > 0) {
    this.propertiesCount -= 1;
    await this.save({ validateBeforeSave: false });
  }
};

// Deactivate user account
userSchema.methods.deactivate = async function () {
  this.isActive = false;
  this.deactivatedAt = Date.now();
  await this.save({ validateBeforeSave: false });
};

// Activate user account
userSchema.methods.activate = async function () {
  this.isActive = true;
  this.deactivatedAt = null;
  await this.save({ validateBeforeSave: false });
};

// ==================== STATIC METHODS ====================

// Find active users
userSchema.statics.findActive = function () {
  return this.find({ isActive: true });
};

// Find users by role
userSchema.statics.findByRole = function (role) {
  return this.find({ role, isActive: true });
};

// Get top agents (owners/brokers with most properties)
userSchema.statics.getTopAgents = function (limit = 10) {
  return this.find({ 
    role: { $in: ['owner', 'broker'] }, 
    isActive: true 
  })
    .sort({ propertiesCount: -1, rating: -1 })
    .limit(limit);
};

// ==================== VIRTUAL FIELDS ====================

// Virtual for user's full profile URL
userSchema.virtual('profileUrl').get(function () {
  return `${process.env.BASE_URL || 'http://localhost:5000'}/api/v1/users/${this._id}`;
});

// Virtual for user's avatar URL
userSchema.virtual('avatarUrl').get(function () {
  if (this.avatar && this.avatar !== 'default-avatar.png') {
    return `${process.env.BASE_URL || 'http://localhost:5000'}/uploads/profiles/${this.avatar}`;
  }
  return `${process.env.BASE_URL || 'http://localhost:5000'}/uploads/default-avatar.png`;
});

// Virtual for user's property listings (populated)
userSchema.virtual('properties', {
  ref: 'Property',
  localField: '_id',
  foreignField: 'owner',
  justOne: false,
});

// ==================== INDEXES ====================

// Create indexes for better query performance
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ isActive: 1, role: 1 });
userSchema.index({ lastActive: -1 });
userSchema.index({ propertiesCount: -1 });
userSchema.index({ rating: -1 });
userSchema.index({ verificationToken: 1 });
userSchema.index({ resetPasswordToken: 1 });

// Compound indexes
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ role: 1, propertiesCount: -1 });
userSchema.index({ city: 1, createdAt: -1 });

// ==================== EXPORT MODEL ====================

const User = mongoose.model('User', userSchema);

module.exports = User;