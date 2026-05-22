// test-user-dashboard.js - اختبار شامل لدوال لوحة تحكم المستخدم
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let ownerToken = null;
let buyerToken = null;
let adminToken = null;
let testPropertyId = null;

// Colors
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

const log = {
  test: (msg) => console.log(`${colors.cyan}🧪 ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}📘 ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️ ${msg}${colors.reset}`),
  divider: () => console.log(`${colors.magenta}${'='.repeat(80)}${colors.reset}`),
  subDivider: () => console.log(`${colors.cyan}${'-'.repeat(80)}${colors.reset}`),
};

let testsPassed = 0;
let testsFailed = 0;
let totalTests = 0;

function assert(condition, testName, expected, actual) {
  totalTests++;
  if (condition) {
    testsPassed++;
    log.success(`${testName} - PASSED`);
    return true;
  } else {
    testsFailed++;
    log.error(`${testName} - FAILED`);
    console.log(`   Expected: ${expected}`);
    console.log(`   Actual: ${actual}`);
    return false;
  }
}

// ==================== 1. تسجيل الدخول ====================

async function loginUsers() {
  log.divider();
  log.test('🔐 1. تسجيل الدخول');
  log.divider();

  try {
    // Owner login
    const ownerRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'owner@example.com',
      password: 'Password123!',
    });
    ownerToken = ownerRes.data.token;
    log.success(`✅ تم تسجيل الدخول كمالك: ${ownerRes.data.user.name}`);

    // Buyer login
    const buyerRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'buyer@example.com',
      password: 'Password123!',
    });
    buyerToken = buyerRes.data.token;
    log.success(`✅ تم تسجيل الدخول كمشتري: ${buyerRes.data.user.name}`);

    // Admin login
    const adminRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@example.com',
      password: 'Admin123!',
    });
    adminToken = adminRes.data.token;
    log.success(`✅ تم تسجيل الدخول كمدير: ${adminRes.data.user.name}`);

    return true;
  } catch (error) {
    log.error(`❌ فشل تسجيل الدخول: ${error.message}`);
    return false;
  }
}

// ==================== 2. الحصول على عقار للاختبار ====================

