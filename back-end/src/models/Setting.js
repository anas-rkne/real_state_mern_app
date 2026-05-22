const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
  siteName: {
    type: String,
    default: 'Real Estate Platform',
  },
  siteDescription: {
    type: String,
    default: '',
  },
  contactEmail: {
    type: String,
    default: '',
  },
  contactPhone: {
    type: String,
    default: '',
  },
  address: {
    type: String,
    default: '',
  },
  maintenanceMode: {
    type: Boolean,
    default: false,
  },
  commissionRate: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  currency: {
    type: String,
    default: 'SYP',
    enum: ['SYP', 'USD', 'EUR', 'TRY'],
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Setting', settingSchema);
