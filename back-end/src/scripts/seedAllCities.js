// backend/src/scripts/seedAllCities.js
require('dotenv').config();
const mongoose = require('mongoose');
const City = require('../models/City');

const SYRIAN_CITIES = [
  { name: "Damascus", nameAr: "دمشق" },
  { name: "Aleppo", nameAr: "حلب" },
  { name: "Homs", nameAr: "حمص" },
  { name: "Latakia", nameAr: "اللاذقية" },
  { name: "Tartous", nameAr: "طرطوس" },
  { name: "Hama", nameAr: "حماة" },
  { name: "Deir ez-Zor", nameAr: "دير الزور" },
  { name: "Raqqa", nameAr: "الرقة" },
  { name: "Al-Hasakah", nameAr: "الحسكة" },
  { name: "Daraa", nameAr: "درعا" },
  { name: "As-Suwayda", nameAr: "السويداء" },
  { name: "Quneitra", nameAr: "القنيطرة" },
  { name: "Idlib", nameAr: "إدلب" }
];

const seedCities = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate');
    console.log('✅ Connected to MongoDB');

    for (const city of SYRIAN_CITIES) {
      await City.findOneAndUpdate(
        { name: city.name },
        { ...city, isActive: true, propertyCount: 0 },
        { upsert: true, new: true }
      );
    }
    
    console.log('✅ All 13 Syrian cities added/updated!');
    
    // عرض جميع المدن
    const allCities = await City.find().lean();
    console.log(`📊 Total cities: ${allCities.length}`);
    allCities.forEach(c => console.log(`  - ${c.nameAr} (${c.name})`));

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

seedCities();