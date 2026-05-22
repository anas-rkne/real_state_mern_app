// src/models/Property.js
const mongoose = require('mongoose');

// Property schema definition
const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a property title'],
      trim: true,
      maxlength: [200, 'Title cannot be more than 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please add a description'],
      maxlength: [5000, 'Description cannot be more than 5000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Please add a price'],
      min: [0, 'Price cannot be negative'],
    },
    type: {
      type: String,
      enum: {
        values: ['sale', 'rent'],
        message: 'Type must be either sale or rent',
      },
      required: [true, 'Please specify property type (sale/rent)'],
    },
    location: {
      city: {
        type: String,
        required: [true, 'Please add a city'],
        trim: true,
      },
      area: {
        type: String,
        required: [true, 'Please add an area/district'],
        trim: true,
      },
      address: {
        type: String,
        trim: true,
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        index: '2dsphere',
        validate: {
          validator: function (value) {
            return !value || (value.length === 2 && 
              value[0] >= -180 && value[0] <= 180 && 
              value[1] >= -90 && value[1] <= 90);
          },
          message: 'Coordinates must be valid [longitude, latitude]',
        },
      },
    },
    specs: {
      rooms: {
        type: Number,
        min: [0, 'Number of rooms cannot be negative'],
        default: 0,
      },
      bathrooms: {
        type: Number,
        min: [0, 'Number of bathrooms cannot be negative'],
        default: 0,
      },
      area: {
        type: Number,
        required: [true, 'Please add the property area'],
        min: [1, 'Area must be at least 1 square meter'],
      },
      floor: {
        type: Number,
        min: [-1, 'Floor cannot be less than -1'],
      },
      totalFloors: {
        type: Number,
        min: [1, 'Total floors must be at least 1'],
      },
      yearBuilt: {
        type: Number,
        min: [1800, 'Year built cannot be before 1800'],
        max: [new Date().getFullYear(), 'Year built cannot be in the future'],
      },
      parking: {
        type: Boolean,
        default: false,
      },
      furnished: {
        type: String,
        enum: ['unfurnished', 'semi-furnished', 'fully-furnished'],
        default: 'unfurnished',
      },
    },
    features: {
      type: [String],
      default: [],
      validate: {
        validator: function (value) {
          return value.length <= 30; // Max 30 features
        },
        message: 'Cannot have more than 30 features',
      },
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: function (value) {
          return value.length <= 20; // Max 20 images
        },
        message: 'Cannot have more than 20 images',
      },
    },
    thumbnail: {
      type: String,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Property must have an owner'],
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'published', 'negotiation', 'reserved', 'sold', 'rented', 'archived'],
        message: 'Invalid property status',
      },
      default: 'draft',
    },
    views: {
      type: Number,
      default: 0,
    },
    publishedAt: {
      type: Date,
    },
    expiresAt: {
      type: Date,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    // Additional fields for rent properties
    rentPeriod: {
      type: String,
      enum: ['monthly', 'yearly', 'daily'],
      default: 'monthly',
    },
    deposit: {
      type: Number,
      min: [0, 'Deposit cannot be negative'],
    },
    // Additional fields for sale properties
    isNegotiable: {
      type: Boolean,
      default: false,
    },
    // Contact information
    contactPhone: {
      type: String,
      trim: true,
    },
    contactEmail: {
      type: String,
      lowercase: true,
      trim: true,
    },
    // Statistics
    totalInquiries: {
      type: Number,
      default: 0,
    },
    lastInquiryAt: {
      type: Date,
    },
    // Virtual fields will be populated
    favoritedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ==================== MIDDLEWARE ====================

// Pre-save middleware: combined hook for all pre-save logic
propertySchema.pre('save', function (next) {
  // Set publishedAt when status changes to 'published'
  if (this.isModified('status') && this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
    if (!this.expiresAt) {
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + 30);
      this.expiresAt = expiryDate;
    }
  }

  // Set expiresAt when property is sold or rented
  if (this.isModified('status') && (this.status === 'sold' || this.status === 'rented')) {
    this.expiresAt = new Date();
  }

  // Set thumbnail from first image if not provided
  if (!this.thumbnail && this.images && this.images.length > 0) {
    this.thumbnail = this.images[0];
  }

  // Validate rent period for rent properties
  if (this.type === 'rent' && !this.rentPeriod) {
    this.rentPeriod = 'monthly';
  }

  // Format features (remove duplicates and trim)
  if (this.features && this.features.length > 0) {
    this.features = [...new Set(this.features.map(f => f.trim()))];
  }

  next();
});

