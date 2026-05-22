// test-favorites.js - اختبار شامل لجميع دوال المفضلة (Favorite Controller)
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let userToken = null;
let testPropertyId = null;
let testPropertyId2 = null;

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

// ==================== 1. تسجيل الدخول كمستخدم ====================

async function loginAsUser() {
  log.divider();
  log.test('🔐 1. تسجيل الدخول كمستخدم');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'buyer@example.com',
      password: 'Password123!',
    });
    
    if (res.data.success) {
      userToken = res.data.token;
      log.success(`✅ تم تسجيل الدخول كمستخدم: ${res.data.user.name}`);
      log.info(`   Email: buyer@example.com`);
      log.info(`   User ID: ${res.data.user.id}`);
      return true;
    }
  } catch (error) {
    log.error(`❌ فشل تسجيل الدخول: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// ==================== 2. الحصول على عقارات للاختبار ====================

async function getTestProperties() {
  log.subDivider();
  log.test('2. الحصول على عقارات للاختبار');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/properties`);
    
    if (res.data.data && res.data.data.length >= 2) {
      testPropertyId = res.data.data[0].id;
      testPropertyId2 = res.data.data[1].id;
      log.info(`   ✅ تم العثور على العقار الأول: ${testPropertyId}`);
      log.info(`   ✅ تم العثور على العقار الثاني: ${testPropertyId2}`);
      return true;
    } else if (res.data.data && res.data.data.length === 1) {
      testPropertyId = res.data.data[0].id;
      log.info(`   ✅ تم العثور على عقار واحد: ${testPropertyId}`);
      log.warning('⚠️ يوجد عقار واحد فقط للاختبار');
      return true;
    } else {
      log.warning('⚠️ لا يوجد عقارات، يرجى تشغيل seed أولاً');
      return false;
    }
  } catch (error) {
    log.error(`❌ فشل جلب العقارات: ${error.message}`);
    return false;
  }
}

// ==================== 3. إضافة عقار إلى المفضلة ====================

