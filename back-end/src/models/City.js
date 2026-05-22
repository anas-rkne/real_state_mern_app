// src/models/City.js
const mongoose = require('mongoose');

// City schema definition (المدن والمناطق)
const citySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'City name is required'],
      unique: true,
      trim: true,
      lowercase: true,
    },
    nameAr: {
      type: String,
      required: [true, 'Arabic city name is required'],
      trim: true,
    },
    region: {
      type: String,
      required: [true, 'Region is required'],
      trim: true,
    },
    areas: {
      type: [String],
      default: [],
      validate: {
        validator: function (value) {
          return value.length <= 100;
        },
        message: 'Cannot have more than 100 areas per city',
      },
    },
    coordinates: {
      type: [Number],
      validate: {
        validator: function (value) {
          return !value || (value.length === 2 && 
            value[0] >= -180 && value[0] <= 180 && 
            value[1] >= -90 && value[1] <= 90);
        },
        message: 'Coordinates must be valid [longitude, latitude]',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    propertyCount: {
      type: Number,
      default: 0,
      min: [0, 'Property count cannot be negative'],
    },
    averagePrice: {
      type: Number,
      default: 0,
      min: [0, 'Average price cannot be negative'],
    },
    image: {
      type: String,
      default: 'default-city.jpg',
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot be more than 1000 characters'],
      trim: true,
    },
    population: {
      type: Number,
      min: 0,
    },
    postalCode: {
      type: String,
      trim: true,
    },
    timezone: {
      type: String,
      default: 'Asia/Damascus',
    },
    popularLandmarks: [
      {
        name: String,
        coordinates: [Number],
      },
    ],
    totalViews: {
      type: Number,
      default: 0,
    },
    monthlyStats: {
      type: Map,
      of: Object,
      default: () => new Map(),
    },
    featured: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ==================== MIDDLEWARE ====================

// Pre-save middleware: Ensure name is trimmed and lowercased
citySchema.pre('save', function (next) {
  if (this.name) {
    this.name = this.name.toLowerCase().trim();
  }
  if (this.nameAr) {
    this.nameAr = this.nameAr.trim();
  }
  if (this.region) {
    this.region = this.region.trim();
  }
  next();
});

// Pre-save middleware: Remove duplicate areas
citySchema.pre('save', function (next) {
  if (this.areas && this.areas.length > 0) {
    this.areas = [...new Set(this.areas.map(area => area.trim()))];
  }
  next();
});

// Pre-save middleware: Set default image if not provided
citySchema.pre('save', function (next) {
  if (!this.image || this.image === 'default-city.jpg') {
    const cityImages = {
      'دمشق': 'damascus.jpg',
      'حلب': 'aleppo.jpg',
      'حمص': 'homs.jpg',
      'اللاذقية': 'latakia.jpg',
      'طرطوس': 'tartous.jpg',
      'الحسكة': 'al-hasakah.jpg',
      'السويداء': 'as-suwayda.jpg',
      'درعا': 'daraa.jpg',
      'دير الزور': 'deir-ez-zor.jpg',
      'حماة': 'hama.jpg',
      'إدلب': 'idlib.jpg',
      'القنيطرة': 'quneitra.jpg',
      'الرقة': 'raqqa.jpg',
    };
    this.image = cityImages[this.nameAr] || 'default-city.jpg';
  }
  next();
});

// ==================== INSTANCE METHODS ====================

// Update property count and average price based on active properties
citySchema.methods.updateStats = async function () {
  try {
    const Property = mongoose.model('Property');
    
    const stats = await Property.aggregate([
      {
        $match: {
          'location.city': this.name,
          status: 'published',
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
          totalViews: { $sum: '$views' },
        },
      },
    ]);
    
    if (stats.length > 0) {
      this.propertyCount = stats[0].count;
      this.averagePrice = Math.round(stats[0].avgPrice || 0);
      this.totalViews = stats[0].totalViews || 0;
    } else {
      this.propertyCount = 0;
      this.averagePrice = 0;
    }
    
    const currentMonth = new Date().toISOString().slice(0, 7);
    this.monthlyStats.set(currentMonth, {
      propertyCount: this.propertyCount,
      averagePrice: this.averagePrice,
      views: this.totalViews,
    });
    
    const months = Array.from(this.monthlyStats.keys()).sort();
    if (months.length > 12) {
      const monthsToDelete = months.slice(0, months.length - 12);
      monthsToDelete.forEach(month => this.monthlyStats.delete(month));
    }
    
    await this.save({ validateBeforeSave: false });
    return this;
  } catch (error) {
    console.error(`Error updating stats for city ${this.name}:`, error.message);
    throw error;
  }
};

// Increment view count for city
citySchema.methods.incrementViews = async function () {
  this.totalViews += 1;
  await this.save({ validateBeforeSave: false });
  return this.totalViews;
};

// Add new area to city
citySchema.methods.addArea = async function (areaName) {
  if (!areaName || areaName.trim() === '') {
    throw new Error('Area name is required');
  }
  
  const trimmedArea = areaName.trim();
  if (!this.areas.includes(trimmedArea)) {
    this.areas.push(trimmedArea);
    await this.save();
    return true;
  }
  return false;
};

// Remove area from city
citySchema.methods.removeArea = async function (areaName) {
  if (!areaName) {
    throw new Error('Area name is required');
  }
  
  const initialLength = this.areas.length;
  this.areas = this.areas.filter(area => area !== areaName);
  if (this.areas.length !== initialLength) {
    await this.save();
    return true;
  }
  return false;
};

// Get property statistics by type (sale/rent)
citySchema.methods.getPropertyStatsByType = async function () {
  const Property = mongoose.model('Property');
  
  const stats = await Property.aggregate([
    {
      $match: {
        'location.city': this.name,
        status: 'published',
      },
    },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        avgPrice: { $avg: '$price' },
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' },
      },
    },
  ]);
  
  const result = {
    sale: { count: 0, avgPrice: 0, minPrice: 0, maxPrice: 0 },
    rent: { count: 0, avgPrice: 0, minPrice: 0, maxPrice: 0 },
  };
  
  stats.forEach(stat => {
    if (stat._id === 'sale') {
      result.sale = {
        count: stat.count,
        avgPrice: Math.round(stat.avgPrice || 0),
        minPrice: stat.minPrice || 0,
        maxPrice: stat.maxPrice || 0,
      };
    } else if (stat._id === 'rent') {
      result.rent = {
        count: stat.count,
        avgPrice: Math.round(stat.avgPrice || 0),
        minPrice: stat.minPrice || 0,
        maxPrice: stat.maxPrice || 0,
      };
    }
  });
  
  return result;
};