// Pre-remove middleware: Clean up references before deleting property
propertySchema.pre('remove', async function (next) {
  try {
    const User = mongoose.model('User');
    // Remove this property from all users' favorites
    await User.updateMany(
      { favorites: this._id },
      { $pull: { favorites: this._id } }
    );
    next();
  } catch (error) {
    next(error);
  }
});

// ==================== INSTANCE METHODS ====================

// Increment view count
propertySchema.methods.incrementViews = async function () {
  this.views += 1;
  await this.save({ validateBeforeSave: false });
  return this.views;
};

// Check if property is available (not sold or rented)
propertySchema.methods.isAvailable = function () {
  return this.status !== 'sold' && this.status !== 'rented' && this.status !== 'archived';
};

// Check if property is published and not expired
propertySchema.methods.isPublished = function () {
  const now = new Date();
  return this.status === 'published' && (!this.expiresAt || this.expiresAt > now);
};

// Mark property as sold
propertySchema.methods.markAsSold = async function () {
  if (this.type === 'sale') {
    this.status = 'sold';
    await this.save();
    return true;
  }
  return false;
};

// Mark property as rented
propertySchema.methods.markAsRented = async function () {
  if (this.type === 'rent') {
    this.status = 'rented';
    await this.save();
    return true;
  }
  return false;
};

// Renew property listing (extend expiration date)
propertySchema.methods.renew = async function (days = 30) {
  if (this.status === 'published' || this.status === 'draft') {
    const newExpiry = new Date();
    newExpiry.setDate(newExpiry.getDate() + days);
    this.expiresAt = newExpiry;
    
    if (this.status === 'draft') {
      this.status = 'published';
      this.publishedAt = new Date();
    }
    
    await this.save();
    return true;
  }
  return false;
};

// Add inquiry to property
propertySchema.methods.addInquiry = async function () {
  this.totalInquiries += 1;
  this.lastInquiryAt = new Date();
  await this.save({ validateBeforeSave: false });
};

// Update property features
propertySchema.methods.updateFeatures = async function (newFeatures) {
  this.features = [...new Set(newFeatures.map(f => f.trim()))];
  await this.save();
  return this.features;
};

// Add image to property
propertySchema.methods.addImage = async function (imagePath) {
  this.images.push(imagePath);
  if (!this.thumbnail) {
    this.thumbnail = imagePath;
  }
  await this.save();
  return this.images;
};

// Remove image from property
propertySchema.methods.removeImage = async function (imagePath) {
  this.images = this.images.filter(img => img !== imagePath);
  if (this.thumbnail === imagePath && this.images.length > 0) {
    this.thumbnail = this.images[0];
  } else if (this.thumbnail === imagePath && this.images.length === 0) {
    this.thumbnail = null;
  }
  await this.save();
  return this.images;
};

// Get formatted price with currency
propertySchema.methods.getFormattedPrice = function () {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  
  let priceStr = formatter.format(this.price);
  if (this.type === 'rent') {
    priceStr += `/${this.rentPeriod === 'monthly' ? 'month' : this.rentPeriod === 'yearly' ? 'year' : 'day'}`;
  }
  
  return priceStr;
};

// ==================== STATIC METHODS ====================

// Get all available properties
propertySchema.statics.findAvailable = function () {
  return this.find({
    status: 'published',
    expiresAt: { $gt: new Date() },
  });
};

