// test-interests.js - اختبار شامل لجميع دوال طلبات الاهتمام (Interest Controller)
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let ownerToken = null;
let buyerToken = null;
let testPropertyId = null;
let testInterestId = null;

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

// ==================== 3. الحصول على عقار منشور ====================

async function getPublishedProperty() {
  log.subDivider();
  log.test('3. الحصول على عقار منشور للاختبار');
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

// ==================== 4. إنشاء طلب اهتمام ====================

async function testCreateInterest() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.divider();
  log.test('4. اختبار إنشاء طلب اهتمام (POST /interests)');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/interests`,
      {
        propertyId: testPropertyId,
        message: 'أود معاينة هذا العقار في أقرب وقت ممكن',
        proposedPrice: 230000,
        preferredVisitDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '4.1 إنشاء طلب اهتمام', 'success: true', res.data.success);
    testInterestId = res.data.data.id;
    log.info(`   ✅ تم إنشاء طلب الاهتمام بنجاح`);
    log.info(`   🆔 Interest ID: ${testInterestId}`);
    log.info(`   💬 الرسالة: ${res.data.data.message}`);
  } catch (error) {
    if (error.response?.data?.message === 'You already have a pending or accepted interest for this property') {
      log.warning('⚠️ يوجد طلب اهتمام سابق بالفعل');
      assert(true, 'إنشاء طلب اهتمام', 'already exists', 'skipped');
    } else {
      assert(false, 'إنشاء طلب اهتمام', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 5. إنشاء طلب اهتمام مكرر (يفشل) ====================

async function testCreateDuplicateInterest() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('5. اختبار إنشاء طلب اهتمام مكرر (يفشل)');
  log.subDivider();

  try {
    await axios.post(`${BASE_URL}/interests`,
      {
        propertyId: testPropertyId,
        message: 'محاولة مكررة',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    assert(false, 'منع الطلب المكرر', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'منع الطلب المكرر', '400', error.response?.status);
  }
}

// ==================== 6. جلب طلبات الاهتمام الخاصة بي ====================

async function testGetMyInterests() {
  log.divider();
  log.test('6. اختبار جلب طلبات الاهتمام الخاصة بي (GET /interests/my)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/interests/my`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '6.1 جلب طلباتي', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '6.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد طلبات الاهتمام: ${res.data.data.length}`);
    
    if (res.data.data.length > 0 && !testInterestId) {
      testInterestId = res.data.data[0].id;
    }
  } catch (error) {
    assert(false, 'جلب طلباتي', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. جلب طلبات الاهتمام لعقار (للمالك) ====================

async function testGetPropertyInterests() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('7. اختبار جلب طلبات الاهتمام لعقار (GET /interests/property/:propertyId)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/interests/property/${testPropertyId}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '7.1 جلب طلبات العقار', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '7.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد طلبات الاهتمام للعقار: ${res.data.data.length}`);
    
    if (res.data.stats) {
      log.info(`   📊 إحصائيات: معلق ${res.data.stats.pending || 0}, مقبول ${res.data.stats.accepted || 0}`);
    }
  } catch (error) {
    assert(false, 'جلب طلبات العقار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. جلب طلب اهتمام بالـ ID ====================

async function testGetInterestById() {
  if (!testInterestId) {
    log.warning('⚠️ لا يوجد طلب اهتمام للاختبار');
    return;
  }

  log.subDivider();
  log.test('8. اختبار جلب طلب اهتمام بالـ ID (GET /interests/:id)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/interests/${testInterestId}`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '8.1 جلب طلب اهتمام بالـ ID', 'success: true', res.data.success);
    assert(res.data.data.id === testInterestId, '8.2 الـ ID صحيح', testInterestId, res.data.data.id);
    
    log.info(`   📝 حالة الطلب: ${res.data.data.status}`);
    log.info(`   💬 الرسالة: ${res.data.data.message?.substring(0, 50)}`);
  } catch (error) {
    assert(false, 'جلب طلب اهتمام بالـ ID', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 9. قبول طلب اهتمام (للمالك) ====================

async function testAcceptInterest() {
  if (!testInterestId) {
    log.warning('⚠️ لا يوجد طلب اهتمام للقبول');
    return;
  }

  log.subDivider();
  log.test('9. اختبار قبول طلب اهتمام (PUT /interests/:id/status)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/interests/${testInterestId}/status`,
      {
        newStatus: 'accepted',
        responseMessage: 'مرحباً، يسعدنا مقابلتك يوم الأحد القادم',
      },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '9.1 قبول طلب الاهتمام', 'success: true', res.data.success);
    log.info(`   ✅ تم قبول طلب الاهتمام بنجاح`);
  } catch (error) {
    assert(false, 'قبول طلب الاهتمام', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 10. رفض طلب اهتمام ====================

async function testRejectInterest() {
  // إنشاء طلب اهتمام جديد للرفض
  const tempPropertyId = testPropertyId;
  if (!tempPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('10. اختبار رفض طلب اهتمام');
  log.subDivider();

  try {
    // إنشاء طلب جديد
    const createRes = await axios.post(`${BASE_URL}/interests`,
      {
        propertyId: tempPropertyId,
        message: 'طلب للاختبار - سيتم رفضه',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    const tempInterestId = createRes.data.data.id;
    
    const res = await axios.put(`${BASE_URL}/interests/${tempInterestId}/status`,
      {
        newStatus: 'rejected',
        responseMessage: 'نعتذر، العقار غير متاح حالياً',
      },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '10.1 رفض طلب الاهتمام', 'success: true', res.data.success);
    log.info(`   ✅ تم رفض طلب الاهتمام بنجاح`);
  } catch (error) {
    assert(false, 'رفض طلب الاهتمام', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 11. إلغاء طلب اهتمام (من قبل المستخدم) ====================

async function testCancelInterest() {
  // إنشاء طلب اهتمام جديد للإلغاء
  const tempPropertyId = testPropertyId;
  if (!tempPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('11. اختبار إلغاء طلب اهتمام (من قبل المستخدم)');
  log.subDivider();

  try {
    // إنشاء طلب جديد
    const createRes = await axios.post(`${BASE_URL}/interests`,
      {
        propertyId: tempPropertyId,
        message: 'طلب للاختبار - سيتم إلغاؤه',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    const tempInterestId = createRes.data.data.id;
    
    const res = await axios.put(`${BASE_URL}/interests/${tempInterestId}/status`,
      {
        newStatus: 'cancelled',
        responseMessage: 'لم أعد مهتماً',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '11.1 إلغاء طلب الاهتمام', 'success: true', res.data.success);
    log.info(`   ✅ تم إلغاء طلب الاهتمام بنجاح`);
  } catch (error) {
    assert(false, 'إلغاء طلب الاهتمام', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 12. إكمال طلب اهتمام (بعد الصفقة) ====================

async function testCompleteInterest() {
  // إنشاء طلب اهتمام جديد للإكمال
  const tempPropertyId = testPropertyId;
  if (!tempPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('12. اختبار إكمال طلب اهتمام');
  log.subDivider();

  try {
    // إنشاء طلب جديد
    const createRes = await axios.post(`${BASE_URL}/interests`,
      {
        propertyId: tempPropertyId,
        message: 'طلب للاختبار - سيتم إكماله',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    const tempInterestId = createRes.data.data.id;
    
    // قبول أولاً
    await axios.put(`${BASE_URL}/interests/${tempInterestId}/status`,
      { newStatus: 'accepted' },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    // ثم إكمال
    const res = await axios.put(`${BASE_URL}/interests/${tempInterestId}/status`,
      {
        newStatus: 'completed',
        responseMessage: 'تم الاتفاق على السعر وتوقيع العقود',
      },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '12.1 إكمال طلب الاهتمام', 'success: true', res.data.success);
    log.info(`   ✅ تم إكمال طلب الاهتمام بنجاح`);
  } catch (error) {
    assert(false, 'إكمال طلب الاهتمام', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 13. إحصائيات طلبات الاهتمام للمالك ====================

async function testGetInterestStats() {
  log.subDivider();
  log.test('13. اختبار إحصائيات طلبات الاهتمام (GET /interests/stats/owner)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/interests/stats/owner`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '13.1 جلب إحصائيات طلبات الاهتمام', 'success: true', res.data.success);
    
    if (res.data.data) {
      log.info(`   📊 إجمالي الطلبات: ${res.data.data.total || 0}`);
      log.info(`   ⏳ قيد الانتظار: ${res.data.data.pending || 0}`);
      log.info(`   ✅ مقبول: ${res.data.data.accepted || 0}`);
      log.info(`   ❌ مرفوض: ${res.data.data.rejected || 0}`);
      log.info(`   🎉 مكتمل: ${res.data.data.completed || 0}`);
    }
  } catch (error) {
    assert(false, 'جلب إحصائيات طلبات الاهتمام', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 14. جلب طلب اهتمام غير موجود ====================

async function testGetNonExistentInterest() {
  log.subDivider();
  log.test('14. اختبار جلب طلب اهتمام غير موجود');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.get(`${BASE_URL}/interests/${fakeId}`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    assert(false, 'رفض طلب غير موجود', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض طلب غير موجود', '404', error.response?.status);
  }
}

// ==================== 15. الوصول إلى طلبات عقار بدون صلاحية ====================

async function testGetPropertyInterestsUnauthorized() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('15. اختبار الوصول إلى طلبات عقار بدون صلاحية (يفشل)');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/interests/property/${testPropertyId}`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    assert(false, 'رفض الوصول لغير المالك', '403 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 403, 'رفض الوصول لغير المالك', '403', error.response?.status);
  }
}

// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال طلبات الاهتمام (Interest Controller)');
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

  // Login as owner and buyer
  const ownerLoggedIn = await loginAsOwner();
  const buyerLoggedIn = await loginAsBuyer();

  if (!ownerLoggedIn || !buyerLoggedIn) {
    log.error('❌ لا يمكن متابعة الاختبارات بدون مستخدمين');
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
  await testCreateInterest();
  await testCreateDuplicateInterest();
  await testGetMyInterests();
  await testGetPropertyInterests();
  await testGetInterestById();
  await testAcceptInterest();
  await testRejectInterest();
  await testCancelInterest();
  await testCompleteInterest();
  await testGetInterestStats();
  await testGetNonExistentInterest();
  await testGetPropertyInterestsUnauthorized();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات طلبات الاهتمام');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات طلبات الاهتمام اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});