async function getTestProperty() {
  log.subDivider();
  log.test('2. الحصول على عقار للاختبار');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/properties`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    if (res.data.data && res.data.data.length > 0) {
      testPropertyId = res.data.data[0].id;
      log.info(`   ✅ تم العثور على عقار: ${testPropertyId}`);
      return true;
    } else {
      log.warning('⚠️ لا يوجد عقار، يرجى تشغيل seed أولاً');
      return false;
    }
  } catch (error) {
    log.error(`❌ فشل جلب العقار: ${error.message}`);
    return false;
  }
}

// ==================== 3. اختبار إحصائيات المستخدم (Dashboard Stats) ====================

async function testGetUserDashboardStats() {
  log.divider();
  log.test('3. اختبار إحصائيات المستخدم (GET /dashboard/stats)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/stats`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '3.1 جلب إحصائيات المستخدم', 'success: true', res.data.success);
    
    if (res.data.success) {
      const data = res.data.data;
      
      log.info(`\n📊 === إحصائيات المستخدم ===`);
      
      // معلومات المستخدم
      log.info(`\n👤 معلومات المستخدم:`);
      log.info(`   الاسم: ${data.user?.name}`);
      log.info(`   البريد: ${data.user?.email}`);
      log.info(`   الدور: ${data.user?.role}`);
      log.info(`   التقييم: ${data.user?.rating || 0} ⭐`);
      log.info(`   تاريخ الانضمام: ${new Date(data.user?.joinDate).toLocaleDateString()}`);
      log.info(`   عدد العقارات: ${data.user?.propertiesCount || 0}`);
      log.info(`   المفضلة: ${data.user?.favoritesCount || 0}`);
      
      // إحصائيات العقارات
      log.info(`\n🏠 إحصائيات العقارات:`);
      log.info(`   الإجمالي: ${data.properties?.total || 0}`);
      log.info(`   منشور: ${data.properties?.published || 0}`);
      log.info(`   مسودة: ${data.properties?.draft || 0}`);
      log.info(`   مباع: ${data.properties?.sold || 0}`);
      log.info(`   مؤجر: ${data.properties?.rented || 0}`);
      log.info(`   إجمالي المشاهدات: ${data.properties?.totalViews || 0}`);
      log.info(`   إجمالي الاستفسارات: ${data.properties?.totalInquiries || 0}`);
      
      // إحصائيات طلبات الاهتمام
      log.info(`\n💬 طلبات الاهتمام:`);
      log.info(`   مستلمة - إجمالي: ${data.interests?.received?.total || 0}`);
      log.info(`   مستلمة - معلقة: ${data.interests?.received?.pending || 0}`);
      log.info(`   مستلمة - مقبولة: ${data.interests?.received?.accepted || 0}`);
      log.info(`   مرسلة - إجمالي: ${data.interests?.sent?.total || 0}`);
      log.info(`   مرسلة - معلقة: ${data.interests?.sent?.pending || 0}`);
      log.info(`   مرسلة - مقبولة: ${data.interests?.sent?.accepted || 0}`);
      
      // إحصائيات المحادثات
      log.info(`\n💬 المحادثات:`);
      log.info(`   نشطة: ${data.conversations?.totalActive || 0}`);
      log.info(`   رسائل غير مقروءة: ${data.conversations?.unreadMessages || 0}`);
      log.info(`   إجمالي الرسائل: ${data.conversations?.totalMessages || 0}`);
      
      // إحصائيات الإشعارات
      log.info(`\n🔔 الإشعارات:`);
      log.info(`   إجمالي: ${data.notifications?.total || 0}`);
      log.info(`   غير مقروءة: ${data.notifications?.unread || 0}`);
      
      // التقييمات
      log.info(`\n⭐ التقييمات:`);
      log.info(`   متوسط التقييم: ${data.reviews?.averageRating || 0}`);
      log.info(`   تقييمات مستلمة: ${data.reviews?.received || 0}`);
      log.info(`   تقييمات معطاة: ${data.reviews?.given || 0}`);
      
      // التحقق من وجود بيانات أساسية
      assert(data.user !== undefined, '3.2 بيانات المستخدم موجودة', 'exists', data.user ? 'exists' : 'missing');
      assert(data.properties !== undefined, '3.3 بيانات العقارات موجودة', 'exists', data.properties ? 'exists' : 'missing');
    }
  } catch (error) {
    assert(false, 'جلب إحصائيات المستخدم', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 4. اختبار إحصائيات المستخدم كمشتري ====================

async function testGetUserDashboardStatsAsBuyer() {
  log.subDivider();
  log.test('4. اختبار إحصائيات المستخدم كمشتري');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/stats`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '4.1 جلب إحصائيات المشتري', 'success: true', res.data.success);
    
    if (res.data.success) {
      const data = res.data.data;
      log.info(`\n👤 معلومات المشتري: ${data.user?.name}`);
      log.info(`   طلبات اهتمام مرسلة: ${data.interests?.sent?.total || 0}`);
      log.info(`   المفضلة: ${data.user?.favoritesCount || 0}`);
    }
  } catch (error) {
    assert(false, 'جلب إحصائيات المشتري', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 5. اختبار آخر النشاطات ====================

async function testGetRecentActivities() {
  log.divider();
  log.test('5. اختبار آخر النشاطات (GET /dashboard/activities)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/activities?limit=10`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '5.1 جلب آخر النشاطات', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '5.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد الأنشطة: ${res.data.data.length}`);
    
    if (res.data.data.length > 0) {
      const first = res.data.data[0];
      log.info(`   📝 أول نشاط: ${first.type} - ${first.title?.substring(0, 50)}`);
      
      // عرض توزيع الأنشطة
      const types = {};
      res.data.data.forEach(a => { types[a.type] = (types[a.type] || 0) + 1; });
      log.info(`   📊 توزيع الأنشطة: ${JSON.stringify(types)}`);
    }
  } catch (error) {
    assert(false, 'جلب آخر النشاطات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. اختبار تحليلات المالك ====================

async function testGetOwnerAnalytics() {
  log.divider();
  log.test('6. اختبار تحليلات المالك (GET /dashboard/owner/analytics)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/owner/analytics`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '6.1 جلب تحليلات المالك', 'success: true', res.data.success);
    
    if (res.data.success) {
      const data = res.data.data;
      log.info(`\n📈 === تحليلات المالك ===`);
      log.info(`   إجمالي العقارات: ${data.summary?.totalProperties || 0}`);
      log.info(`   إجمالي المشاهدات: ${data.summary?.totalViews || 0}`);
      log.info(`   إجمالي الاستفسارات: ${data.summary?.totalInquiries || 0}`);
      log.info(`   نسبة التحويل: ${data.summary?.conversionRate || 0}%`);
      log.info(`   متوسط وقت الاستجابة: ${data.summary?.avgResponseTime || 0} ساعة`);
      log.info(`   أفضل العقارات: ${data.topProperties?.length || 0}`);
      
      if (data.topProperties && data.topProperties.length > 0) {
        log.info(`\n🏆 أفضل عقار: ${data.topProperties[0].title} - ${data.topProperties[0].views} مشاهدة`);
      }
    }
  } catch (error) {
    if (error.response?.status === 403) {
      log.warning('⚠️ لا توجد صلاحية (يجب أن تكون مالكاً)');
      assert(error.response?.status === 403, '6.1 رفض الوصول لغير المالك', '403', error.response?.status);
    } else {
      assert(false, 'جلب تحليلات المالك', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 7. اختبار تحليلات المالك كمشتري (يفشل) ====================

async function testGetOwnerAnalyticsAsBuyer() {
  log.subDivider();
  log.test('7. اختبار تحليلات المالك كمشتري (يفشل)');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/dashboard/owner/analytics`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    assert(false, 'منع الوصول لغير المالك', '403 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 403, 'منع الوصول لغير المالك', '403', error.response?.status);
  }
}

// ==================== 8. اختبار أداء عقار محدد ====================

async function testGetPropertyPerformance() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.divider();
  log.test('8. اختبار أداء عقار محدد (GET /dashboard/property/:id/performance)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/property/${testPropertyId}/performance`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '8.1 جلب أداء العقار', 'success: true', res.data.success);
    
    if (res.data.success) {
      const data = res.data.data;
      log.info(`\n🏠 === أداء العقار ===`);
      log.info(`   العنوان: ${data.property?.title}`);
      log.info(`   السعر: ${data.property?.price?.toLocaleString()} $`);
      log.info(`   الحالة: ${data.property?.status}`);
      log.info(`   المشاهدات: ${data.property?.views || 0}`);
      log.info(`   الاستفسارات: ${data.property?.totalInquiries || 0}`);
      log.info(`   طلبات الاهتمام: ${data.interests?.total || 0}`);
      log.info(`   المحادثات: ${data.conversations?.total || 0}`);
      log.info(`   متوسط السعر في المدينة: ${data.benchmarks?.avgPriceInCity?.toLocaleString() || 0} $`);
    }
  } catch (error) {
    assert(false, 'جلب أداء العقار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 9. اختبار أداء عقار غير موجود ====================

async function testGetPropertyPerformanceNotFound() {
  log.subDivider();
  log.test('9. اختبار أداء عقار غير موجود');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.get(`${BASE_URL}/dashboard/property/${fakeId}/performance`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert(false, 'رفض عقار غير موجود', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض عقار غير موجود', '404', error.response?.status);
  }
}

// ==================== 10. اختبار الوصول بدون توكن ====================

async function testGetDashboardWithoutToken() {
  log.subDivider();
  log.test('10. اختبار الوصول إلى لوحة التحكم بدون توكن (يفشل)');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/dashboard/stats`);
    assert(false, 'رفض الوصول بدون توكن', '401 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 401, 'رفض الوصول بدون توكن', '401', error.response?.status);
  }
}

// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار لوحة تحكم المستخدم (User Dashboard Controller)');
  log.divider();
  console.log();

  // Check if server is running
  try {
    await axios.get('http://localhost:5000/health');
    log.success('✅ الخادم يعمل بشكل صحيح');
  } catch (error) {
    log.error('❌ الخادم لا يعمل. يرجى تشغيل: npm run dev');
    process.exit(1);
  }

  // Login users
  const loggedIn = await loginUsers();
  if (!loggedIn) {
    log.error('❌ لا يمكن متابعة الاختبارات بدون تسجيل دخول');
    process.exit(1);
  }

  console.log();

  // Get test property
  await getTestProperty();

  console.log();

  // Run tests
  await testGetUserDashboardStats();
  await testGetUserDashboardStatsAsBuyer();
  await testGetRecentActivities();
  await testGetOwnerAnalytics();
  await testGetOwnerAnalyticsAsBuyer();
  
  if (testPropertyId) {
    await testGetPropertyPerformance();
  }
  await testGetPropertyPerformanceNotFound();
  await testGetDashboardWithoutToken();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات لوحة تحكم المستخدم');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات لوحة تحكم المستخدم اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});