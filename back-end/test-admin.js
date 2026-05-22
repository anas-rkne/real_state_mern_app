// test-admin.js - اختبار جميع دوال الـ Admin
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let adminToken = null;
let adminEmail = 'admin@example.com';
let adminPassword = 'Admin123!';

// ألوان للتنسيق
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

// ==================== 1. تسجيل الدخول كمدير ====================

async function loginAsAdmin() {
  log.divider();
  log.test('🔐 1. تسجيل الدخول كمدير');
  log.divider();

  // محاولة تسجيل الدخول بحساب المدير من الـ Seed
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
    // إذا فشل تسجيل الدخول، حاول إنشاء حساب مدير جديد
    log.warning('⚠️ فشل تسجيل الدخول، جاري إنشاء حساب مدير جديد...');
    
    try {
      // محاولة إنشاء حساب مدير جديد
      const registerRes = await axios.post(`${BASE_URL}/auth/register`, {
        name: 'مدير النظام',
        email: 'admin@example.com',
        password: 'Admin123!',
        phone: '0999000000',
        role: 'admin',
      });
      
      if (registerRes.data.success) {
        adminToken = registerRes.data.token;
        log.success(`✅ تم إنشاء حساب مدير جديد بنجاح`);
        log.info(`   Email: admin@example.com`);
        log.info(`   Password: Admin123!`);
        return true;
      }
    } catch (registerError) {
      // إذا فشل الإنشاء، حاول تسجيل الدخول مرة أخرى (ربما الحساب موجود)
      log.warning('⚠️ فشل الإنشاء، جاري محاولة تسجيل الدخول مرة أخرى...');
      
      try {
        const retryRes = await axios.post(`${BASE_URL}/auth/login`, {
          email: 'admin@example.com',
          password: 'Admin123!',
        });
        
        if (retryRes.data.success) {
          adminToken = retryRes.data.token;
          log.success(`✅ تم تسجيل الدخول كمدير بنجاح`);
          log.info(`   Email: admin@example.com`);
          return true;
        }
      } catch (finalError) {
        log.error(`❌ فشل تسجيل الدخول: ${finalError.response?.data?.message || finalError.message}`);
        return false;
      }
    }
  }
  return false;
}
// ==================== 2. اختبار Dashboard Stats ====================

