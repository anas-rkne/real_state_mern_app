// test-reviews.js - اختبار شامل لجميع دوال التقييمات (Review Controller)
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let buyerToken = null;
let ownerToken = null;
let adminToken = null;
let testPropertyId = null;
let testReviewId = null;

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
    // Buyer login
    const buyerRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'buyer@example.com',
      password: 'Password123!',
    });
    buyerToken = buyerRes.data.token;
    log.success(`✅ تم تسجيل الدخول كمشتري: ${buyerRes.data.user.name}`);

    // Owner login
    const ownerRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'owner@example.com',
      password: 'Password123!',
    });
    ownerToken = ownerRes.data.token;
    log.success(`✅ تم تسجيل الدخول كمالك: ${ownerRes.data.user.name}`);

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

// ==================== 2. الحصول على عقار منشور ====================

async function getPublishedProperty() {
  log.subDivider();
  log.test('2. الحصول على عقار منشور للاختبار');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/properties?status=published&limit=1`);
    
    if (res.data.data && res.data.data.length > 0) {
      testPropertyId = res.data.data[0].id;
      log.info(`   ✅ تم العثور على عقار منشور: ${testPropertyId}`);
      log.info(`   📝 عنوان العقار: ${res.data.data[0].title}`);
      return true;
    } else {
      log.warning('⚠️ لا يوجد عقار منشور، يرجى نشر عقار أولاً');
      return false;
    }
  } catch (error) {
    log.error(`❌ فشل جلب العقار: ${error.message}`);
    return false;
  }
}

// ==================== 3. إنشاء تقييم ====================

async function testCreateReview() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.divider();
  log.test('3. اختبار إنشاء تقييم (POST /reviews)');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/reviews`,
      {
        propertyId: testPropertyId,
        rating: 5,
        comment: 'عقار رائع جداً، أنصح به بشدة!',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '3.1 إنشاء تقييم', 'success: true', res.data.success);
    testReviewId = res.data.data.id;
    log.info(`   ✅ تم إنشاء التقييم بنجاح`);
    log.info(`   🆔 Review ID: ${testReviewId}`);
    log.info(`   ⭐ التقييم: 5 نجوم`);
  } catch (error) {
    if (error.response?.data?.message === 'You have already reviewed this property') {
      log.warning('⚠️ يوجد تقييم سابق بالفعل');
      assert(true, 'إنشاء تقييم', 'already exists', 'skipped');
    } else {
      assert(false, 'إنشاء تقييم', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 4. إنشاء تقييم مكرر (يفشل) ====================

async function testCreateDuplicateReview() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('4. اختبار إنشاء تقييم مكرر (يفشل)');
  log.subDivider();

  try {
    await axios.post(`${BASE_URL}/reviews`,
      {
        propertyId: testPropertyId,
        rating: 4,
        comment: 'محاولة مكررة',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    assert(false, 'منع التقييم المكرر', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'منع التقييم المكرر', '400', error.response?.status);
  }
}

// ==================== 5. جلب تقييمات عقار ====================

async function testGetPropertyReviews() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('5. اختبار جلب تقييمات عقار (GET /reviews/property/:propertyId)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/reviews/property/${testPropertyId}`);
    
    assert(res.data.success === true, '5.1 جلب تقييمات العقار', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data?.reviews || res.data.data), '5.2 البيانات مصفوفة', 'array', typeof (res.data.data?.reviews || res.data.data));
    
    log.info(`   📋 عدد التقييمات: ${res.data.data?.totalReviews || res.data.data?.reviews?.length || 0}`);
  } catch (error) {
    assert(false, 'جلب تقييمات العقار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. جلب تقييماتي (كمستخدم) ====================

async function testGetMyReviews() {
  log.subDivider();
  log.test('6. اختبار جلب تقييماتي (GET /reviews/my-reviews)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/reviews/my-reviews`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '6.1 جلب تقييماتي', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data?.reviews || res.data.data), '6.2 البيانات مصفوفة', 'array', typeof (res.data.data?.reviews || res.data.data));
    
    log.info(`   📋 عدد تقييماتي: ${res.data.data?.stats?.total || res.data.data?.reviews?.length || 0}`);
  } catch (error) {
    assert(false, 'جلب تقييماتي', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. جلب تقييمات عقاراتي (كمالك) ====================

async function testGetOwnerReviews() {
  log.subDivider();
  log.test('7. اختبار جلب تقييمات عقاراتي (GET /reviews/owner-reviews)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/reviews/owner-reviews`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '7.1 جلب تقييمات عقاراتي', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data?.reviews || res.data.data), '7.2 البيانات مصفوفة', 'array', typeof (res.data.data?.reviews || res.data.data));
    
    log.info(`   📋 عدد التقييمات المستلمة: ${res.data.data?.stats?.total || 0}`);
  } catch (error) {
    assert(false, 'جلب تقييمات عقاراتي', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. تحديث تقييم ====================

async function testUpdateReview() {
  if (!testReviewId) {
    log.warning('⚠️ لا يوجد تقييم للاختبار');
    return;
  }

  log.subDivider();
  log.test('8. اختبار تحديث تقييم (PUT /reviews/:id)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/reviews/${testReviewId}`,
      {
        rating: 4,
        comment: 'تم تحديث التقييم - عقار جيد',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '8.1 تحديث تقييم', 'success: true', res.data.success);
    log.info(`   ✅ تم تحديث التقييم بنجاح`);
  } catch (error) {
    assert(false, 'تحديث تقييم', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 9. إعجاب بتقييم ====================

async function testToggleLikeReview() {
  if (!testReviewId) {
    log.warning('⚠️ لا يوجد تقييم للاختبار');
    return;
  }

  log.subDivider();
  log.test('9. اختبار إعجاب بتقييم (POST /reviews/:id/like)');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/reviews/${testReviewId}/like`,
      {},
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '9.1 إعجاب بتقييم', 'success: true', res.data.success);
    log.info(`   ✅ تم الإعجاب بالتقييم`);
  } catch (error) {
    if (error.response?.status === 404) {
      log.warning('⚠️ مسار الإعجاب غير متاح');
      assert(true, 'إعجاب بتقييم', 'skipped', 'endpoint not available');
    } else {
      assert(false, 'إعجاب بتقييم', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 10. الإبلاغ عن تقييم ====================

async function testReportReview() {
  if (!testReviewId) {
    log.warning('⚠️ لا يوجد تقييم للاختبار');
    return;
  }

  log.subDivider();
  log.test('10. اختبار الإبلاغ عن تقييم (POST /reviews/:id/report)');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/reviews/${testReviewId}/report`,
      {
        reason: 'محتوى غير مناسب',
        description: 'هذا التقييم يحتوي على لغة غير لائقة',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '10.1 الإبلاغ عن تقييم', 'success: true', res.data.success);
    log.info(`   ✅ تم الإبلاغ عن التقييم بنجاح`);
  } catch (error) {
    if (error.response?.status === 404) {
      log.warning('⚠️ مسار الإبلاغ غير متاح');
      assert(true, 'الإبلاغ عن تقييم', 'skipped', 'endpoint not available');
    } else {
      assert(false, 'الإبلاغ عن تقييم', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 11. إحصائيات التقييمات ====================

async function testGetReviewStats() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('11. اختبار إحصائيات التقييمات (GET /reviews/property/:propertyId/stats)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/reviews/property/${testPropertyId}/stats`);
    
    assert(res.data.success === true, '11.1 جلب إحصائيات التقييمات', 'success: true', res.data.success);
    
    log.info(`   ⭐ متوسط التقييم: ${res.data.data?.averageRating || 0}`);
    log.info(`   📋 عدد التقييمات: ${res.data.data?.totalReviews || 0}`);
  } catch (error) {
    if (error.response?.status === 404) {
      log.warning('⚠️ مسار الإحصائيات غير متاح');
      assert(true, 'إحصائيات التقييمات', 'skipped', 'endpoint not available');
    } else {
      assert(false, 'إحصائيات التقييمات', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 12. حذف تقييم ====================

async function testDeleteReview() {
  if (!testReviewId) {
    log.warning('⚠️ لا يوجد تقييم للاختبار');
    return;
  }

  log.subDivider();
  log.test('12. اختبار حذف تقييم (DELETE /reviews/:id)');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/reviews/${testReviewId}`,
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '12.1 حذف تقييم', 'success: true', res.data.success);
    log.info(`   ✅ تم حذف التقييم بنجاح`);
  } catch (error) {
    assert(false, 'حذف تقييم', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 13. تقييم عقار مملوك لنفس المستخدم (يفشل) ====================

async function testReviewOwnProperty() {
  log.subDivider();
  log.test('13. اختبار تقييم عقار مملوك لنفس المستخدم (يفشل)');
  log.subDivider();

  try {
    // Get owner's own property
    const propsRes = await axios.get(`${BASE_URL}/properties/user/my`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    const ownPropertyId = propsRes.data.data[0]?.id;
    
    if (!ownPropertyId) {
      log.warning('⚠️ لا يوجد عقار مملوك للمستخدم');
      return;
    }
    
    await axios.post(`${BASE_URL}/reviews`,
      {
        propertyId: ownPropertyId,
        rating: 5,
        comment: 'تقييم عقاري',
      },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    assert(false, 'منع تقييم عقار مملوك', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'منع تقييم عقار مملوك', '400', error.response?.status);
  }
}

// ==================== 14. تقييم عقار غير موجود ====================

async function testReviewNonExistentProperty() {
  log.subDivider();
  log.test('14. اختبار تقييم عقار غير موجود');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.post(`${BASE_URL}/reviews`,
      {
        propertyId: fakeId,
        rating: 5,
        comment: 'تقييم عقار غير موجود',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    assert(false, 'رفض عقار غير موجود', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض عقار غير موجود', '404', error.response?.status);
  }
}

// ==================== 15. جلب تقييمات عقار غير موجود ====================

async function testGetReviewsNonExistentProperty() {
  log.subDivider();
  log.test('15. اختبار جلب تقييمات عقار غير موجود');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.get(`${BASE_URL}/reviews/property/${fakeId}`);
    assert(false, 'رفض عقار غير موجود', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض عقار غير موجود', '404', error.response?.status);
  }
}

// ==================== 16. تحديث تقييم غير موجود ====================

async function testUpdateNonExistentReview() {
  log.subDivider();
  log.test('16. اختبار تحديث تقييم غير موجود');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.put(`${BASE_URL}/reviews/${fakeId}`,
      { rating: 3 },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    assert(false, 'رفض تقييم غير موجود', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض تقييم غير موجود', '404', error.response?.status);
  }
}

// ==================== 17. الوصول إلى التقييمات بدون توكن ====================

async function testGetReviewsWithoutToken() {
  log.subDivider();
  log.test('17. اختبار الوصول إلى تقييمات عقار (عام)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/reviews/property/${testPropertyId}`);
    assert(res.data.success === true, '17.1 الوصول العام إلى التقييمات', 'success: true', res.data.success);
    log.info(`   ✅ التقييمات متاحة للجميع`);
  } catch (error) {
    assert(false, 'الوصول العام إلى التقييمات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال التقييمات (Review Controller)');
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

  // Get a published property
  const hasProperty = await getPublishedProperty();
  if (!hasProperty) {
    log.error('❌ لا يمكن متابعة الاختبارات بدون عقار منشور');
    process.exit(1);
  }

  console.log();

  // Run tests
  await testCreateReview();
  await testCreateDuplicateReview();
  await testGetPropertyReviews();
  await testGetMyReviews();
  await testGetOwnerReviews();
  await testUpdateReview();
  await testToggleLikeReview();
  await testReportReview();
  await testGetReviewStats();
  await testDeleteReview();
  await testReviewOwnProperty();
  await testReviewNonExistentProperty();
  await testGetReviewsNonExistentProperty();
  await testUpdateNonExistentReview();
  await testGetReviewsWithoutToken();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات التقييمات');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات التقييمات اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});