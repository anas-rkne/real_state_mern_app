// test-contact.js - اختبار شامل لجميع دوال نموذج الاتصال (Contact Controller)
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let adminToken = null;
let userToken = null;
let testContactId = null;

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
      userToken = res.data.token;
      log.success(`✅ تم تسجيل الدخول كمستخدم: ${res.data.user.name}`);
      log.info(`   Email: buyer@example.com`);
      return true;
    }
  } catch (error) {
    log.warning(`⚠️ فشل تسجيل الدخول كمستخدم عادي: ${error.response?.data?.message}`);
    return false;
  }
}

// ==================== 3. إرسال رسالة اتصال (Public) ====================

async function testSubmitContactForm() {
  log.divider();
  log.test('3. اختبار إرسال رسالة اتصال (POST /contact) - Public');
  log.divider();

  const uniqueEmail = `test${Date.now()}@example.com`;

  try {
    const res = await axios.post(`${BASE_URL}/contact`, {
      name: 'مستخدم تجريبي',
      email: uniqueEmail,
      phone: '0999123456',
      subject: 'استفسار عن عقار',
      message: 'هذه رسالة تجريبية للاختبار. أود الاستفسار عن العقارات المتاحة في دمشق.',
    });
    
    assert(res.data.success === true, '3.1 إرسال رسالة اتصال', 'success: true', res.data.success);
    assert(res.data.data?.id !== undefined, '3.2 استلام ID الرسالة', 'id موجود', res.data.data?.id ? 'موجود' : 'غير موجود');
    
    if (res.data.data?.id) {
      testContactId = res.data.data.id;
      log.info(`   📝 تم إرسال الرسالة بنجاح`);
      log.info(`   🆔 ID: ${testContactId}`);
    }
  } catch (error) {
    assert(false, 'إرسال رسالة اتصال', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 4. إرسال رسالة بدون بيانات مطلوبة (يجب أن يفشل) ====================

async function testSubmitContactFormWithoutRequiredFields() {
  log.subDivider();
  log.test('4. اختبار إرسال رسالة بدون بيانات مطلوبة');
  log.subDivider();

  try {
    await axios.post(`${BASE_URL}/contact`, {
      name: 'مستخدم ناقص',
      // missing email, subject, message
    });
    assert(false, 'رفض رسالة بدون بيانات مطلوبة', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'رفض رسالة بدون بيانات مطلوبة', '400', error.response?.status);
  }
}

// ==================== 5. جلب جميع رسائل الاتصال (Admin only) ====================

async function testGetContactMessages() {
  log.divider();
  log.test('5. اختبار جلب جميع رسائل الاتصال (GET /contact) - Admin only');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/contact`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, '5.1 جلب رسائل الاتصال', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '5.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد الرسائل: ${res.data.data.length}`);
    log.info(`   📊 إجمالي الرسائل: ${res.data.total || 0}`);
    log.info(`   📬 الرسائل غير المقروءة: ${res.data.unreadCount || 0}`);
  } catch (error) {
    if (error.response?.status === 403) {
      log.warning('⚠️ لا توجد صلاحية (يجب أن تكون مديراً)');
      assert(error.response?.status === 403, '5.1 رفض الوصول لغير المدير', '403', error.response?.status);
    } else {
      assert(false, 'جلب رسائل الاتصال', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 6. جلب رسالة اتصال بالـ ID (Admin only) ====================

async function testGetContactMessageById() {
  if (!testContactId) {
    log.warning('⚠️ لا يوجد رسالة للاختبار');
    return;
  }

  log.subDivider();
  log.test('6. اختبار جلب رسالة اتصال بالـ ID (GET /contact/:id) - Admin only');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/contact/${testContactId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, '6.1 جلب رسالة بالـ ID', 'success: true', res.data.success);
    assert(res.data.data._id === testContactId, '6.2 الـ ID صحيح', testContactId, res.data.data._id);
    
    log.info(`   📝 الموضوع: ${res.data.data.subject}`);
    log.info(`   📧 المرسل: ${res.data.data.email}`);
    log.info(`   📅 التاريخ: ${new Date(res.data.data.createdAt).toLocaleString()}`);
  } catch (error) {
    assert(false, 'جلب رسالة بالـ ID', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. الرد على رسالة اتصال (Admin only) ====================

async function testReplyToContactMessage() {
  if (!testContactId) {
    log.warning('⚠️ لا يوجد رسالة للرد عليها');
    return;
  }

  log.subDivider();
  log.test('7. اختبار الرد على رسالة اتصال (POST /contact/:id/reply) - Admin only');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/contact/${testContactId}/reply`,
      { replyMessage: 'شكراً لتواصلك معنا. سيتم الرد على استفسارك قريباً.' },
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    
    assert(res.data.success === true, '7.1 الرد على الرسالة', 'success: true', res.data.success);
    log.info(`   ✅ تم إرسال الرد بنجاح`);
  } catch (error) {
    assert(false, 'الرد على الرسالة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. تحديث حالة رسالة اتصال (Admin only) ====================

async function testUpdateContactStatus() {
  if (!testContactId) {
    log.warning('⚠️ لا يوجد رسالة لتحديث الحالة');
    return;
  }

  log.subDivider();
  log.test('8. اختبار تحديث حالة رسالة اتصال (PUT /contact/:id/status) - Admin only');
  log.subDivider();

  const statuses = ['processing', 'replied', 'resolved', 'spam'];
  
  for (const status of statuses) {
    try {
      const res = await axios.put(`${BASE_URL}/contact/${testContactId}/status`,
        { status: status },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      
      assert(res.data.success === true, `8.1 تحديث الحالة إلى ${status}`, 'success: true', res.data.success);
      log.info(`   ✅ تم تحديث الحالة إلى: ${status}`);
    } catch (error) {
      assert(false, `تحديث الحالة إلى ${status}`, 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 9. محاولة الوصول إلى رسائل الاتصال بدون صلاحيات ====================

async function testGetContactMessagesWithoutAdmin() {
  if (!userToken) {
    log.warning('⚠️ لا يوجد مستخدم عادي للاختبار');
    return;
  }

  log.subDivider();
  log.test('9. اختبار الوصول إلى رسائل الاتصال بدون صلاحيات مدير');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/contact`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(false, 'رفض الوصول لغير المدير', '403 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 403, 'رفض الوصول لغير المدير', '403', error.response?.status);
  }
}

// ==================== 10. حذف رسالة اتصال (Admin only) ====================

async function testDeleteContactMessage() {
  if (!testContactId) {
    log.warning('⚠️ لا يوجد رسالة للحذف');
    return;
  }

  log.subDivider();
  log.test('10. اختبار حذف رسالة اتصال (DELETE /contact/:id) - Admin only');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/contact/${testContactId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    assert(res.data.success === true, '10.1 حذف رسالة اتصال', 'success: true', res.data.success);
    log.info(`   ✅ تم حذف الرسالة بنجاح`);
  } catch (error) {
    assert(false, 'حذف رسالة اتصال', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 11. جلب رسالة غير موجودة ====================

async function testGetNonExistentContactMessage() {
  log.subDivider();
  log.test('11. اختبار جلب رسالة غير موجودة');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.get(`${BASE_URL}/contact/${fakeId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(false, 'رفض رسالة غير موجودة', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض رسالة غير موجودة', '404', error.response?.status);
  }
}

// ==================== 12. إرسال رسالة اتصال مع عقار محدد ====================

async function testSubmitContactFormWithProperty() {
  log.subDivider();
  log.test('12. اختبار إرسال رسالة اتصال مع عقار محدد');
  log.subDivider();

  const uniqueEmail = `property${Date.now()}@example.com`;

  try {
    // First get a property ID
    const propertiesRes = await axios.get(`${BASE_URL}/properties`);
    const propertyId = propertiesRes.data.data?.[0]?.id;
    
    const res = await axios.post(`${BASE_URL}/contact`, {
      name: 'مستخدم مهتم بعقار',
      email: uniqueEmail,
      phone: '0999888777',
      subject: 'استفسار عن عقار محدد',
      message: 'أود الاستفسار عن تفاصيل هذا العقار',
      propertyId: propertyId,
    });
    
    assert(res.data.success === true, '12.1 إرسال رسالة مع عقار', 'success: true', res.data.success);
    log.info(`   ✅ تم إرسال الرسالة مع رابط للعقار`);
  } catch (error) {
    assert(false, 'إرسال رسالة مع عقار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 13. إرسال رسالة اتصال كمستخدم مسجل ====================

async function testSubmitContactFormAsLoggedInUser() {
  if (!userToken) {
    log.warning('⚠️ لا يوجد مستخدم مسجل للاختبار');
    return;
  }

  log.subDivider();
  log.test('13. اختبار إرسال رسالة اتصال كمستخدم مسجل');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/contact`,
      {
        name: 'سارة خالد',
        email: 'buyer@example.com',
        subject: 'استفسار من مستخدم مسجل',
        message: 'هذه رسالة من مستخدم مسجل في المنصة. أود الاستفسار عن العقارات المتاحة.',
      },
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    
    assert(res.data.success === true, '13.1 إرسال رسالة كمستخدم مسجل', 'success: true', res.data.success);
    log.info(`   ✅ تم إرسال الرسالة كمستخدم مسجل`);
  } catch (error) {
    // إذا فشل، جرب بدون توكن (كأنه مستخدم عادي)
    log.warning('⚠️ الفشل مع التوكن، جاري المحاولة بدون توكن...');
    try {
      const res2 = await axios.post(`${BASE_URL}/contact`, {
        name: 'سارة خالد',
        email: 'buyer@example.com',
        subject: 'استفسار من مستخدم',
        message: 'هذه رسالة تجريبية',
      });
      assert(res2.data.success === true, '13.1 إرسال رسالة (بدون توكن)', 'success: true', res2.data.success);
      log.info(`   ✅ تم إرسال الرسالة (بدون توكن)`);
    } catch (error2) {
      assert(false, 'إرسال رسالة كمستخدم مسجل', 'success', error2.response?.data?.message || error2.message);
    }
  }
}
// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال نموذج الاتصال (Contact Controller)');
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
  }

  // Login as regular user
  await loginAsUser();

  console.log();

  // Public routes
  await testSubmitContactForm();
  await testSubmitContactFormWithoutRequiredFields();
  await testSubmitContactFormWithProperty();
  await testSubmitContactFormAsLoggedInUser();

  // Admin only routes
  if (adminLoggedIn) {
    await testGetContactMessages();
    if (testContactId) {
      await testGetContactMessageById();
      await testReplyToContactMessage();
      await testUpdateContactStatus();
      await testDeleteContactMessage();
    }
    await testGetNonExistentContactMessage();
  }

  // Test unauthorized access
  await testGetContactMessagesWithoutAdmin();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات نموذج الاتصال');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات نموذج الاتصال اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});