async function testAddToFavorites() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.divider();
  log.test('3. اختبار إضافة عقار إلى المفضلة (POST /favorites/:propertyId)');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/favorites/${testPropertyId}`,
      {},
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    
    assert(res.data.success === true, '3.1 إضافة إلى المفضلة', 'success: true', res.data.success);
    log.info(`   ✅ تم إضافة العقار ${testPropertyId} إلى المفضلة`);
  } catch (error) {
    if (error.response?.data?.message === 'Property already in favorites') {
      log.warning('⚠️ العقار موجود بالفعل في المفضلة');
      assert(true, 'إضافة إلى المفضلة', 'already exists', 'skipped');
    } else {
      assert(false, 'إضافة إلى المفضلة', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 4. إضافة عقار آخر إلى المفضلة ====================

async function testAddSecondToFavorites() {
  if (!testPropertyId2) {
    log.warning('⚠️ لا يوجد عقار ثاني للاختبار');
    return;
  }

  log.subDivider();
  log.test('4. اختبار إضافة عقار ثاني إلى المفضلة');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/favorites/${testPropertyId2}`,
      {},
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    
    assert(res.data.success === true, '4.1 إضافة عقار ثاني', 'success: true', res.data.success);
    log.info(`   ✅ تم إضافة العقار ${testPropertyId2} إلى المفضلة`);
  } catch (error) {
    if (error.response?.data?.message === 'Property already in favorites') {
      log.warning('⚠️ العقار موجود بالفعل في المفضلة');
      assert(true, 'إضافة عقار ثاني', 'already exists', 'skipped');
    } else {
      assert(false, 'إضافة عقار ثاني', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 5. إضافة عقار غير موجود (يفشل) ====================

async function testAddNonExistentToFavorites() {
  log.subDivider();
  log.test('5. اختبار إضافة عقار غير موجود إلى المفضلة (يفشل)');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.post(`${BASE_URL}/favorites/${fakeId}`,
      {},
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    assert(false, 'رفض عقار غير موجود', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض عقار غير موجود', '404', error.response?.status);
  }
}

// ==================== 6. جلب جميع المفضلة ====================

async function testGetFavorites() {
  log.divider();
  log.test('6. اختبار جلب جميع المفضلة (GET /favorites)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/favorites`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    
    assert(res.data.success === true, '6.1 جلب المفضلة', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '6.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد العقارات في المفضلة: ${res.data.count || res.data.data.length}`);
    
    if (res.data.data.length > 0) {
      const first = res.data.data[0];
      log.info(`   📝 أول عقار: ${first.title} - ${first.price} $`);
    }
  } catch (error) {
    assert(false, 'جلب المفضلة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. التحقق من وجود عقار في المفضلة ====================

async function testCheckFavorite() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('7. اختبار التحقق من وجود عقار في المفضلة (GET /favorites/check/:propertyId)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/favorites/check/${testPropertyId}`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    
    assert(res.data.success === true, '7.1 التحقق من المفضلة', 'success: true', res.data.success);
    assert(res.data.data.isFavorite === true, '7.2 العقار في المفضلة', 'true', res.data.data.isFavorite);
    
    log.info(`   ✅ العقار ${testPropertyId} موجود في المفضلة: ${res.data.data.isFavorite}`);
  } catch (error) {
    assert(false, 'التحقق من المفضلة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. التحقق من عقار غير موجود في المفضلة ====================

async function testCheckNonFavorite() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('8. اختبار التحقق من عقار غير موجود في المفضلة');
  log.subDivider();

  try {
    // إنشاء مستخدم جديد لتجربة مفضلة فارغة
    const tempEmail = `temp${Date.now()}@example.com`;
    const tempRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Temp User',
      email: tempEmail,
      password: 'Password123!',
      phone: '0999111111',
      role: 'user',
    });
    const tempToken = tempRes.data.token;
    
    const res = await axios.get(`${BASE_URL}/favorites/check/${testPropertyId}`, {
      headers: { Authorization: `Bearer ${tempToken}` },
    });
    
    assert(res.data.success === true, '8.1 التحقق من المفضلة', 'success: true', res.data.success);
    assert(res.data.data.isFavorite === false, '8.2 العقار ليس في المفضلة', 'false', res.data.data.isFavorite);
    
    log.info(`   ✅ العقار ${testPropertyId} ليس في المفضلة: ${res.data.data.isFavorite}`);
  } catch (error) {
    assert(false, 'التحقق من عقار غير مفضل', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 9. جلب معرفات المفضلة فقط ====================

async function testGetFavoriteIds() {
  log.subDivider();
  log.test('9. اختبار جلب معرفات المفضلة فقط (GET /favorites/ids)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/favorites/ids`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    
    assert(res.data.success === true, '9.1 جلب معرفات المفضلة', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '9.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد المعرفات: ${res.data.count || res.data.data.length}`);
    
    if (res.data.data.length > 0) {
      log.info(`   🆔 أول معرف: ${res.data.data[0]}`);
    }
  } catch (error) {
    assert(false, 'جلب معرفات المفضلة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 10. إزالة عقار من المفضلة ====================

async function testRemoveFromFavorites() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('10. اختبار إزالة عقار من المفضلة (DELETE /favorites/:propertyId)');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/favorites/${testPropertyId}`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    
    assert(res.data.success === true, '10.1 إزالة من المفضلة', 'success: true', res.data.success);
    log.info(`   ✅ تم إزالة العقار ${testPropertyId} من المفضلة`);
  } catch (error) {
    assert(false, 'إزالة من المفضلة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 11. إزالة عقار غير موجود في المفضلة ====================

async function testRemoveNonExistentFromFavorites() {
  if (!testPropertyId2) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('11. اختبار إزالة عقار غير موجود في المفضلة');
  log.subDivider();

  try {
    await axios.delete(`${BASE_URL}/favorites/${testPropertyId2}`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(false, 'رفض إزالة عقار غير مفضل', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'رفض إزالة عقار غير مفضل', '400', error.response?.status);
  }
}

// ==================== 12. إضافة عقار مملوك لنفس المستخدم (يفشل) ====================

async function testAddOwnPropertyToFavorites() {
  log.subDivider();
  log.test('12. اختبار إضافة عقار مملوك لنفس المستخدم (يفشل)');
  log.subDivider();

  // تسجيل دخول كمالك
  const ownerRes = await axios.post(`${BASE_URL}/auth/login`, {
    email: 'owner@example.com',
    password: 'Password123!',
  });
  const ownerToken = ownerRes.data.token;
  
  // جلب عقار مملوك للمالك
  const propsRes = await axios.get(`${BASE_URL}/properties`, {
    headers: { Authorization: `Bearer ${ownerToken}` },
  });
  
  const ownPropertyId = propsRes.data.data.find(p => p.owner?.id === ownerRes.data.user.id)?.id;
  
  if (!ownPropertyId) {
    log.warning('⚠️ لا يوجد عقار مملوك للمستخدم');
    return;
  }

  try {
    await axios.post(`${BASE_URL}/favorites/${ownPropertyId}`,
      {},
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    assert(false, 'منع إضافة عقار مملوك لنفس المستخدم', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'منع إضافة عقار مملوك لنفس المستخدم', '400', error.response?.status);
  }
}

// ==================== 13. مسح جميع المفضلة ====================

async function testClearAllFavorites() {
  log.divider();
  log.test('13. اختبار مسح جميع المفضلة (DELETE /favorites/clear-all)');
  log.divider();

  // أولاً نضيف بعض العقارات للمفضلة
  if (testPropertyId) {
    try {
      await axios.post(`${BASE_URL}/favorites/${testPropertyId}`,
        {},
        { headers: { Authorization: `Bearer ${userToken}` } }
      );
    } catch (e) {}
  }
  if (testPropertyId2) {
    try {
      await axios.post(`${BASE_URL}/favorites/${testPropertyId2}`,
        {},
        { headers: { Authorization: `Bearer ${userToken}` } }
      );
    } catch (e) {}
  }

  try {
    const res = await axios.delete(`${BASE_URL}/favorites/clear-all`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    
    assert(res.data.success === true, '13.1 مسح جميع المفضلة', 'success: true', res.data.success);
    log.info(`   ✅ تم مسح جميع المفضلة`);
    
    // التحقق من أن المفضلة أصبحت فارغة
    const favRes = await axios.get(`${BASE_URL}/favorites`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(favRes.data.data.length === 0, '13.2 المفضلة فارغة', '0', favRes.data.data.length);
  } catch (error) {
    assert(false, 'مسح جميع المفضلة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 14. الوصول إلى المفضلة بدون توكن (يفشل) ====================

async function testGetFavoritesWithoutToken() {
  log.subDivider();
  log.test('14. اختبار الوصول إلى المفضلة بدون توكن (يفشل)');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/favorites`);
    assert(false, 'رفض الوصول بدون توكن', '401 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 401, 'رفض الوصول بدون توكن', '401', error.response?.status);
  }
}

// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال المفضلة (Favorite Controller)');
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

  // Login as user
  const userLoggedIn = await loginAsUser();
  if (!userLoggedIn) {
    log.error('❌ لا يمكن متابعة الاختبارات بدون حساب مستخدم');
    process.exit(1);
  }

  console.log();

  // Get test properties
  const hasProperties = await getTestProperties();

  // Run tests
  if (hasProperties) {
    await testAddToFavorites();
    await testAddSecondToFavorites();
    await testAddNonExistentToFavorites();
    await testGetFavorites();
    await testCheckFavorite();
    await testCheckNonFavorite();
    await testGetFavoriteIds();
    await testRemoveFromFavorites();
    await testRemoveNonExistentFromFavorites();
    await testAddOwnPropertyToFavorites();
    await testClearAllFavorites();
  }
  
  await testGetFavoritesWithoutToken();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات المفضلة');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات المفضلة اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});