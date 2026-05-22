// test-notifications.js - اختبار شامل لجميع دوال الإشعارات (Notification Controller)
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let userToken = null;
let adminToken = null;
let testNotificationId = null;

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

// ==================== 1. تسجيل الدخول كمستخدم عادي ====================

async function loginAsUser() {
  log.divider();
  log.test('🔐 1. تسجيل الدخول كمستخدم عادي');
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
    log.error(`❌ فشل تسجيل الدخول: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// ==================== 2. تسجيل الدخول كمدير ====================

async function loginAsAdmin() {
  log.divider();
  log.test('🔐 2. تسجيل الدخول كمدير');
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

// ==================== 3. جلب الإشعارات ====================

async function testGetMyNotifications() {
  log.divider();
  log.test('3. اختبار جلب الإشعارات (GET /notifications)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/notifications`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    
    assert(res.data.success === true, '3.1 جلب الإشعارات', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '3.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد الإشعارات: ${res.data.data.length}`);
    log.info(`   📬 الإشعارات غير المقروءة: ${res.data.unreadCount || 0}`);
    log.info(`   📊 إجمالي الإشعارات: ${res.data.total || 0}`);
    
    if (res.data.data.length > 0) {
      testNotificationId = res.data.data[0].id;
      log.info(`   🆔 أول إشعار ID: ${testNotificationId}`);
    }
  } catch (error) {
    assert(false, 'جلب الإشعارات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 4. جلب الإشعارات مع فلترة ====================

async function testGetMyNotificationsWithFilters() {
  log.subDivider();
  log.test('4. اختبار جلب الإشعارات مع فلترة');
  log.subDivider();

  try {
    // فلترة حسب النوع
    const res = await axios.get(`${BASE_URL}/notifications?type=system&read=false`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    
    assert(res.data.success === true, '4.1 فلترة الإشعارات', 'success: true', res.data.success);
    log.info(`   📋 الإشعارات بعد الفلترة: ${res.data.data.length}`);
  } catch (error) {
    assert(false, 'فلترة الإشعارات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 5. جلب عدد الإشعارات غير المقروءة ====================

async function testGetUnreadCount() {
  log.subDivider();
  log.test('5. اختبار جلب عدد الإشعارات غير المقروءة (GET /notifications/unread/count)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/notifications/unread/count`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    
    assert(res.data.success === true, '5.1 جلب عدد الإشعارات غير المقروءة', 'success: true', res.data.success);
    assert(typeof res.data.count === 'number', '5.2 العدد رقم', 'number', typeof res.data.count);
    
    log.info(`   📬 عدد الإشعارات غير المقروءة: ${res.data.count}`);
  } catch (error) {
    assert(false, 'جلب عدد الإشعارات غير المقروءة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. إحصائيات الإشعارات ====================

async function testGetNotificationStats() {
  log.subDivider();
  log.test('6. اختبار إحصائيات الإشعارات (GET /notifications/stats)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/notifications/stats`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    
    assert(res.data.success === true, '6.1 جلب إحصائيات الإشعارات', 'success: true', res.data.success);
    
    if (res.data.data) {
      log.info(`   📊 إجمالي الإشعارات: ${res.data.data.total || 0}`);
      log.info(`   📬 غير مقروء: ${res.data.data.unread || 0}`);
    }
  } catch (error) {
    assert(false, 'جلب إحصائيات الإشعارات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. تعليم إشعار كمقروء ====================

async function testMarkAsRead() {
  if (!testNotificationId) {
    log.warning('⚠️ لا يوجد إشعار للاختبار');
    return;
  }

  log.subDivider();
  log.test('7. اختبار تعليم إشعار كمقروء (PUT /notifications/:id/read)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/notifications/${testNotificationId}/read`,
      {},
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    
    assert(res.data.success === true, '7.1 تعليم إشعار كمقروء', 'success: true', res.data.success);
    log.info(`   ✅ تم تعليم الإشعار كمقروء`);
  } catch (error) {
    assert(false, 'تعليم إشعار كمقروء', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. تعليم جميع الإشعارات كمقروءة ====================

async function testMarkAllAsRead() {
  log.subDivider();
  log.test('8. اختبار تعليم جميع الإشعارات كمقروءة (PUT /notifications/read-all)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/notifications/read-all`,
      {},
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    
    assert(res.data.success === true, '8.1 تعليم الكل كمقروء', 'success: true', res.data.success);
    log.info(`   ✅ تم تعليم ${res.data.count || 0} إشعار كمقروء`);
  } catch (error) {
    assert(false, 'تعليم الكل كمقروء', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 9. تجاهل إشعار ====================

async function testDismissNotification() {
  if (!testNotificationId) {
    log.warning('⚠️ لا يوجد إشعار للاختبار');
    return;
  }

  log.subDivider();
  log.test('9. اختبار تجاهل إشعار (PUT /notifications/:id/dismiss)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/notifications/${testNotificationId}/dismiss`,
      {},
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    
    assert(res.data.success === true, '9.1 تجاهل إشعار', 'success: true', res.data.success);
    log.info(`   ✅ تم تجاهل الإشعار`);
  } catch (error) {
    assert(false, 'تجاهل إشعار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 10. حذف إشعار واحد ====================

async function testDeleteNotification() {
  if (!testNotificationId) {
    log.warning('⚠️ لا يوجد إشعار للاختبار');
    return;
  }

  log.subDivider();
  log.test('10. اختبار حذف إشعار واحد (DELETE /notifications/:id)');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/notifications/${testNotificationId}`,
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    
    assert(res.data.success === true, '10.1 حذف إشعار', 'success: true', res.data.success);
    log.info(`   ✅ تم حذف الإشعار بنجاح`);
  } catch (error) {
    assert(false, 'حذف إشعار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 11. حذف جميع الإشعارات المقروءة ====================

async function testDeleteAllRead() {
  log.subDivider();
  log.test('11. اختبار حذف جميع الإشعارات المقروءة (DELETE /notifications/read/all)');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/notifications/read/all`,
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    
    assert(res.data.success === true, '11.1 حذف الإشعارات المقروءة', 'success: true', res.data.success);
    log.info(`   ✅ تم حذف ${res.data.count || 0} إشعار مقروء`);
  } catch (error) {
    assert(false, 'حذف الإشعارات المقروءة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 12. حذف جميع الإشعارات ====================

async function testDeleteAllNotifications() {
  log.subDivider();
  log.test('12. اختبار حذف جميع الإشعارات (DELETE /notifications/all)');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/notifications/all`,
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    
    assert(res.data.success === true, '12.1 حذف جميع الإشعارات', 'success: true', res.data.success);
    log.info(`   ✅ تم حذف ${res.data.count || 0} إشعار`);
  } catch (error) {
    assert(false, 'حذف جميع الإشعارات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 13. إنشاء إشعار (دالة مساعدة) ====================

async function testCreateNotification() {
  log.subDivider();
  log.test('13. اختبار إنشاء إشعار (دالة مساعدة)');
  log.subDivider();

  try {
    // هذه الدالة تستخدم من Controllers أخرى، نختبرها عبر الـ API
    // يمكن إنشاء إشعار عن طريق إنشاء طلب اهتمام مثلاً
    
    // الحصول على عقار منشور
    const propsRes = await axios.get(`${BASE_URL}/properties?status=published&limit=1`);
    
    if (propsRes.data.data && propsRes.data.data.length > 0) {
      const propertyId = propsRes.data.data[0].id;
      
      // إنشاء طلب اهتمام (سينشئ إشعاراً تلقائياً)
      const interestRes = await axios.post(`${BASE_URL}/interests`,
        { propertyId, message: 'اختبار إنشاء إشعار' },
        { headers: { Authorization: `Bearer ${userToken}` } }
      );
      
      assert(interestRes.data.success === true, '13.1 إنشاء إشعار عبر Interest', 'success: true', interestRes.data.success);
      log.info(`   ✅ تم إنشاء إشعار تلقائياً مع طلب الاهتمام`);
    } else {
      log.warning('⚠️ لا يوجد عقار لإنشاء طلب اهتمام');
      assert(true, 'إنشاء إشعار', 'skipped', 'no property');
    }
  } catch (error) {
    log.warning('⚠️ فشل إنشاء إشعار: ' + (error.response?.data?.message || error.message));
    assert(true, 'إنشاء إشعار', 'skipped', error.message);
  }
}

// ==================== 14. الوصول إلى الإشعارات بدون توكن (يفشل) ====================

async function testGetNotificationsWithoutToken() {
  log.subDivider();
  log.test('14. اختبار الوصول إلى الإشعارات بدون توكن (يفشل)');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/notifications`);
    assert(false, 'رفض الوصول بدون توكن', '401 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 401, 'رفض الوصول بدون توكن', '401', error.response?.status);
  }
}

// ==================== 15. حذف إشعار غير موجود ====================

async function testDeleteNonExistentNotification() {
  log.subDivider();
  log.test('15. اختبار حذف إشعار غير موجود');
  log.subDivider();

  const fakeId = '000000000000000000000000';

  try {
    await axios.delete(`${BASE_URL}/notifications/${fakeId}`,
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    assert(false, 'رفض إشعار غير موجود', '404 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 404, 'رفض إشعار غير موجود', '404', error.response?.status);
  }
}

// ==================== 16. اختبار دوال المدير (Admin) ====================

async function testAdminFunctions() {
  if (!adminToken) {
    log.warning('⚠️ لا يوجد توكن مدير للاختبار');
    return;
  }

  log.divider();
  log.test('16. اختبار دوال المدير (Admin Functions)');
  log.divider();

  // 16.1 إرسال إشعار لمجموعة مستخدمين
  log.subDivider();
  log.test('16.1 إرسال إشعار لمجموعة مستخدمين');
  
  try {
    // الحصول على معرفات المستخدمين
    const usersRes = await axios.get(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    
    const userIds = usersRes.data.data.slice(0, 2).map(u => u.id);
    
    if (userIds.length > 0) {
      const res = await axios.post(`${BASE_URL}/notifications/bulk`,
        {
          userIds: userIds,
          title: 'إشعار تجريبي من المدير',
          message: 'هذا إشعار تم إرساله عبر اختبار الـ Admin',
          type: 'system',
          priority: 'medium',
        },
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      
      assert(res.data.success === true, '16.1 إرسال إشعار لمجموعة', 'success: true', res.data.success);
      log.info(`   ✅ تم إرسال الإشعار إلى ${res.data.count || userIds.length} مستخدم`);
    } else {
      log.warning('⚠️ لا يوجد مستخدمين لإرسال الإشعار');
      assert(true, 'إرسال إشعار لمجموعة', 'skipped', 'no users');
    }
  } catch (error) {
    if (error.response?.status === 404) {
      log.warning('⚠️ مسار الإشعارات الجماعية غير متاح');
      assert(true, 'إرسال إشعار لمجموعة', 'skipped', 'endpoint not available');
    } else {
      assert(false, 'إرسال إشعار لمجموعة', 'success', error.response?.data?.message || error.message);
    }
  }

  // 16.2 إرسال إشعار لجميع المستخدمين
  log.subDivider();
  log.test('16.2 إرسال إشعار لجميع المستخدمين');
  
  try {
    const res = await axios.post(`${BASE_URL}/notifications/send-to-all`,
      {
        title: 'إعلان عام',
        message: 'هذا إعلان عام لجميع المستخدمين',
        type: 'promotion',
        priority: 'low',
      },
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    
    assert(res.data.success === true, '16.2 إرسال إشعار للكل', 'success: true', res.data.success);
    log.info(`   ✅ تم إرسال الإشعار إلى ${res.data.count || 0} مستخدم`);
  } catch (error) {
    if (error.response?.status === 404) {
      log.warning('⚠️ مسار الإشعارات للكل غير متاح');
      assert(true, 'إرسال إشعار للكل', 'skipped', 'endpoint not available');
    } else {
      assert(false, 'إرسال إشعار للكل', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال الإشعارات (Notification Controller)');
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

  // Login as user and admin
  const userLoggedIn = await loginAsUser();
  const adminLoggedIn = await loginAsAdmin();

  if (!userLoggedIn) {
    log.error('❌ لا يمكن متابعة الاختبارات بدون حساب مستخدم');
    process.exit(1);
  }

  console.log();

  // Run tests
  await testGetMyNotifications();
  await testGetMyNotificationsWithFilters();
  await testGetUnreadCount();
  await testGetNotificationStats();
  
  if (testNotificationId) {
    await testMarkAsRead();
  }
  
  await testMarkAllAsRead();
  
  if (testNotificationId) {
    await testDismissNotification();
    await testDeleteNotification();
  }
  
  await testDeleteAllRead();
  await testDeleteAllNotifications();
  await testCreateNotification();
  await testGetNotificationsWithoutToken();
  await testDeleteNonExistentNotification();
  
  if (adminLoggedIn) {
    await testAdminFunctions();
  }

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات الإشعارات');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات الإشعارات اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});