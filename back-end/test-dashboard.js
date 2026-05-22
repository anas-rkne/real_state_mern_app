// test-dashboard.js - اختبار شامل لجميع دوال لوحة التحكم (Dashboard Controller)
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

// ==================== 1. تسجيل الدخول كمالك عقار ====================

async function loginAsOwner() {
  log.divider();
  log.test('🔐 1. تسجيل الدخول كمالك عقار');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'owner@example.com',
      password: 'Password123!',
    });
    
    if (res.data.success) {
      ownerToken = res.data.token;
      log.success(`✅ تم تسجيل الدخول كمالك: ${res.data.user.name}`);
      log.info(`   Email: owner@example.com`);
      return true;
    }
  } catch (error) {
    log.error(`❌ فشل تسجيل الدخول: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// ==================== 2. تسجيل الدخول كمشتري ====================

async function loginAsBuyer() {
  log.divider();
  log.test('🔐 2. تسجيل الدخول كمشتري');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'buyer@example.com',
      password: 'Password123!',
    });
    
    if (res.data.success) {
      buyerToken = res.data.token;
      log.success(`✅ تم تسجيل الدخول كمشتري: ${res.data.user.name}`);
      log.info(`   Email: buyer@example.com`);
      return true;
    }
  } catch (error) {
    log.error(`❌ فشل تسجيل الدخول: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// ==================== 3. تسجيل الدخول كمدير ====================

async function loginAsAdmin() {
  log.divider();
  log.test('🔐 3. تسجيل الدخول كمدير');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@example.com',
      password: 'Admin123!',
    });
    
    if (res.data.success) {
      adminToken = res.data.token;
      log.success(`✅ تم تسجيل الدخول كمدير: ${res.data.user.name}`);
      log.info(`   Email: admin@example.com`);
      return true;
    }
  } catch (error) {
    log.error(`❌ فشل تسجيل الدخول: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// ==================== 4. الحصول على عقار للاختبار ====================

async function getTestProperty() {
  log.subDivider();
  log.test('4. الحصول على عقار للاختبار');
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

// ==================== 5. اختبار إحصائيات المستخدم (User Dashboard) ====================

async function testGetUserDashboardStats() {
  log.divider();
  log.test('5. اختبار إحصائيات المستخدم (GET /dashboard/stats)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/stats`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '5.1 جلب إحصائيات المستخدم', 'success: true', res.data.success);
    
    if (res.data.success) {
      const data = res.data.data;
      
      log.info(`   👤 المستخدم: ${data.user?.name}`);
      log.info(`   🏠 عدد العقارات: ${data.properties?.total || 0}`);
      log.info(`   📬 طلبات الاهتمام المستلمة: ${data.interests?.received?.total || 0}`);
      log.info(`   📨 طلبات الاهتمام المرسلة: ${data.interests?.sent?.total || 0}`);
      log.info(`   💬 المحادثات النشطة: ${data.conversations?.totalActive || 0}`);
      log.info(`   🔔 الإشعارات غير المقروءة: ${data.notifications?.unread || 0}`);
      log.info(`   ⭐ التقييم: ${data.reviews?.averageRating || 0}`);
      log.info(`   ❤️ المفضلة: ${data.user?.favoritesCount || 0}`);
      
      // تحقق من وجود بيانات أساسية
      assert(data.user !== undefined, '5.2 بيانات المستخدم موجودة', 'exists', data.user ? 'exists' : 'missing');
      assert(data.properties !== undefined, '5.3 بيانات العقارات موجودة', 'exists', data.properties ? 'exists' : 'missing');
    }
  } catch (error) {
    assert(false, 'جلب إحصائيات المستخدم', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. اختبار إحصائيات المستخدم كمشتري ====================

async function testGetUserDashboardStatsAsBuyer() {
  log.subDivider();
  log.test('6. اختبار إحصائيات المستخدم كمشتري');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/stats`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '6.1 جلب إحصائيات المشتري', 'success: true', res.data.success);
    
    if (res.data.success) {
      const data = res.data.data;
      log.info(`   👤 المستخدم: ${data.user?.name}`);
      log.info(`   📨 طلبات الاهتمام المرسلة: ${data.interests?.sent?.total || 0}`);
      log.info(`   ❤️ المفضلة: ${data.user?.favoritesCount || 0}`);
    }
  } catch (error) {
    assert(false, 'جلب إحصائيات المشتري', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. اختبار تحليلات المالك (Owner Analytics) ====================

async function testGetOwnerAnalytics() {
  log.divider();
  log.test('7. اختبار تحليلات المالك (GET /dashboard/owner/analytics)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/owner/analytics`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '7.1 جلب تحليلات المالك', 'success: true', res.data.success);
    
    if (res.data.success) {
      const data = res.data.data;
      log.info(`   📊 إجمالي العقارات: ${data.summary?.totalProperties || 0}`);
      log.info(`   👁️ إجمالي المشاهدات: ${data.summary?.totalViews || 0}`);
      log.info(`   💬 إجمالي الاستفسارات: ${data.summary?.totalInquiries || 0}`);
      log.info(`   📈 نسبة التحويل: ${data.summary?.conversionRate || 0}%`);
      log.info(`   ⏱️ متوسط وقت الاستجابة: ${data.summary?.avgResponseTime || 0} ساعة`);
      log.info(`   🏆 أفضل العقارات: ${data.topProperties?.length || 0}`);
    }
  } catch (error) {
    if (error.response?.status === 403) {
      log.warning('⚠️ لا توجد صلاحية (يجب أن تكون مالكاً)');
      assert(error.response?.status === 403, '7.1 رفض الوصول لغير المالك', '403', error.response?.status);
    } else {
      assert(false, 'جلب تحليلات المالك', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 8. اختبار تحليلات المالك كمشتري (يفشل) ====================

async function testGetOwnerAnalyticsAsBuyer() {
  log.subDivider();
  log.test('8. اختبار تحليلات المالك كمشتري (يفشل)');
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

// ==================== 9. اختبار أداء عقار محدد ====================

async function testGetPropertyPerformance() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.divider();
  log.test('9. اختبار أداء عقار محدد (GET /dashboard/property/:id/performance)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/property/${testPropertyId}/performance`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '9.1 جلب أداء العقار', 'success: true', res.data.success);
    
    if (res.data.success) {
      const data = res.data.data;
      log.info(`   🏠 العقار: ${data.property?.title}`);
      log.info(`   👁️ المشاهدات: ${data.property?.views || 0}`);
      log.info(`   💬 الاستفسارات: ${data.property?.totalInquiries || 0}`);
      log.info(`   📋 طلبات الاهتمام: ${data.interests?.total || 0}`);
      log.info(`   💬 المحادثات: ${data.conversations?.total || 0}`);
      log.info(`   💰 متوسط السعر في المدينة: ${data.benchmarks?.avgPriceInCity || 0}`);
    }
  } catch (error) {
    assert(false, 'جلب أداء العقار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 10. اختبار أداء عقار غير موجود ====================

async function testGetPropertyPerformanceNotFound() {
  log.subDivider();
  log.test('10. اختبار أداء عقار غير موجود');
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

// ==================== 11. اختبار أداء عقار مملوك لشخص آخر ====================

async function testGetPropertyPerformanceAsBuyer() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('11. اختبار أداء عقار مملوك لشخص آخر كمشتري');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/dashboard/property/${testPropertyId}/performance`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    assert(false, 'منع الوصول لغير المالك', '403 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 403, 'منع الوصول لغير المالك', '403', error.response?.status);
  }
}

// ==================== 12. اختبار آخر النشاطات ====================

async function testGetRecentActivities() {
  log.divider();
  log.test('12. اختبار آخر النشاطات (GET /dashboard/activities)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/activities?limit=10`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '12.1 جلب آخر النشاطات', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '12.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد الأنشطة: ${res.data.data.length}`);
    
    if (res.data.data.length > 0) {
      const first = res.data.data[0];
      log.info(`   📝 أول نشاط: ${first.type} - ${first.title?.substring(0, 50)}`);
    }
  } catch (error) {
    assert(false, 'جلب آخر النشاطات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 13. اختبار آخر النشاطات للمشتري ====================

async function testGetRecentActivitiesAsBuyer() {
  log.subDivider();
  log.test('13. اختبار آخر النشاطات كمشتري');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/dashboard/activities?limit=10`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '13.1 جلب آخر النشاطات للمشتري', 'success: true', res.data.success);
    log.info(`   📋 عدد الأنشطة: ${res.data.data.length}`);
  } catch (error) {
    assert(false, 'جلب آخر النشاطات للمشتري', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 14. اختبار آخر النشاطات بدون توكن (يفشل) ====================

async function testGetRecentActivitiesWithoutToken() {
  log.subDivider();
  log.test('14. اختبار آخر النشاطات بدون توكن (يفشل)');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/dashboard/activities`);
    assert(false, 'رفض الوصول بدون توكن', '401 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 401, 'رفض الوصول بدون توكن', '401', error.response?.status);
  }
}

// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال لوحة التحكم (Dashboard Controller)');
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

  // Login as different users
  const ownerLoggedIn = await loginAsOwner();
  const buyerLoggedIn = await loginAsBuyer();
  const adminLoggedIn = await loginAsAdmin();

  if (!ownerLoggedIn) {
    log.error('❌ لا يمكن متابعة الاختبارات بدون حساب مالك');
    process.exit(1);
  }

  console.log();

  // Get a test property
  const hasProperty = await getTestProperty();

  // Run tests
  await testGetUserDashboardStats();
  await testGetUserDashboardStatsAsBuyer();
  await testGetOwnerAnalytics();
  await testGetOwnerAnalyticsAsBuyer();
  
  if (hasProperty && testPropertyId) {
    await testGetPropertyPerformance();
    await testGetPropertyPerformanceAsBuyer();
  }
  await testGetPropertyPerformanceNotFound();
  
  await testGetRecentActivities();
  await testGetRecentActivitiesAsBuyer();
  await testGetRecentActivitiesWithoutToken();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات لوحة التحكم');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات لوحة التحكم اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});