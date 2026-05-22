// src/scripts/seed.js
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/database');

// Import models
const User = require('../models/User');
const Property = require('../models/Property');
const Category = require('../models/Category');
const City = require('../models/City');
const Interest = require('../models/Interest');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Review = require('../models/Review');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

const log = {
  info: (msg) => console.log(`${colors.blue}📘 ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️ ${msg}${colors.reset}`),
  data: (msg) => console.log(`${colors.cyan}📊 ${msg}${colors.reset}`),
  divider: () => console.log(`${colors.magenta}${'='.repeat(70)}${colors.reset}`),
  subDivider: () => console.log(`${colors.cyan}${'-'.repeat(70)}${colors.reset}`),
};

// ==================== SEED DATA ====================

// Cities data with districts (Syrian cities)
const citiesData = [
  {
    name: 'damascus',
    nameAr: 'دمشق',
    region: 'دمشق',
    areas: ['المركز', 'المزة', 'كفرسوسة', 'برزة', 'قدم', 'الميدان', 'الشاغور', 'ركن الدين', 'الصالحية', 'القابون', 'جرمانا', 'دومر', 'الحجر الأسود'],
    coordinates: [36.2765, 33.5138],
    isActive: true,
    featured: true,
    sortOrder: 1,
  },
  {
    name: 'aleppo',
    nameAr: 'حلب',
    region: 'حلب',
    areas: ['المركز', 'السليمانية', 'الميدان', 'الحمدانية', 'الشهباء', 'الزبدية', 'الكلاسة', 'الجديدة', 'بستان القصر', 'الشعار', 'الصاخور'],
    coordinates: [37.1627, 36.2021],
    isActive: true,
    featured: true,
    sortOrder: 2,
  },
  {
    name: 'homs',
    nameAr: 'حمص',
    region: 'حمص',
    areas: ['المركز', 'الوعر', 'الزهراء', 'باب السباع', 'باب تدمر', 'باب هود', 'الحميدية', 'الغوطة', 'الإنشاءات', 'المزرعة'],
    coordinates: [36.7239, 34.7307],
    isActive: true,
    featured: false,
    sortOrder: 3,
  },
  {
    name: 'latakia',
    nameAr: 'اللاذقية',
    region: 'اللاذقية',
    areas: ['المركز', 'الرمال الذهبية', 'ضهرة المغارة', 'الاسد', 'سان مارك', 'الريف', 'البهلولية', 'السبع بحرات'],
    coordinates: [35.7833, 35.5167],
    isActive: true,
    featured: true,
    sortOrder: 4,
  },
  {
    name: 'tartous',
    nameAr: 'طرطوس',
    region: 'طرطوس',
    areas: ['المركز', 'الروضة', 'الميناء', 'الصفصافة', 'الزبداني', 'الشيخ سعد', 'الدريكيش', 'بانياس'],
    coordinates: [35.8833, 34.8833],
    isActive: true,
    featured: false,
    sortOrder: 5,
  },
];

// Categories data
const categoriesData = [
  { name: 'apartment', nameAr: 'شقة', icon: '🏢', color: '#3498db', isActive: true, sortOrder: 1 },
  { name: 'villa', nameAr: 'فيلا', icon: '🏰', color: '#e74c3c', isActive: true, sortOrder: 2 },
  { name: 'house', nameAr: 'منزل', icon: '🏠', color: '#2ecc71', isActive: true, sortOrder: 3 },
  { name: 'land', nameAr: 'أرض', icon: '🏞️', color: '#f39c12', isActive: true, sortOrder: 4 },
  { name: 'shop', nameAr: 'محل تجاري', icon: '🏪', color: '#9b59b6', isActive: true, sortOrder: 5 },
  { name: 'office', nameAr: 'مكتب', icon: '🏢', color: '#1abc9c', isActive: true, sortOrder: 6 },
];

// Users data
const usersData = [
  {
    name: 'أحمد علي',
    email: 'owner@example.com',
    password: 'Password123!',
    phone: '0933123456',
    role: 'owner',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'سارة خالد',
    email: 'buyer@example.com',
    password: 'Password123!',
    phone: '0933123457',
    role: 'user',        // ✅ changed from 'buyer' to 'user'
    isVerified: true,
    isActive: true,
  },
  {
    name: 'محمود حسن',
    email: 'admin@example.com',
    password: 'Admin123!',
    phone: '0933123458',
    role: 'admin',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'ليلى محمد',
    email: 'seller@example.com',
    password: 'Password123!',
    phone: '0933123459',
    role: 'owner',
    isVerified: true,
    isActive: true,
  },
  {
    name: 'كريم ناصر',
    email: 'renter@example.com',
    password: 'Password123!',
    phone: '0933123460',
    role: 'user',        // ✅ changed from 'buyer' to 'user'
    isVerified: false,
    isActive: true,
  },
];

