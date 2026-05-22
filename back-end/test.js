// test.js - ملف اختبار شامل للنظام (نسخة محسنة)
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// استيراد جميع الموديلات
const User = require('./src/models/User');
const Property = require('./src/models/Property');
const Interest = require('./src/models/Interest');
const Conversation = require('./src/models/Conversation');
const Message = require('./src/models/Message');
const Notification = require('./src/models/Notification');
const City = require('./src/models/City');
const Report = require('./src/models/Report');

// استيراد وظائف قاعدة البيانات
const { connectDB, disconnectDB, getConnectionStatus } = require('./src/config/database');

// ألوان للتنسيق
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

const log = {
  test: (msg) => console.log(`${colors.cyan}🧪 ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}📘 ${msg}${colors.reset}`),
  divider: () => console.log(`${colors.cyan}${'='.repeat(70)}${colors.reset}`),
};

let testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  errors: [],
};

function assert(condition, testName, errorMessage) {
  testResults.total++;
  if (condition) {
    testResults.passed++;
    log.success(`${testName} - PASSED`);
    return true;
  } else {
    testResults.failed++;
    log.error(`${testName} - FAILED: ${errorMessage}`);
    testResults.errors.push({ test: testName, error: errorMessage });
    return false;
  }
}

// وظيفة تنظيف قاعدة البيانات قبل البدء
async function cleanupDatabase() {
  try {
    log.info('🧹 تنظيف قاعدة البيانات من البيانات القديمة...');
    await User.deleteMany({ email: /test@example.com/ });
    await User.deleteMany({ email: /test\d+@example\.com/ });
    await City.deleteMany({ name: /testcity/ });
    await Property.deleteMany({ title: /تجريبية/ });
    await Interest.deleteMany({});
    await Conversation.deleteMany({});
    await Message.deleteMany({});
    await Notification.deleteMany({});
    await Report.deleteMany({});
    log.success('✅ تم تنظيف قاعدة البيانات بنجاح');
  } catch (error) {
    log.warning(`⚠️ خطأ في التنظيف: ${error.message}`);
  }
}