// Get popular areas (areas with most properties)
citySchema.methods.getPopularAreas = async function (limit = 5) {
  const Property = mongoose.model('Property');
  
  const areas = await Property.aggregate([
    {
      $match: {
        'location.city': this.name,
        status: 'published',
      },
    },
    {
      $group: {
        _id: '$location.area',
        count: { $sum: 1 },
        avgPrice: { $avg: '$price' },
      },
    },
    {
      $sort: { count: -1 },
    },
    {
      $limit: limit,
    },
  ]);
  
  return areas;
};

// Get price range for city
citySchema.methods.getPriceRange = async function () {
  const Property = mongoose.model('Property');
  
  const stats = await Property.aggregate([
    {
      $match: {
        'location.city': this.name,
        status: 'published',
      },
    },
    {
      $group: {
        _id: null,
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' },
        avgPrice: { $avg: '$price' },
      },
    },
  ]);
  
  if (stats.length > 0) {
    return {
      min: stats[0].minPrice || 0,
      max: stats[0].maxPrice || 0,
      avg: Math.round(stats[0].avgPrice || 0),
    };
  }
  
  return { min: 0, max: 0, avg: 0 };
};

// ==================== STATIC METHODS ====================

// Get all active cities with property counts
citySchema.statics.getActiveCities = async function () {
  return this.find({ isActive: true })
    .sort({ sortOrder: 1, nameAr: 1 })
    .select('name nameAr region areas propertyCount averagePrice image');
};

// Get featured cities
citySchema.statics.getFeaturedCities = async function (limit = 6) {
  return this.find({ isActive: true, featured: true })
    .sort({ propertyCount: -1, sortOrder: 1 })
    .limit(limit);
};

// Get top cities by property count
citySchema.statics.getTopCities = async function (limit = 10) {
  return this.find({ isActive: true })
    .sort({ propertyCount: -1, averagePrice: -1 })
    .limit(limit);
};