// Generate properties data
const generatePropertiesData = (users, cities, categories) => {
  const properties = [];
  
  const saleProperties = [
    {
      title: 'شقة فاخرة للبيع في دمشق',
      description: 'شقة فاخرة بمساحة 180 متر مربع، تتكون من 3 غرف نوم وصالة كبيرة ومطبخ مجهز وحديقة خاصة. تتميز بإطلالة رائعة على المدينة.',
      price: 250000,
      type: 'sale',
      location: { city: 'damascus', area: 'المزة', address: 'شارع المزة، قرب السفارات' },
      specs: { rooms: 3, bathrooms: 2, area: 180, floor: 4, totalFloors: 8 },
      features: ['موقف سيارات', 'حديقة', 'اطلالة رائعة', 'نظام تدفئة مركزي', 'مصعد'],
      images: ['property1.jpg', 'property1-1.jpg'],
      status: 'published',
      views: 150,
    },
    {
      title: 'فيلا فاخرة للبيع في حلب',
      description: 'فيلا مستقلة بمساحة 400 متر مربع، 4 غرف نوم، حديقة واسعة، مسبح خاص، وموقف سيارات كبير.',
      price: 450000,
      type: 'sale',
      location: { city: 'aleppo', area: 'السليمانية', address: 'منطقة السليمانية الراقية' },
      specs: { rooms: 4, bathrooms: 3, area: 400, floor: 0, totalFloors: 2 },
      features: ['مسبح', 'حديقة كبيرة', 'موقف سيارات', 'نظام أمان', 'ساونا'],
      images: ['property2.jpg', 'property2-1.jpg'],
      status: 'published',
      views: 89,
    },
    {
      title: 'أرض للبيع في اللاذقية',
      description: 'أرض سكنية تجارية بمساحة 600 متر مربع، مطلة على البحر، قرب الخدمات العامة.',
      price: 180000,
      type: 'sale',
      location: { city: 'latakia', area: 'الرمال الذهبية', address: 'منطقة الرمال الذهبية، قرب الكورنيش' },
      specs: { rooms: 0, bathrooms: 0, area: 600 },
      features: ['اطلالة بحرية', 'موقع ممتاز', 'قرب الخدمات', 'منطقة راقية'],
      images: ['property3.jpg'],
      status: 'published',
      views: 67,
    },
  ];
  
  const rentProperties = [
    {
      title: 'شقة للإيجار في دمشق',
      description: 'شقة مفروشة بالكامل، مناسبة للعائلات، تتكون من غرفتين نوم وصالة كبيرة ومطبخ حديث.',
      price: 500,
      type: 'rent',
      location: { city: 'damascus', area: 'كفرسوسة', address: 'شارع الجلاء، قرب الجامعة' },
      specs: { rooms: 2, bathrooms: 1, area: 120, floor: 3, totalFloors: 5 },
      features: ['مفروش بالكامل', 'قرب المواصلات', 'تكييف مركزي', 'كهرباء 24 ساعة'],
      images: ['property4.jpg', 'property4-1.jpg'],
      status: 'published',
      views: 210,
    },
    {
      title: 'مكتب للإيجار في حلب',
      description: 'مكتب مجهز بالكامل في منطقة تجارية مميزة، مناسب للشركات والمؤسسات.',
      price: 300,
      type: 'rent',
      location: { city: 'aleppo', area: 'الحمدانية', address: 'شارع الحمدانية التجاري' },
      specs: { rooms: 0, bathrooms: 1, area: 80, floor: 2, totalFloors: 4 },
      features: ['مجهز بالكامل', 'إنترنت فايبر', 'قرب بنوك', 'خدمات حراسة'],
      images: ['property5.jpg'],
      status: 'published',
      views: 78,
    },
  ];
  
  const allProperties = [...saleProperties, ...rentProperties];
  
  allProperties.forEach((property, index) => {
    const city = cities.find(c => c.name === property.location.city);
    if (city) {
      property.location.city = city.name;
    }
    
    const category = categories.find(c => c.name === 'apartment');
    if (category) {
      property.category = category._id;
    }
    
    const owner = users.find(u => u.role === 'owner');
    if (owner) {
      property.owner = owner._id;
    }
    
    property.postedDate = new Date();
    property.postedDate.setDate(property.postedDate.getDate() - Math.floor(Math.random() * 30));
  });
  
  return allProperties;
};

// ==================== MAIN SEED FUNCTION ====================

