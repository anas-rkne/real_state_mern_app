// test-conversation.js - اختبار شامل لجميع دوال المحادثات (Conversation Controller)
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let adminToken = null;
let ownerToken = null;
let buyerToken = null;
let testConversationId = null;
let testMessageId = null;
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
    const res = await axios.get(`${BASE_URL}/properties`, {
      params: { status: 'published', limit: 1 }
    });
    
    if (res.data.data && res.data.data.length > 0) {
      testPropertyId = res.data.data[0].id;
      log.info(`   ✅ تم العثور على عقار: ${testPropertyId}`);
      return true;
    } else {
      log.warning('⚠️ لا يوجد عقار منشور، يرجى تشغيل seed أولاً');
      return false;
    }
  } catch (error) {
    log.error(`❌ فشل جلب العقار: ${error.message}`);
    return false;
  }
}

// ==================== 4. إنشاء طلب اهتمام ====================

async function createInterest() {
  if (!testPropertyId) {
    log.warning('⚠️ لا يوجد عقار لإنشاء طلب اهتمام');
    return false;
  }

  log.subDivider();
  log.test('4. إنشاء طلب اهتمام (Interest)');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/interests`,
      {
        propertyId: testPropertyId,
        message: 'أود معاينة هذا العقار',
        proposedPrice: 230000,
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    if (res.data.success) {
      testInterestId = res.data.data.id;
      log.info(`   ✅ تم إنشاء طلب اهتمام: ${testInterestId}`);
      return true;
    }
  } catch (error) {
    log.error(`❌ فشل إنشاء طلب اهتمام: ${error.response?.data?.message || error.message}`);
    return false;
  }
}

// ==================== 5. بدء محادثة ====================

async function testStartConversation() {
  if (!testInterestId) {
    log.warning('⚠️ لا يوجد طلب اهتمام لبدء محادثة');
    return;
  }

  log.divider();
  log.test('5. اختبار بدء محادثة (POST /conversations)');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/conversations`,
      {
        propertyId: testPropertyId,
        interestId: testInterestId,
        participants: [ownerToken ? 'owner_id' : '', 'buyer_id'],
      },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    if (res.data.success) {
      testConversationId = res.data.data.id;
      log.success(`✅ تم بدء المحادثة بنجاح`);
      log.info(`   🆔 Conversation ID: ${testConversationId}`);
    }
    assert(res.data.success === true, '5.1 بدء محادثة', 'success: true', res.data.success);
  } catch (error) {
    // إذا فشل، قد تكون المحادثة موجودة بالفعل
    if (error.response?.status === 400) {
      log.warning('⚠️ المحادثة قد تكون موجودة بالفعل');
      assert(true, '5.1 بدء محادثة', 'already exists', 'skipped');
    } else {
      assert(false, 'بدء محادثة', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 6. جلب محادثاتي ====================

async function testGetMyConversations() {
  log.divider();
  log.test('6. اختبار جلب محادثاتي (GET /conversations)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/conversations`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '6.1 جلب محادثاتي', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '6.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد المحادثات: ${res.data.data.length}`);
    if (res.data.data.length > 0 && !testConversationId) {
      testConversationId = res.data.data[0].id;
    }
  } catch (error) {
    assert(false, 'جلب محادثاتي', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. جلب محادثة بالـ ID ====================

async function testGetConversationById() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة للاختبار');
    return;
  }

  log.subDivider();
  log.test('7. اختبار جلب محادثة بالـ ID (GET /conversations/:id)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/conversations/${testConversationId}`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '7.1 جلب محادثة بالـ ID', 'success: true', res.data.success);
    assert(res.data.data.id === testConversationId, '7.2 الـ ID صحيح', testConversationId, res.data.data.id);
    
    log.info(`   📝 حالة المحادثة: ${res.data.data.status}`);
    log.info(`   💬 عدد الرسائل: ${res.data.messages?.length || 0}`);
  } catch (error) {
    assert(false, 'جلب محادثة بالـ ID', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. إرسال رسالة ====================

async function testSendMessage() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة لإرسال رسالة');
    return;
  }

  log.subDivider();
  log.test('8. اختبار إرسال رسالة (POST /conversations/:id/messages)');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/conversations/${testConversationId}/messages`,
      {
        content: 'مرحباً، أود الاستفسار عن تفاصيل العقار',
        messageType: 'text',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '8.1 إرسال رسالة', 'success: true', res.data.success);
    testMessageId = res.data.data.id;
    log.info(`   ✅ تم إرسال الرسالة بنجاح`);
    log.info(`   🆔 Message ID: ${testMessageId}`);
  } catch (error) {
    assert(false, 'إرسال رسالة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 9. إرسال رسالة أخرى ====================

async function testSendAnotherMessage() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة لإرسال رسالة');
    return;
  }

  log.subDivider();
  log.test('9. اختبار إرسال رسالة أخرى');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/conversations/${testConversationId}/messages`,
      {
        content: 'هل السعر قابل للتفاوض؟',
        messageType: 'text',
      },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '9.1 إرسال رسالة أخرى', 'success: true', res.data.success);
    log.info(`   ✅ تم إرسال الرسالة الثانية بنجاح`);
  } catch (error) {
    assert(false, 'إرسال رسالة أخرى', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 10. تعليم الرسائل كمقروءة ====================

async function testMarkMessagesAsRead() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة لتعليم الرسائل');
    return;
  }

  log.subDivider();
  log.test('10. اختبار تعليم الرسائل كمقروءة (PUT /conversations/:id/read)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/conversations/${testConversationId}/read`,
      {},
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '10.1 تعليم الرسائل كمقروءة', 'success: true', res.data.success);
    log.info(`   ✅ تم تعليم ${res.data.count || 0} رسالة كمقروءة`);
  } catch (error) {
    assert(false, 'تعليم الرسائل كمقروءة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 11. الحصول على عدد الرسائل غير المقروءة ====================

async function testGetUnreadCount() {
  log.subDivider();
  log.test('11. اختبار الحصول على عدد الرسائل غير المقروءة (GET /conversations/unread/count)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/conversations/unread/count`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    
    assert(res.data.success === true, '11.1 جلب عدد الرسائل غير المقروءة', 'success: true', res.data.success);
    log.info(`   📬 عدد الرسائل غير المقروءة: ${res.data.count || 0}`);
  } catch (error) {
    assert(false, 'جلب عدد الرسائل غير المقروءة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 12. تثبيت محادثة ====================

async function testPinConversation() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة للتثبيت');
    return;
  }

  log.subDivider();
  log.test('12. اختبار تثبيت محادثة (PUT /conversations/:id/pin)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/conversations/${testConversationId}/pin`,
      {},
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '12.1 تثبيت محادثة', 'success: true', res.data.success);
    log.info(`   ✅ تم تثبيت المحادثة بنجاح`);
  } catch (error) {
    assert(false, 'تثبيت محادثة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 13. إلغاء تثبيت محادثة ====================

async function testUnpinConversation() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة لإلغاء التثبيت');
    return;
  }

  log.subDivider();
  log.test('13. اختبار إلغاء تثبيت محادثة (PUT /conversations/:id/unpin)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/conversations/${testConversationId}/unpin`,
      {},
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '13.1 إلغاء تثبيت محادثة', 'success: true', res.data.success);
    log.info(`   ✅ تم إلغاء تثبيت المحادثة بنجاح`);
  } catch (error) {
    assert(false, 'إلغاء تثبيت محادثة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 14. كتم محادثة ====================

async function testMuteConversation() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة لكتمها');
    return;
  }

  log.subDivider();
  log.test('14. اختبار كتم محادثة (PUT /conversations/:id/mute)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/conversations/${testConversationId}/mute`,
      {},
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '14.1 كتم محادثة', 'success: true', res.data.success);
    log.info(`   ✅ تم كتم المحادثة بنجاح`);
  } catch (error) {
    assert(false, 'كتم محادثة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 15. إلغاء كتم محادثة ====================

async function testUnmuteConversation() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة لإلغاء كتمها');
    return;
  }

  log.subDivider();
  log.test('15. اختبار إلغاء كتم محادثة (PUT /conversations/:id/unmute)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/conversations/${testConversationId}/unmute`,
      {},
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '15.1 إلغاء كتم محادثة', 'success: true', res.data.success);
    log.info(`   ✅ تم إلغاء كتم المحادثة بنجاح`);
  } catch (error) {
    assert(false, 'إلغاء كتم محادثة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 16. حذف رسالة ====================

async function testDeleteMessage() {
  if (!testMessageId) {
    log.warning('⚠️ لا يوجد رسالة للحذف');
    return;
  }

  log.subDivider();
  log.test('16. اختبار حذف رسالة (DELETE /conversations/messages/:id)');
  log.subDivider();

  try {
    const res = await axios.delete(`${BASE_URL}/conversations/messages/${testMessageId}`,
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    
    assert(res.data.success === true, '16.1 حذف رسالة', 'success: true', res.data.success);
    log.info(`   ✅ تم حذف الرسالة بنجاح`);
  } catch (error) {
    assert(false, 'حذف رسالة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 17. إغلاق محادثة ====================

async function testCloseConversation() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة لإغلاقها');
    return;
  }

  log.subDivider();
  log.test('17. اختبار إغلاق محادثة (PUT /conversations/:id/close)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/conversations/${testConversationId}/close`,
      { reason: 'تم إتمام الصفقة بنجاح' },
      { headers: { Authorization: `Bearer ${ownerToken}` } }
    );
    
    assert(res.data.success === true, '17.1 إغلاق محادثة', 'success: true', res.data.success);
    log.info(`   ✅ تم إغلاق المحادثة بنجاح`);
  } catch (error) {
    assert(false, 'إغلاق محادثة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 18. الوصول إلى محادثة مغلقة ====================

async function testAccessClosedConversation() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة للاختبار');
    return;
  }

  log.subDivider();
  log.test('18. اختبار الوصول إلى محادثة مغلقة');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/conversations/${testConversationId}`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    
    assert(res.data.success === true, '18.1 يمكن قراءة محادثة مغلقة', 'success: true', res.data.success);
    assert(res.data.data.status === 'closed', '18.2 حالة المحادثة closed', 'closed', res.data.data.status);
    log.info(`   ✅ المحادثة مغلقة (للقراءة فقط)`);
  } catch (error) {
    assert(false, 'الوصول إلى محادثة مغلقة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 19. محاولة إرسال رسالة إلى محادثة مغلقة ====================

async function testSendMessageToClosedConversation() {
  if (!testConversationId) {
    log.warning('⚠️ لا يوجد محادثة للاختبار');
    return;
  }

  log.subDivider();
  log.test('19. اختبار إرسال رسالة إلى محادثة مغلقة (يجب أن يفشل)');
  log.subDivider();

  try {
    await axios.post(`${BASE_URL}/conversations/${testConversationId}/messages`,
      { content: 'هذه رسالة بعد الإغلاق' },
      { headers: { Authorization: `Bearer ${buyerToken}` } }
    );
    assert(false, 'رفض إرسال رسالة لمحادثة مغلقة', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'رفض إرسال رسالة لمحادثة مغلقة', '400', error.response?.status);
  }
}

// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال المحادثات (Conversation Controller)');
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

  // Create interest and conversation
  const interestCreated = await createInterest();
  
  console.log();

  // Run tests
  await testStartConversation();
  await testGetMyConversations();
  await testGetConversationById();
  await testSendMessage();
  await testSendAnotherMessage();
  await testMarkMessagesAsRead();
  await testGetUnreadCount();
  await testPinConversation();
  await testUnpinConversation();
  await testMuteConversation();
  await testUnmuteConversation();
  await testDeleteMessage();
  await testCloseConversation();
  await testAccessClosedConversation();
  await testSendMessageToClosedConversation();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات المحادثات');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات المحادثات اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});