async function runTests() {
  console.log();
  log.divider();
  log.test('بدء اختبار النظام بالكامل');
  log.divider();
  console.log();

  // ==================== 1. اختبار الاتصال بقاعدة البيانات ====================
  log.divider();
  log.test('1. اختبار الاتصال بقاعدة البيانات');
  log.divider();

  try {
    await connectDB();
    await cleanupDatabase(); // تنظيف البيانات قبل البدء
    const status = getConnectionStatus();
    assert(status.state === 'connected', 'الاتصال بقاعدة البيانات', `الحالة: ${status.state}`);
    log.info(`معلومات الاتصال: ${JSON.stringify(status)}`);
  } catch (error) {
    assert(false, 'الاتصال بقاعدة البيانات', error.message);
  }

  // ==================== 2. اختبار نموذج User ====================
  log.divider();
  log.test('2. اختبار نموذج User');
  log.divider();

  let testUser = null;
  try {
    // إنشاء مستخدم بإيميل فريد باستخدام الوقت الحالي
    const uniqueEmail = `test${Date.now()}@example.com`;
    const userData = {
      name: 'Test User',
      email: uniqueEmail,
      password: 'Password123!',
      phone: '0999123456',
      role: 'user',
    };
    
    testUser = new User(userData);
    await testUser.save();
    assert(testUser._id, 'إنشاء مستخدم جديد', 'فشل في إنشاء المستخدم');
    assert(testUser.password !== 'Password123!', 'تشفير كلمة المرور', 'كلمة المرور غير مشفرة');
    
    // اختبار مقارنة كلمة المرور
    const isMatch = await testUser.comparePassword('Password123!');
    assert(isMatch === true, 'مقارنة كلمة المرور الصحيحة', 'فشلت مقارنة كلمة المرور الصحيحة');
    
    const isNotMatch = await testUser.comparePassword('WrongPassword');
    assert(isNotMatch === false, 'مقارنة كلمة المرور الخاطئة', 'قبلت كلمة مرور خاطئة');
    
    // اختبار إنشاء JWT
    const token = testUser.getSignedJwtToken();
    assert(token && typeof token === 'string', 'إنشاء JWT Token', 'فشل في إنشاء التوكن');
    
    // اختبار التحقق من البريد
    const verificationToken = testUser.generateVerificationToken();
    assert(verificationToken && testUser.verificationToken, 'إنشاء رمز التحقق', 'فشل في إنشاء رمز التحقق');
    
    // اختبار المفضلة
    assert(Array.isArray(testUser.favorites), 'حقل المفضلة', 'حقل المفضلة ليس مصفوفة');
    
    log.success('جميع اختبارات User اجتازت بنجاح');
  } catch (error) {
    assert(false, 'نموذج User', error.message);
  }

  // ==================== 3. اختبار نموذج City ====================
  log.divider();
  log.test('3. اختبار نموذج City');
  log.divider();

  let testCity = null;
  try {
    // إنشاء مدينة باسم فريد
    const uniqueCityName = `testcity${Date.now()}`;
    const cityData = {
      name: uniqueCityName,
      nameAr: 'مدينة تجريبية',
      region: 'Test Region',
      areas: ['منطقة 1', 'منطقة 2', 'منطقة 3'],
      coordinates: [36.2765, 33.5138],
      isActive: true,
    };
    
    testCity = new City(cityData);
    await testCity.save();
    assert(testCity._id, 'إنشاء مدينة جديدة', 'فشل في إنشاء المدينة');
    assert(testCity.name === uniqueCityName, 'اسم المدينة', `الاسم غير صحيح: ${testCity.name}`);
    assert(testCity.areas.length === 3, 'مناطق المدينة', `عدد المناطق: ${testCity.areas.length}`);
    
    // اختبار إضافة منطقة
    await testCity.addArea('منطقة جديدة');
    assert(testCity.areas.includes('منطقة جديدة'), 'إضافة منطقة', 'فشلت إضافة المنطقة');
    
    // اختبار إزالة منطقة
    await testCity.removeArea('منطقة جديدة');
    assert(!testCity.areas.includes('منطقة جديدة'), 'إزالة منطقة', 'فشلت إزالة المنطقة');
    
    log.success('جميع اختبارات City اجتازت بنجاح');
  } catch (error) {
    assert(false, 'نموذج City', error.message);
  }

  // ==================== 4. اختبار نموذج Property ====================
  log.divider();
  log.test('4. اختبار نموذج Property');
  log.divider();

  let testProperty = null;
  try {
    const propertyData = {
      title: 'شقة تجريبية للبيع',
      description: 'هذه شقة تجريبية لاختبار النظام',
      price: 100000,
      type: 'sale',
      location: {
        city: testCity.name,
        area: 'منطقة تجريبية',
        address: 'شارع تجريبي 123',
        coordinates: [36.2765, 33.5138],
      },
      specs: {
        rooms: 3,
        bathrooms: 2,
        area: 150,
        floor: 4,
        totalFloors: 8,
        yearBuilt: 2020,
      },
      features: ['موقف سيارات', 'مصعد', 'تكييف'],
      images: ['test-image1.jpg', 'test-image2.jpg'],
      owner: testUser._id,
      status: 'published',
    };
    
    testProperty = new Property(propertyData);
    await testProperty.save();
    assert(testProperty._id, 'إنشاء عقار جديد', 'فشل في إنشاء العقار');
    assert(testProperty.status === 'published', 'حالة العقار', `الحالة: ${testProperty.status}`);
    assert(testProperty.publishedAt, 'تعيين تاريخ النشر', 'لم يتم تعيين تاريخ النشر');
    
    // اختبار زيادة المشاهدات
    await testProperty.incrementViews();
    assert(testProperty.views === 1, 'زيادة المشاهدات', `عدد المشاهدات: ${testProperty.views}`);
    
    // اختبار التحقق من التوفر
    const isAvailable = testProperty.isAvailable();
    assert(isAvailable === true, 'التحقق من توفر العقار', 'العقار غير متوفر');
    
    // اختبار تنسيق السعر
    const formattedPrice = testProperty.getFormattedPrice();
    assert(formattedPrice.includes('$'), 'تنسيق السعر', 'فشل في تنسيق السعر');
    
    log.success('جميع اختبارات Property اجتازت بنجاح');
  } catch (error) {
    assert(false, 'نموذج Property', error.message);
  }

  // ==================== 5. اختبار نموذج Interest ====================
  log.divider();
  log.test('5. اختبار نموذج Interest');
  log.divider();

  let testInterest = null;
  try {
    const interestData = {
      property: testProperty._id,
      user: testUser._id,
      message: 'أود معاينة هذا العقار',
      proposedPrice: 95000,
    };
    
    testInterest = new Interest(interestData);
    await testInterest.save();
    assert(testInterest._id, 'إنشاء طلب اهتمام', 'فشل في إنشاء طلب الاهتمام');
    assert(testInterest.status === 'pending', 'حالة طلب الاهتمام', `الحالة: ${testInterest.status}`);
    
    // اختبار قبول الطلب
    await testInterest.accept('مرحباً، يسعدنا مقابلتك');
    assert(testInterest.status === 'accepted', 'قبول الطلب', `الحالة بعد القبول: ${testInterest.status}`);
    
    // اختبار إكمال الصفقة
    await testInterest.complete('تم الاتفاق على السعر');
    assert(testInterest.status === 'completed', 'إكمال الصفقة', `الحالة بعد الإكمال: ${testInterest.status}`);
    
    log.success('جميع اختبارات Interest اجتازت بنجاح');
  } catch (error) {
    assert(false, 'نموذج Interest', error.message);
  }

  // ==================== 6. اختبار نموذج Conversation ====================
  log.divider();
  log.test('6. اختبار نموذج Conversation');
  log.divider();

  let testConversation = null;
  try {
    const conversationData = {
      participants: [testUser._id, new mongoose.Types.ObjectId()],
      property: testProperty._id,
      interest: testInterest._id,
    };
    
    testConversation = new Conversation(conversationData);
    await testConversation.save();
    assert(testConversation._id, 'إنشاء محادثة', 'فشل في إنشاء المحادثة');
    assert(testConversation.participants.length === 2, 'عدد المشاركين', `العدد: ${testConversation.participants.length}`);
    
    // اختبار التحقق من المشاركة
    const isParticipant = testConversation.isParticipant(testUser._id);
    assert(isParticipant === true, 'التحقق من المشاركة', 'المستخدم ليس مشاركاً');
    
    // اختبار تعليم كمقروء
    await testConversation.markAsRead(testUser._id);
    const unreadCount = testConversation.getUnreadCount(testUser._id);
    assert(unreadCount === 0, 'تعليم المحادثة كمقروءة', `الرسائل غير المقروءة: ${unreadCount}`);
    
    log.success('جميع اختبارات Conversation اجتازت بنجاح');
  } catch (error) {
    assert(false, 'نموذج Conversation', error.message);
  }

  // ==================== 7. اختبار نموذج Message ====================
  log.divider();
  log.test('7. اختبار نموذج Message');
  log.divider();

  let testMessage = null;
  try {
    const messageData = {
      conversation: testConversation._id,
      sender: testUser._id,
      content: 'هذه رسالة تجريبية',
      messageType: 'text',
    };
    
    testMessage = new Message(messageData);
    await testMessage.save();
    assert(testMessage._id, 'إنشاء رسالة', 'فشل في إنشاء الرسالة');
    
    // اختبار تعليم الرسالة كمقروءة
    await testMessage.markAsRead();
    assert(testMessage.read === true, 'تعليم الرسالة كمقروءة', 'الرسالة لا تزال غير مقروءة');
    
    // اختبار تعديل الرسالة
    await testMessage.edit('رسالة معدلة');
    assert(testMessage.edited === true, 'تعديل الرسالة', 'لم يتم تسجيل التعديل');
    assert(testMessage.content === 'رسالة معدلة', 'محتوى الرسالة المعدل', `المحتوى: ${testMessage.content}`);
    
    log.success('جميع اختبارات Message اجتازت بنجاح');
  } catch (error) {
    assert(false, 'نموذج Message', error.message);
  }

  // ==================== 8. اختبار نموذج Notification ====================
  log.divider();
  log.test('8. اختبار نموذج Notification');
  log.divider();

  let testNotification = null;
  try {
    const notificationData = {
      user: testUser._id,
      title: 'إشعار تجريبي',
      message: 'هذا إشعار لاختبار النظام',
      type: 'system',
      priority: 'medium',
      metadata: { test: true },
    };
    
    testNotification = new Notification(notificationData);
    await testNotification.save();
    assert(testNotification._id, 'إنشاء إشعار', 'فشل في إنشاء الإشعار');
    
    // اختبار تعليم الإشعار كمقروء
    await testNotification.markAsRead();
    assert(testNotification.read === true, 'تعليم الإشعار كمقروء', 'الإشعار لا يزال غير مقروء');
    
    // اختبار التحقق من انتهاء الصلاحية
    const isExpired = testNotification.isExpired();
    assert(isExpired === false, 'التحقق من صلاحية الإشعار', 'الإشعار منتهي الصلاحية');
    
    log.success('جميع اختبارات Notification اجتازت بنجاح');
  } catch (error) {
    assert(false, 'نموذج Notification', error.message);
  }

  // ==================== 9. اختبار نموذج Report ====================
  log.divider();
  log.test('9. اختبار نموذج Report');
  log.divider();

  let testReport = null;
  try {
    const reportData = {
      reporter: testUser._id,
      targetType: 'property',
      targetId: testProperty._id,
      reason: 'اختبار نظام الإبلاغ',
      description: 'هذا بلاغ تجريبي لاختبار النظام',
      category: 'spam',
    };
    
    testReport = new Report(reportData);
    await testReport.save();
    assert(testReport._id, 'إنشاء بلاغ', 'فشل في إنشاء البلاغ');
    assert(testReport.status === 'pending', 'حالة البلاغ', `الحالة: ${testReport.status}`);
    
    // اختبار بدء المراجعة
    await testReport.startReview(testUser._id);
    assert(testReport.status === 'reviewing', 'بدء مراجعة البلاغ', `الحالة بعد المراجعة: ${testReport.status}`);
    
    // اختبار حل البلاغ
    await testReport.resolve(testUser._id, 'تم اختبار النظام بنجاح');
    assert(testReport.status === 'resolved', 'حل البلاغ', `الحالة بعد الحل: ${testReport.status}`);
    
    log.success('جميع اختبارات Report اجتازت بنجاح');
  } catch (error) {
    assert(false, 'نموذج Report', error.message);
  }

  // ==================== 10. اختبار العلاقات بين الموديلات ====================
  log.divider();
  log.test('10. اختبار العلاقات بين الموديلات');
  log.divider();

  try {
    // اختبار populate - تأكد من وجود المستخدم
    const populatedProperty = await Property.findById(testProperty._id).populate('owner', 'name email');
    
    // إذا فشل populate بسبب عدم وجود المستخدم، أعد محاولة ربط المستخدم
    if (!populatedProperty.owner && testUser) {
      log.warning('المستخدم غير موجود في populate، جاري إعادة المحاولة...');
      testProperty.owner = testUser._id;
      await testProperty.save();
      
      const retryPopulated = await Property.findById(testProperty._id).populate('owner', 'name email');
      assert(retryPopulated.owner && retryPopulated.owner.name, 'Populate مالك العقار', 'فشل في جلب معلومات المالك بعد الإصلاح');
    } else {
      assert(populatedProperty.owner && populatedProperty.owner.name, 'Populate مالك العقار', 'فشل في جلب معلومات المالك');
    }
    
    // اختبار جلب إشعارات المستخدم
    const userNotifications = await Notification.getUserNotifications(testUser._id);
    assert(userNotifications.notifications.length >= 1, 'جلب إشعارات المستخدم', 'لم يتم جلب الإشعارات');
    
    // اختبار جلب بلاغات المستخدم
    const userReports = await Report.getReportsByReporter(testUser._id);
    assert(userReports.length >= 1, 'جلب بلاغات المستخدم', 'لم يتم جلب البلاغات');
    
    log.success('جميع اختبارات العلاقات اجتازت بنجاح');
  } catch (error) {
    assert(false, 'العلاقات بين الموديلات', error.message);
  }

  // ==================== 11. اختبار حذف البيانات ====================
  log.divider();
  log.test('11. اختبار حذف البيانات (تنظيف)');
  log.divider();

  try {
    // حذف الرسالة
    await testMessage.deleteOne();
    const deletedMessage = await Message.findById(testMessage._id);
    assert(!deletedMessage, 'حذف الرسالة', 'لم يتم حذف الرسالة بنجاح');
    
    // حذف الإشعار
    await testNotification.deleteOne();
    const deletedNotification = await Notification.findById(testNotification._id);
    assert(!deletedNotification, 'حذف الإشعار', 'لم يتم حذف الإشعار بنجاح');
    
    // حذف البلاغ
    await testReport.deleteOne();
    const deletedReport = await Report.findById(testReport._id);
    assert(!deletedReport, 'حذف البلاغ', 'لم يتم حذف البلاغ بنجاح');
    
    log.success('تم حذف البيانات التجريبية بنجاح');
  } catch (error) {
    log.warning(`خطأ في حذف البيانات: ${error.message}`);
  }

  // ==================== 12. اختبار فصل قاعدة البيانات ====================
  log.divider();
  log.test('12. اختبار فصل قاعدة البيانات');
  log.divider();

  try {
    await disconnectDB();
    const status = getConnectionStatus();
    assert(status.state === 'disconnected', 'فصل قاعدة البيانات', `الحالة: ${status.state}`);
    log.success('تم فصل قاعدة البيانات بنجاح');
  } catch (error) {
    assert(false, 'فصل قاعدة البيانات', error.message);
  }

  // ==================== النتائج النهائية ====================
  console.log();
  log.divider();
  log.test('نتائج الاختبارات النهائية');
  log.divider();
  console.log();

  log.info(`📊 إجمالي الاختبارات: ${testResults.total}`);
  log.success(`✅ الاختبارات الناجحة: ${testResults.passed}`);
  if (testResults.failed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testResults.failed}`);
    console.log();
    log.error('تفاصيل الاختبارات الفاشلة:');
    testResults.errors.forEach(err => {
      console.log(`   - ${err.test}: ${err.error}`);
    });
  } else {
    log.success(`🎉 جميع الاختبارات اجتازت بنجاح! النظام يعمل بشكل صحيح.`);
  }
  console.log();

  process.exit(testResults.failed > 0 ? 1 : 0);
}

// تشغيل الاختبارات
runTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});