// Search cities by name
citySchema.statics.searchCities = async function (searchTerm, limit = 10) {
  const regex = new RegExp(searchTerm, 'i');
  return this.find({
    $or: [
      { name: regex },
      { nameAr: regex },
      { region: regex },
    ],
    isActive: true,
  })
    .limit(limit)
    .sort({ propertyCount: -1 });
};

// Get city statistics for dashboard
citySchema.statics.getDashboardStats = async function () {
  const stats = await this.aggregate([
    {
      $match: { isActive: true },
    },
    {
      $group: {
        _id: null,
        totalCities: { $sum: 1 },
        totalProperties: { $sum: '$propertyCount' },
        totalViews: { $sum: '$totalViews' },
        averageCityPrice: { $avg: '$averagePrice' },
      },
    },
  ]);
  
  if (stats.length > 0) {
    return stats[0];
  }
  
  return {
    totalCities: 0,
    totalProperties: 0,
    totalViews: 0,
    averageCityPrice: 0,
  };
};

// Update all cities' stats (for cron job)
citySchema.statics.updateAllCitiesStats = async function () {
  const cities = await this.find({ isActive: true });
  const results = [];
  
  for (const city of cities) {
    try {
      await city.updateStats();
      results.push({
        city: city.nameAr,
        propertyCount: city.propertyCount,
        success: true,
      });
    } catch (error) {
      results.push({
        city: city.nameAr,
        success: false,
        error: error.message,
      });
    }
  }
  
  return results;
};

// ==================== VIRTUAL FIELDS ====================

// Virtual for formatted city name
citySchema.virtual('displayName').get(function () {
  return `${this.nameAr} (${this.name})`;
});

// Virtual for full region name
citySchema.virtual('fullRegion').get(function () {
  return `${this.nameAr} - ${this.region}`;
});

// Virtual for city image URL
citySchema.virtual('imageUrl').get(function () {
  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  return `${baseUrl}/uploads/cities/${this.image}`;
});

// Virtual for property count formatted
citySchema.virtual('propertyCountFormatted').get(function () {
  if (this.propertyCount >= 1000) {
    return `${(this.propertyCount / 1000).toFixed(1)}k`;
  }
  return this.propertyCount.toString();
});

// Virtual for average price formatted
citySchema.virtual('averagePriceFormatted').get(function () {
  if (this.averagePrice >= 1000000) {
    return `${(this.averagePrice / 1000000).toFixed(1)}M $`;
  }
  if (this.averagePrice >= 1000) {
    return `${(this.averagePrice / 1000).toFixed(0)}k $`;
  }
  return `${this.averagePrice} $`;
});

// Virtual for properties (populated)
citySchema.virtual('properties', {
  ref: 'Property',
  localField: 'name',
  foreignField: 'location.city',
  justOne: false,
  options: { 
    match: { status: 'published' },
    limit: 10,
    sort: { createdAt: -1 }
  },
});

// Virtual for region in Arabic
citySchema.virtual('regionAr').get(function () {
  const regionMap = {
    'damascus': 'دمشق',
    'aleppo': 'حلب',
    'homs': 'حمص',
    'latakia': 'اللاذقية',
    'tartous': 'طرطوس',
    'riif dimashq': 'ريف دمشق',
    'quneitra': 'القنيطرة',
    'daraa': 'درعا',
    'as-suwayda': 'السويداء',
    'idlib': 'إدلب',
    'hama': 'حماة',
    'deir ez-zor': 'دير الزور',
    'hasakah': 'الحسكة',
    'raqqa': 'الرقة',
  };
  return regionMap[this.region?.toLowerCase()] || this.region;
});

// ==================== INDEXES ====================

citySchema.index({ name: 1 }, { unique: true });
citySchema.index({ region: 1 });
citySchema.index({ isActive: 1 });
citySchema.index({ propertyCount: -1 });
citySchema.index({ nameAr: 1 });
citySchema.index({ featured: 1, isActive: 1 });
citySchema.index({ sortOrder: 1 });
citySchema.index({ isActive: 1, propertyCount: -1 });
citySchema.index({ isActive: 1, nameAr: 1 });
citySchema.index({ region: 1, isActive: 1 });
citySchema.index({ name: 'text', nameAr: 'text', region: 'text', areas: 'text' });

// ==================== EXPORT MODEL ====================

const City = mongoose.model('City', citySchema);

module.exports = City;