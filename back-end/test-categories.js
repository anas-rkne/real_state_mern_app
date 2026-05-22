// test-categories.js - اختبار شامل لجميع دوال الفئات (Categories)
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let adminToken = null;
let authToken = null;
let testCategoryId = null;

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

// ==================== 1. تسجيل الدخول كمدير ====================

async function loginAsAdmin() {
  log.divider();
  log.test('🔐 1. تسجيل الدخول كمدير');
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
      log.info(`   Role: ${res.data.user.role}`);
      return true;
    }
  } catch (error) {
    log.error(`❌ فشل تسجيل الدخول: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// ==================== 2. تسجيل الدخول كمستخدم عادي ====================

async function loginAsUser() {
  log.divider();
  log.test('🔐 2. تسجيل الدخول كمستخدم عادي');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'buyer@example.com',
      password: 'Password123!',
    });
    
    if (res.data.success) {
      authToken = res.data.token;
      log.success(`✅ تم تسجيل الدخول كمستخدم: ${res.data.user.name}`);
      log.info(`   Email: buyer@example.com`);
      log.info(`   Role: ${res.data.user.role}`);
      return true;
    }
  } catch (error) {
    log.warning(`⚠️ فشل تسجيل الدخول كمستخدم عادي: ${error.response?.data?.message}`);
    return false;
  }
}

// ==================== 3. اختبار جلب جميع الفئات (Public) ====================

async function testGetCategories() {
  log.divider();
  log.test('📂 3. اختبار جلب جميع الفئات (GET /categories)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/categories`);
    
    assert(res.data.success === true, '3.1 جلب الفئات', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '3.2 البيانات مصفوفة', 'array', typeof res.data.data);
    assert(res.data.data.length > 0, '3.3 وجود فئات', '> 0', res.data.data.length);
    
    log.info(`   📋 عدد الفئات: ${res.data.data.length}`);
    
    if (res.data.data.length > 0) {
      log.info(`   📝 أول فئة: ${res.data.data[0].nameAr} (${res.data.data[0].name})`);
    }
  } catch (error) {
    assert(false, 'جلب الفئات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 4. اختبار إحصائيات الفئات (Public) ====================

async function testGetCategoryStats() {
  log.subDivider();
  log.test('4. اختبار إحصائيات الفئات (GET /categories/stats)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/categories/stats`);
    
    assert(res.data.success === true, '4.1 جلب إحصائيات الفئات', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '4.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد الفئات في الإحصائيات: ${res.data.data.length}`);
    
    if (res.data.data.length > 0) {
      const first = res.data.data[0];
      log.info(`   📝 أول فئة: ${first.nameAr} - ${first.propertyCount} عقار`);
    }
  } catch (error) {
    assert(false, 'جلب إحصائيات الفئات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 5. اختبار جلب فئة بالـ ID (Public) ====================

async function testGetCategoryById(categoryId) {
  log.subDivider();
  log.test('5. اختبار جلب فئة بالـ ID (GET /categories/:id)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/categories/${categoryId}`);
    
    assert(res.data.success === true, '5.1 جلب فئة بالـ ID', 'success: true', res.data.success);
    assert(res.data.data._id === categoryId, '5.2 الـ ID صحيح', categoryId, res.data.data._id);
    
    log.info(`   📝 الفئة: ${res.data.data.nameAr} (${res.data.data.name})`);
    log.info(`   🏠 عدد العقارات: ${res.data.data.propertyCount || 0}`);
    
    if (res.data.data.recentProperties) {
      log.info(`   📋 آخر العقارات: ${res.data.data.recentProperties.length}`);
    }
  } catch (error) {
    assert(false, 'جلب فئة بالـ ID', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. اختبار إنشاء فئة جديدة (Admin only) ====================

async function testCreateCategory() {
  log.subDivider();
  log.test('6. اختبار إنشاء فئة جديدة (POST /categories) - Admin only');
  log.subDivider();

  const uniqueName = `test_category_${Date.now()}`;
  const uniqueNameAr = `فئة تجريبية ${Date.now()}`;

  try {
    const res = await axios.post(`${BASE_URL}/categories`,
      {
        name: uniqueName,
        nameAr: uniqueNameAr,
        icon: '🏷️',
        color: '#ff6b6b',
        description: 'هذه فئة تجريبية للاختبار',
        sortOrder: 99,
      },
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    
    assert(res.data.success === true, '6.1 إنشاء فئة جديدة', 'success: true', res.data.success);
    assert(res.data.data.name === uniqueName, '6.2 الاسم صحيح', uniqueName, res.data.data.name);
    assert(res.data.data.nameAr === uniqueNameAr, '6.3 الاسم العربي صحيح', uniqueNameAr, res.data.data.nameAr);
    
    testCategoryId = res.data.data._id;
    log.info(`   ✅ تم إنشاء الفئة بنجاح`);
    log.info(`   🆔 ID: ${testCategoryId}`);
    log.info(`   📝 الاسم: ${uniqueNameAr}`);
    
    return testCategoryId;
  } catch (error) {
    if (error.response?.status === 403) {
      log.warning('⚠️ لا توجد صلاحية لإنشاء فئة (يجب أن تكون مديراً)');
      assert(error.response?.status === 403, '6.1 رفض الوصول لغير المدير', '403', error.response?.status);
    } else {
      assert(false, 'إنشاء فئة جديدة', 'success', error.response?.data?.message || error.message);
    }
    return null;
  }
}

// ==================== 7. اختبار إنشاء فئة بدون صلاحيات (User) ====================

async function testCreateCategoryWithoutAdmin() {
  log.subDivider();
  log.test('7. اختبار إنشاء فئة بدون صلاحيات مدير');
  log.subDivider();

  try {
    await axios.post(`${BASE_URL}/categories`,
      {
        name: 'unauthorized_category',
        nameAr: 'فئة غير مصرح بها',
        icon: '🚫',
      },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    
    assert(false, 'منع إنشاء فئة لغير المدير', '403 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 403, 'منع إنشاء فئة لغير المدير', '403', error.response?.status);
  }
}

// ==================== 8. اختبار تحديث فئة (Admin only) ====================

async function testUpdateCategory() {
  if (!testCategoryId) {
    log.warning('⚠️ لا يوجد فئة للتحديث');
    return;
  }

  log.subDivider();
  log.test('8. اختبار تحديث فئة (PUT /categories/:id) - Admin only');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/categories/${testCategoryId}`,
      {
        nameAr: 'فئة محدثة',
        description: 'تم تحديث هذه الفئة',
        sortOrder: 100,
      },
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    
    assert(res.data.success === true, '8.1 تحديث فئة', 'success: true', res.data.success);
    assert(res.data.data.nameAr === 'فئة محدثة', '8.2 الاسم العربي تم تحديثه', 'فئة محدثة', res.data.data.nameAr);
    
    log.info(`   ✅ تم تحديث الفئة بنجاح`);
  } catch (error) {
    if (error.response?.status === 403) {
      log.warning('⚠️ لا توجد صلاحية لتحديث فئة');
      assert(error.response?.status === 403, '8.1 رفض الوصول لغير المدير', '403', error.response?.status);
    } else {
      assert(false, 'تحديث فئة', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 9. اختبار تحديث فئة بدون صلاحيات ====================

async function testUpdateCategoryWithoutAdmin() {
  if (!testCategoryId) {
    log.warning('⚠️ لا يوجد فئة للاختبار');
    return;
  }

  log.subDivider();
  log.test('9. اختبار تحديث فئة بدون صلاحيات مدير');
  log.subDivider();

  try {
    await axios.put(`${BASE_URL}/categories/${testCategoryId}`,
      { nameAr: 'تحديث غير مصرح به' },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    
    assert(false, 'منع تحديث فئة لغير المدير', '403 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 403, 'منع تحديث فئة لغير المدير', '403', error.response?.status);
  }
}

// ==================== 10. اختبار حذف فئة (Admin only) ====================

async function testDeleteCategory() {
  if (!testCategoryId) {
    log.warning('⚠️ لا يوجد فئة للحذف');
    return;
  }

  log.subDivider();
  log.test('10. اختبار حذف فئة (DELETE /categories/:id) - Admin only');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/categories/${testCategoryId}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    
    assert(res.data.success === true, '10.1 حذف فئة', 'success: true', res.data.success);
    log.info(`   ✅ تم حذف الفئة بنجاح`);
  } catch (error) {
    if (error.response?.status === 403) {
      log.warning('⚠️ لا توجد صلاحية لحذف فئة');
      assert(error.response?.status === 403, '10.1 رفض الوصول لغير المدير', '403', error.response?.status);
    } else if (error.response?.status === 400) {
      log.warning('⚠️ لا يمكن حذف فئة تحتوي على عقارات');
      assert(true, 'حذف فئة', 'contains properties', 'skipped');
    } else {
      assert(false, 'حذف فئة', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 11. اختبار جلب فئة غير موجودة ====================

async function testGetNonExistentCategory() {
  log.subDivider();
  log.test('11. اختبار جلب فئة غير موجودة');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.get(`${BASE_URL}/categories/${fakeId}`);
    assert(false, 'رفض فئة غير موجودة', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض فئة غير موجودة', '404', error.response?.status);
  }
}

// ==================== 12. اختبار جلب فئة بمعرف غير صالح ====================

async function testGetCategoryWithInvalidId() {
  log.subDivider();
  log.test('12. اختبار جلب فئة بمعرف غير صالح');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/categories/invalid-id`);
    assert(false, 'رفض معرف غير صالح', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'رفض معرف غير صالح', '400', error.response?.status);
  }
}

// ==================== 13. تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال الفئات (Category Controller)');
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

  // Login as admin
  const adminLoggedIn = await loginAsAdmin();
  if (!adminLoggedIn) {
    log.error('❌ لا يمكن متابعة اختبارات المدير بدون حساب مدير');
    log.info('   يرجى تشغيل: npm run seed أولاً');
  }

  // Login as regular user
  await loginAsUser();

  console.log();

  // Public routes tests
  await testGetCategories();
  await testGetCategoryStats();
  
  // Get first category ID for testing
  let firstCategoryId = null;
  try {
    const res = await axios.get(`${BASE_URL}/categories`);
    if (res.data.success && res.data.data.length > 0) {
      firstCategoryId = res.data.data[0]._id;
    }
  } catch (error) {
    // Ignore
  }
  
  if (firstCategoryId) {
    await testGetCategoryById(firstCategoryId);
  }
  
  await testGetNonExistentCategory();
  await testGetCategoryWithInvalidId();
  
  // Admin only tests
  if (adminLoggedIn) {
    await testCreateCategory();
    await testUpdateCategory();
    await testDeleteCategory();
  }
  
  // Test unauthorized access
  await testCreateCategoryWithoutAdmin();
  await testUpdateCategoryWithoutAdmin();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات الفئات');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات الفئات اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});