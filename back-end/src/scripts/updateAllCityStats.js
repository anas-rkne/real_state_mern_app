// backend/src/scripts/updateAllCityStats.js
require('dotenv').config();
const mongoose = require('mongoose');
const City = require('../models/City');
const Property = require('../models/Property');

const updateAllCityStats = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate');
    console.log('✅ Connected to MongoDB\n');

    const cities = await City.find({ isActive: true });
    console.log(`📊 Found ${cities.length} cities\n`);
    
    for (const city of cities) {
      // ✅ حساب عدد العقارات المنشورة في هذه المدينة
      const count = await Property.countDocuments({
        $or: [
          { 'location.city': city.name },
          { 'location.city': city.nameAr }
        ],
        status: 'published'
      });
      
      // ✅ حساب متوسط السعر
      const stats = await Property.aggregate([
        {
          $match: {
            $or: [
              { 'location.city': city.name },
              { 'location.city': city.nameAr }
            ],
            status: 'published'
          }
        },
        {
          $group: {
            _id: null,
            avgPrice: { $avg: '$price' },
            count: { $sum: 1 }
          }
        }
      ]);
      
      city.propertyCount = stats[0]?.count || 0;
      city.averagePrice = Math.round(stats[0]?.avgPrice || 0);
      await city.save({ validateBeforeSave: false });
      
      console.log(`✅ ${city.nameAr || city.name}: ${city.propertyCount} عقار | متوسط السعر: ${city.averagePrice.toLocaleString()} ل.س`);
    }

    console.log('\n🎉 All city stats updated successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

updateAllCityStats();