// Get featured properties
propertySchema.statics.findFeatured = function (limit = 6) {
  return this.find({
    isFeatured: true,
    status: 'published',
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Get properties by city
propertySchema.statics.findByCity = function (city, limit = 20) {
  return this.find({
    'location.city': { $regex: new RegExp(city, 'i') },
    status: 'published',
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Get properties within radius (km)
propertySchema.statics.findWithinRadius = function (longitude, latitude, radiusKm = 10) {
  // Convert radius from km to meters (Earth's radius = 6378.1 km)
  const radiusInMeters = radiusKm * 1000;
  
  return this.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude],
        },
        $maxDistance: radiusInMeters,
      },
    },
    status: 'published',
    expiresAt: { $gt: new Date() },
  });
};

// Get statistics for dashboard
propertySchema.statics.getStats = async function () {
  const stats = await this.aggregate([
    {
      $group: {
        _id: null,
        totalProperties: { $sum: 1 },
        totalViews: { $sum: '$views' },
        publishedProperties: {
          $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] },
        },
        soldProperties: {
          $sum: { $cond: [{ $eq: ['$status', 'sold'] }, 1, 0] },
        },
        rentedProperties: {
          $sum: { $cond: [{ $eq: ['$status', 'rented'] }, 1, 0] },
        },
        averagePrice: { $avg: '$price' },
        totalArea: { $sum: '$specs.area' },
      },
    },
  ]);
  
  return stats[0] || {
    totalProperties: 0,
    totalViews: 0,
    publishedProperties: 0,
    soldProperties: 0,
    rentedProperties: 0,
    averagePrice: 0,
    totalArea: 0,
  };
};

// ==================== VIRTUAL FIELDS ====================

// Virtual for property age (in days since published)
propertySchema.virtual('ageInDays').get(function () {
  if (!this.publishedAt) return null;
  const now = new Date();
  const diffTime = Math.abs(now - this.publishedAt);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

// Virtual for formatted address
propertySchema.virtual('formattedAddress').get(function () {
  let address = `${this.location.city}, ${this.location.area}`;
  if (this.location.address) {
    address += ` - ${this.location.address}`;
  }
  return address;
});

// Virtual for property URL
propertySchema.virtual('propertyUrl').get(function () {
  return `${process.env.BASE_URL || 'http://localhost:5000'}/api/v1/properties/${this._id}`;
});

// Virtual for owner info (populated)
propertySchema.virtual('ownerInfo', {
  ref: 'User',
  localField: 'owner',
  foreignField: '_id',
  justOne: true,
  options: { select: 'name email phone avatar role' },
});

// Virtual for favorites count
propertySchema.virtual('favoritesCount').get(function () {
  return this.favoritedBy ? this.favoritedBy.length : 0;
});

// ==================== INDEXES ====================

// Create indexes for better query performance
propertySchema.index({ status: 1 });
propertySchema.index({ 'location.city': 1 });
propertySchema.index({ price: 1 });
propertySchema.index({ createdAt: -1 });
propertySchema.index({ owner: 1 });
propertySchema.index({ type: 1 });
propertySchema.index({ isFeatured: 1 });
propertySchema.index({ expiresAt: 1 });
propertySchema.index({ publishedAt: -1 });
propertySchema.index({ views: -1 });
propertySchema.index({ 'specs.area': 1 });
propertySchema.index({ 'location.coordinates': '2dsphere' });

// Compound indexes for common queries
propertySchema.index({ status: 1, type: 1 });
propertySchema.index({ status: 1, 'location.city': 1 });
propertySchema.index({ status: 1, price: 1 });
propertySchema.index({ status: 1, publishedAt: -1 });
propertySchema.index({ owner: 1, status: 1 });
propertySchema.index({ type: 1, status: 1, price: 1 });
propertySchema.index({ 'location.city': 1, status: 1, price: 1 });
propertySchema.index({ isFeatured: 1, status: 1, publishedAt: -1 });

// Text search index
propertySchema.index({
  title: 'text',
  description: 'text',
  'location.city': 'text',
  'location.area': 'text',
  features: 'text',
});

// ==================== EXPORT MODEL ====================

const Property = mongoose.model('Property', propertySchema);

module.exports = Property;