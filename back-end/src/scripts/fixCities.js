require('dotenv').config();
const mongoose = require('mongoose');
const Property = require('../models/Property');

const fixCityNames = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate');
    console.log('✅ Connected to MongoDB');

    // تحديث أسماء المدن
    const updates = [
      { old: 'damascus', new: 'دمشق' },
      { old: 'aleppo', new: 'حلب' },
      { old: 'latakia', new: 'اللاذقية' },
      { old: 'homs', new: 'حمص' },
      { old: 'hama', new: 'حماة' },
      { old: 'tartous', new: 'طرطوس' }
    ];

    for (const update of updates) {
      const result = await Property.updateMany(
        { 'location.city': update.old },
        { $set: { 'location.city': update.new } }
      );
      console.log(`✅ Updated ${result.modifiedCount} properties from "${update.old}" to "${update.new}"`);
    }

    console.log('🎉 All city names fixed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

fixCityNames();