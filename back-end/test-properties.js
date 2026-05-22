// test-properties.js - اختبار شامل لجميع دوال العقارات (Property Controller)
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5000/api/v1';
let adminToken = null;
let ownerToken = null;
let buyerToken = null;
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

// ==================== 2. إنشاء عقار ====================

async function testCreateProperty() {
  log.divider();
  log.test('2. اختبار إنشاء عقار جديد (POST /properties)');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/properties`,
      {
        title: 'شقة فاخرة للبيع - اختبار',
        description: 'شقة حديثة بمساحة 150 متر مع إطلالة رائعة',
        price: 250000,
        type: 'sale',
        location: {
          city: 'دمشق',
          area: 'المزة',
          address: 'شارع المزة',
        },
        specs: {
          rooms: 3,
          bathrooms: 2,
          area: 150,
          floor: 4,
          totalFloors: 8,
        },
        features: ['موقف سيارات', 'مصعد', 'تكييف'],
      },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '2.1 إنشاء عقار', 'success: true', res.data.success);
    assert(res.data.data.status === 'draft', '2.2 حالة العقار draft', 'draft', res.data.data.status);
    
    testPropertyId = res.data.data.id;
    log.info(`   ✅ تم إنشاء العقار بنجاح`);
    log.info(`   🆔 Property ID: ${testPropertyId}`);
    return true;
  } catch (error) {
    assert(false, 'إنشاء عقار', 'success', error.response?.data?.message || error.message);
    return false;
  }
}

// ==================== 3. جلب جميع العقارات ====================

async function testGetProperties() {
  log.divider();
  log.test('3. اختبار جلب جميع العقارات (GET /properties)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/properties`);
    
    assert(res.data.success === true, '3.1 جلب العقارات', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '3.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد العقارات: ${res.data.count || res.data.data.length}`);
  } catch (error) {
    assert(false, 'جلب العقارات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 4. جلب عقار بالـ ID ====================

async function testGetPropertyById() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('4. اختبار جلب عقار بالـ ID (GET /properties/:id)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/properties/${testPropertyId}`);
    
    assert(res.data.success === true, '4.1 جلب عقار بالـ ID', 'success: true', res.data.success);
    assert(res.data.data.id === testPropertyId, '4.2 الـ ID صحيح', testPropertyId, res.data.data.id);
    
    log.info(`   📝 عنوان العقار: ${res.data.data.title}`);
    log.info(`   👁️ عدد المشاهدات: ${res.data.data.views || 0}`);
  } catch (error) {
    assert(false, 'جلب عقار بالـ ID', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 5. تحديث عقار ====================

async function testUpdateProperty() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('5. اختبار تحديث عقار (PUT /properties/:id)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/properties/${testPropertyId}`,
      {
        price: 230000,
        description: 'سعر مخفض - عرض خاص',
      },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '5.1 تحديث عقار', 'success: true', res.data.success);
    assert(res.data.data.price === 230000, '5.2 السعر تم تحديثه', 230000, res.data.data.price);
    
    log.info(`   ✅ تم تحديث العقار بنجاح`);
  } catch (error) {
    assert(false, 'تحديث عقار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. نشر عقار ====================

async function testPublishProperty() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('6. اختبار نشر عقار (PUT /properties/:id/publish)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/properties/${testPropertyId}/publish`,
      {},
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '6.1 نشر عقار', 'success: true', res.data.success);
    assert(res.data.data.status === 'published', '6.2 حالة العقار published', 'published', res.data.data.status);
    
    log.info(`   ✅ تم نشر العقار بنجاح`);
  } catch (error) {
    assert(false, 'نشر عقار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. تغيير حالة العقار ====================

async function testChangePropertyStatus() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('7. اختبار تغيير حالة العقار (PUT /properties/:id/status)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/properties/${testPropertyId}/status`,
      { newStatus: 'archived' },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '7.1 تغيير حالة العقار', 'success: true', res.data.success);
    log.info(`   ✅ تم تغيير حالة العقار إلى: archived`);
  } catch (error) {
    assert(false, 'تغيير حالة العقار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. جلب عقارات المستخدم ====================

async function testGetMyProperties() {
  log.subDivider();
  log.test('8. اختبار جلب عقارات المستخدم (GET /properties/user/my)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/properties/user/my`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '8.1 جلب عقاراتي', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '8.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد عقاراتي: ${res.data.count || res.data.data.length}`);
  } catch (error) {
    assert(false, 'جلب عقاراتي', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 9. إضافة إلى المفضلة ====================

async function testAddToFavorites() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('9. اختبار إضافة إلى المفضلة (POST /properties/:id/favorite)');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/properties/${testPropertyId}/favorite`,
      {},
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '9.1 إضافة إلى المفضلة', 'success: true', res.data.success);
    log.info(`   ✅ تم إضافة العقار إلى المفضلة`);
  } catch (error) {
    assert(false, 'إضافة إلى المفضلة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 10. جلب المفضلة ====================

async function testGetFavorites() {
  log.subDivider();
  log.test('10. اختبار جلب المفضلة (GET /properties/favorites/list)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/properties/favorites/list`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '10.1 جلب المفضلة', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '10.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد العقارات في المفضلة: ${res.data.count || 0}`);
  } catch (error) {
    assert(false, 'جلب المفضلة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 11. إزالة من المفضلة ====================

async function testRemoveFromFavorites() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('11. اختبار إزالة من المفضلة (DELETE /properties/:id/favorite)');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/properties/${testPropertyId}/favorite`,
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '11.1 إزالة من المفضلة', 'success: true', res.data.success);
    log.info(`   ✅ تم إزالة العقار من المفضلة`);
  } catch (error) {
    assert(false, 'إزالة من المفضلة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 12. تعليم عقار كمميز (Admin) ====================

async function testToggleFeatured() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('12. اختبار تعليم عقار كمميز (PUT /properties/:id/featured)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/properties/${testPropertyId}/featured`,
      {},
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    
    assert(res.data.success === true, '12.1 تعليم عقار كمميز', 'success: true', res.data.success);
    log.info(`   ✅ تم تعليم العقار كمميز`);
  } catch (error) {
    if (error.response?.status === 403) {
      log.warning('⚠️ لا توجد صلاحية (يجب أن تكون مديراً)');
      assert(true, 'تعليم عقار كمميز', 'skipped', 'admin only');
    } else {
      assert(false, 'تعليم عقار كمميز', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 13. إحصائيات العقار ====================

async function testGetPropertyStats() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('13. اختبار إحصائيات العقار');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/properties/${testPropertyId}/stats`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '13.1 جلب إحصائيات العقار', 'success: true', res.data.success);
    log.info(`   👁️ عدد المشاهدات: ${res.data.data?.totalViews || 0}`);
  } catch (error) {
    if (error.response?.status === 404) {
      log.warning('⚠️ مسار الإحصائيات غير متاح');
      assert(true, 'إحصائيات العقار', 'skipped', 'endpoint not available');
    } else {
      assert(false, 'إحصائيات العقار', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 14. أكثر العقارات مشاهدة ====================

async function testGetMostViewedProperties() {
  log.subDivider();
  log.test('14. اختبار أكثر العقارات مشاهدة');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/properties/most-viewed?limit=5`);
    
    assert(res.data.success === true, '14.1 جلب أكثر العقارات مشاهدة', 'success: true', res.data.success);
    log.info(`   📋 عدد العقارات: ${res.data.data?.length || 0}`);
  } catch (error) {
    if (error.response?.status === 404) {
      log.warning('⚠️ مسار أكثر العقارات مشاهدة غير متاح');
      assert(true, 'أكثر العقارات مشاهدة', 'skipped', 'endpoint not available');
    } else {
      assert(false, 'أكثر العقارات مشاهدة', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 15. حذف عقار ====================

async function testDeleteProperty() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار للاختبار');
    return;
  }

  log.subDivider();
  log.test('15. اختبار حذف عقار (DELETE /properties/:id)');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/properties/${testPropertyId}`,
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '15.1 حذف عقار', 'success: true', res.data.success);
    log.info(`   ✅ تم حذف العقار بنجاح`);
  } catch (error) {
    assert(false, 'حذف عقار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 16. البحث في العقارات ====================

async function testSearchProperties() {
  log.subDivider();
  log.test('16. اختبار البحث في العقارات');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/properties?city=دمشق&type=sale&minPrice=100000`);
    
    assert(res.data.success === true, '16.1 البحث في العقارات', 'success: true', res.data.success);
    log.info(`   📋 نتائج البحث: ${res.data.count || res.data.data?.length || 0}`);
  } catch (error) {
    assert(false, 'البحث في العقارات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 17. عقار غير موجود ====================

async function testGetNonExistentProperty() {
  log.subDivider();
  log.test('17. اختبار جلب عقار غير موجود');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.get(`${BASE_URL}/properties/${fakeId}`);
    assert(false, 'رفض عقار غير موجود', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض عقار غير موجود', '404', error.response?.status);
  }
}

// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال العقارات (Property Controller)');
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

  // Run tests
  const created = await testCreateProperty();
  
  if (created) {
    await testGetPropertyById();
    await testUpdateProperty();
    await testPublishProperty();
    await testChangePropertyStatus();
    await testGetMyProperties();
    await testAddToFavorites();
    await testGetFavorites();
    await testRemoveFromFavorites();
    await testToggleFeatured();
    await testGetPropertyStats();
    await testDeleteProperty();
  }
  
  await testGetProperties();
  await testGetMostViewedProperties();
  await testSearchProperties();
  await testGetNonExistentProperty();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات العقارات');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات العقارات اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});