const seedDatabase = async (deleteExisting = true) => {
  try {
    log.divider();
    log.info('STARTING DATABASE SEEDING');
    log.divider();
    console.log();

    // Connect to database
    log.info('Connecting to database...');
    await connectDB();
    log.success('Database connected successfully');
    console.log();

    if (deleteExisting) {
      log.warning('Deleting existing data...');
      await User.deleteMany({});
      await Property.deleteMany({});
      await City.deleteMany({});
      await Category.deleteMany({});
      await Interest.deleteMany({});
      await Conversation.deleteMany({});
      await Message.deleteMany({});
      await Notification.deleteMany({});
      await Review.deleteMany({});
      log.success('Existing data cleared');
      console.log();
    }

    // ==================== SEED CITIES ====================
    log.info('Seeding cities...');
    const cities = [];
    for (const cityData of citiesData) {
      const city = new City({
        name: cityData.name,
        nameAr: cityData.nameAr,
        region: cityData.region,
        areas: cityData.areas,
        coordinates: cityData.coordinates,
        isActive: cityData.isActive,
        featured: cityData.featured,
        sortOrder: cityData.sortOrder,
      });
      await city.save();
      cities.push(city);
      log.success(`✓ Added city: ${cityData.nameAr}`);
    }
    log.data(`Total cities seeded: ${cities.length}`);
    console.log();

    // ==================== SEED CATEGORIES ====================
    log.info('Seeding categories...');
    const categories = [];
    for (const catData of categoriesData) {
      const category = new Category(catData);
      await category.save();
      categories.push(category);
      log.success(`✓ Added category: ${catData.nameAr}`);
    }
    log.data(`Total categories seeded: ${categories.length}`);
    console.log();

    // ==================== SEED USERS ====================
    log.info('Seeding users...');
    const users = [];
    for (const userData of usersData) {
      const hashedPassword = await bcrypt.hash(userData.password, 12);
      const user = new User({
        ...userData,
        password: hashedPassword,
      });
      await user.save();
      users.push(user);
      log.success(`✓ Added user: ${userData.name} (${userData.email}) - Role: ${userData.role}`);
    }
    log.data(`Total users seeded: ${users.length}`);
    console.log();

    // ==================== SEED PROPERTIES ====================
    log.info('Seeding properties...');
    const propertiesData = generatePropertiesData(users, cities, categories);
    
    for (const propertyData of propertiesData) {
      const property = new Property(propertyData);
      await property.save();
      log.success(`✓ Added property: ${propertyData.title} - ${propertyData.type === 'sale' ? '💰 للبيع' : '🔑 للإيجار'} - ${propertyData.price.toLocaleString()} ${propertyData.type === 'sale' ? '$' : '$/شهر'}`);
    }
    log.data(`Total properties seeded: ${propertiesData.length}`);
    console.log();

    // ==================== SUMMARY ====================
    log.divider();
    log.success('✅ DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    log.divider();
    console.log();
    
    log.data('📊 SEEDING SUMMARY:');
    log.subDivider();
    log.info(`🏙️  Cities: ${cities.length}`);
    log.info(`📂 Categories: ${categories.length}`);
    log.info(`👥 Users: ${users.length}`);
    log.info(`🏠 Properties: ${propertiesData.length}`);
    console.log();
    
    log.info('🔐 TEST ACCOUNTS:');
    log.subDivider();
    log.info('📧 Admin: admin@example.com / Admin123!');
    log.info('📧 Owner: owner@example.com / Password123!');
    log.info('📧 Buyer: buyer@example.com / Password123!');
    log.info('📧 Seller: seller@example.com / Password123!');
    log.info('📧 Renter: renter@example.com / Password123!');
    console.log();
    
    log.divider();
    
  } catch (error) {
    log.error('❌ SEEDING FAILED!');
    log.error(`Error: ${error.message}`);
    console.error(error.stack);
    throw error;
  } finally {
    await disconnectDB();
    log.info('Database connection closed');
  }
};

// Parse command line arguments
const args = process.argv.slice(2);
const deleteExisting = !args.includes('--no-clear');
const showHelp = args.includes('--help') || args.includes('-h');

if (showHelp) {
  console.log(`
${colors.cyan}Usage:${colors.reset}
  npm run seed
  node src/scripts/seed.js [options]

${colors.cyan}Options:${colors.reset}
  --no-clear    Keep existing data (don't delete before seeding)
  --help, -h    Show this help message

${colors.cyan}Examples:${colors.reset}
  npm run seed                    # Clear existing data and seed fresh data
  node src/scripts/seed.js --no-clear  # Add seed data without deleting existing
  `);
  process.exit(0);
}

// Run the seed function
if (require.main === module) {
  seedDatabase(deleteExisting)
    .then(() => {
      console.log();
      log.success('🎉 Seeding script finished successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error();
      log.error('💥 Seeding script failed!');
      log.error(error.message);
      process.exit(1);
    });
}

module.exports = {
  seedDatabase,
  citiesData,
  usersData,
  generatePropertiesData,
};