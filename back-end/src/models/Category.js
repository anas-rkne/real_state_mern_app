// src/models/Category.js
const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    unique: true,
    trim: true,
    lowercase: true,
  },
  nameAr: {
    type: String,
    required: [true, 'Arabic category name is required'],
    unique: true,
    trim: true,
  },
  icon: {
    type: String,
    default: '🏠',
  },
  color: {
    type: String,
    default: '#3498db',
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters'],
    trim: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  sortOrder: {
    type: Number,
    default: 0,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Virtual for property count
categorySchema.virtual('propertyCount', {
  ref: 'Property',
  localField: '_id',
  foreignField: 'category',
  count: true,
});

// Indexes
categorySchema.index({ name: 1 }, { unique: true });
categorySchema.index({ nameAr: 1 }, { unique: true });
categorySchema.index({ isActive: 1 });
categorySchema.index({ sortOrder: 1 });

module.exports = mongoose.model('Category', categorySchema);