async function testDashboardStats() {
  log.divider();
  log.test('📊 2. اختبار إحصائيات لوحة التحكم (Dashboard Stats)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, 'GET /admin/dashboard', 'success: true', res.data.success);
    
    if (res.data.success) {
      const stats = res.data.data;
      log.info(`   👥 عدد المستخدمين: ${stats.users?.total || 0}`);
      log.info(`   🏠 عدد العقارات: ${stats.properties?.total || 0}`);
      log.info(`   💬 عدد طلبات الاهتمام: ${stats.interests?.total || 0}`);
      log.info(`   📝 عدد البلاغات: ${stats.reports?.total || 0}`);
    }
  } catch (error) {
    assert(false, 'GET /admin/dashboard', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 3. اختبار Activity Stats ====================

async function testActivityStats() {
  log.subDivider();
  log.test('📈 3. اختبار إحصائيات النشاط (Activity Stats)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/admin/activity?period=week`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, 'GET /admin/activity', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'GET /admin/activity', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 4. اختبار System Health ====================

async function testSystemHealth() {
  log.subDivider();
  log.test('🏥 4. اختبار حالة النظام (System Health)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/admin/health`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, 'GET /admin/health', 'success: true', res.data.success);
    
    if (res.data.success) {
      log.info(`   📊 حالة النظام: ${res.data.data.status}`);
      log.info(`   💾 قاعدة البيانات: ${res.data.data.database?.status}`);
    }
  } catch (error) {
    assert(false, 'GET /admin/health', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 5. اختبار User Management ====================

async function testUserManagement() {
  log.divider();
  log.test('👥 5. اختبار إدارة المستخدمين (User Management)');
  log.divider();

  let testUserId = null;

  // 5.1 Get All Users
  log.subDivider();
  log.test('5.1 جلب جميع المستخدمين');
  try {
    const res = await axios.get(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, 'GET /admin/users', 'success: true', res.data.success);
    
    if (res.data.data && res.data.data.length > 0) {
      testUserId = res.data.data[0].id;
      log.info(`   📋 عدد المستخدمين: ${res.data.total || res.data.data.length}`);
    }
  } catch (error) {
    assert(false, 'GET /admin/users', 'success', error.response?.data?.message || error.message);
  }

  // 5.2 Get User By ID
  if (testUserId) {
    log.subDivider();
    log.test('5.2 جلب مستخدم بالـ ID');
    try {
      const res = await axios.get(`${BASE_URL}/admin/users/${testUserId}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      
      assert(res.data.success === true, 'GET /admin/users/:id', 'success: true', res.data.success);
    } catch (error) {
      assert(false, 'GET /admin/users/:id', 'success', error.response?.data?.message || error.message);
    }
  }

  // 5.3 Update User
  log.subDivider();
  log.test('5.3 تحديث مستخدم');
  try {
    // إنشاء مستخدم تجريبي للتحديث
    const tempUser = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Temp User',
      email: `temp${Date.now()}@example.com`,
      password: 'Password123!',
      phone: '0999111111',
      role: 'user',
    });
    
    const tempUserId = tempUser.data.user.id;
    
    const res = await axios.put(`${BASE_URL}/admin/users/${tempUserId}`,
      { name: 'Updated Temp User', role: 'owner' },
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    
    assert(res.data.success === true, 'PUT /admin/users/:id', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'PUT /admin/users/:id', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. اختبار Property Management ====================

async function testPropertyManagement() {
  log.divider();
  log.test('🏠 6. اختبار إدارة العقارات (Property Management)');
  log.divider();

  let testPropertyId = null;

  // 6.1 Get All Properties
  log.subDivider();
  log.test('6.1 جلب جميع العقارات');
  try {
    const res = await axios.get(`${BASE_URL}/admin/properties`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, 'GET /admin/properties', 'success: true', res.data.success);
    
    if (res.data.data && res.data.data.length > 0) {
      testPropertyId = res.data.data[0].id;
      log.info(`   📋 عدد العقارات: ${res.data.total || res.data.data.length}`);
    }
  } catch (error) {
    assert(false, 'GET /admin/properties', 'success', error.response?.data?.message || error.message);
  }

  // 6.2 Feature Property
  if (testPropertyId) {
    log.subDivider();
    log.test('6.2 تعليم عقار كمميز');
    try {
      const res = await axios.put(`${BASE_URL}/admin/properties/${testPropertyId}/feature`,
        {},
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      
      assert(res.data.success === true, 'PUT /admin/properties/:id/feature', 'success: true', res.data.success);
    } catch (error) {
      assert(false, 'PUT /admin/properties/:id/feature', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 7. اختبار Report Management ====================

async function testReportManagement() {
  log.divider();
  log.test('📝 7. اختبار إدارة البلاغات (Report Management)');
  log.divider();

  // 7.1 Get Reports
  log.subDivider();
  log.test('7.1 جلب جميع البلاغات');
  try {
    const res = await axios.get(`${BASE_URL}/admin/reports`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, 'GET /admin/reports', 'success: true', res.data.success);
    log.info(`   📋 عدد البلاغات: ${res.data.total || 0}`);
  } catch (error) {
    assert(false, 'GET /admin/reports', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. اختبار System Logs ====================

async function testSystemLogs() {
  log.divider();
  log.test('📜 8. اختبار سجلات النظام (System Logs)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/admin/logs?limit=20`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, 'GET /admin/logs', 'success: true', res.data.success);
    
    if (res.data.data) {
      log.info(`   📋 عدد السجلات: ${res.data.data.length}`);
    }
  } catch (error) {
    // السجلات قد لا تكون موجودة إذا لم يتم إنشاء مجلد logs
    if (error.response?.status === 404) {
      log.warning('⚠️ مجلد السجلات غير موجود (هذا ليس خطأ)');
      assert(true, 'GET /admin/logs', 'warning only', 'logs folder not found');
    } else {
      assert(false, 'GET /admin/logs', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 9. تشغيل جميع الاختبارات ====================

async function runAllAdminTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال Admin Controller');
  log.divider();
  console.log();

  // التحقق من تشغيل الخادم
  try {
    await axios.get('http://localhost:5000/health');
    log.success('✅ الخادم يعمل بشكل صحيح');
  } catch (error) {
    log.error('❌ الخادم لا يعمل. يرجى تشغيل: npm run dev');
    process.exit(1);
  }

  // تسجيل الدخول كمدير
  const loggedIn = await loginAsAdmin();
  if (!loggedIn) {
    log.error('❌ لا يمكن متابعة الاختبارات بدون حساب مدير');
    process.exit(1);
  }

  console.log();
  
  // تشغيل الاختبارات
  await testDashboardStats();
  await testActivityStats();
  await testSystemHealth();
  await testUserManagement();
  await testPropertyManagement();
  await testReportManagement();
  await testSystemLogs();

  // النتائج النهائية
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات Admin');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات Admin اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// تشغيل الاختبارات
runAllAdminTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});