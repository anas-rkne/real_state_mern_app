require('dotenv').config();
const mongoose = require('mongoose');
const Notification = require('../models/Notification');

const clearNotifications = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate');
    console.log('✅ Connected to MongoDB');
    
    const result = await Notification.deleteMany({ type: 'message' });
    console.log(`✅ Deleted ${result.deletedCount} message notifications`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
};

clearNotifications();