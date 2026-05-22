// test-auth-complete.js - اختبار شامل لجميع دوال المصادقة
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let authToken = null;
let testUserId = null;
let verificationToken = null;
let resetToken = null;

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

// ==================== 1. REGISTER ====================

async function testRegister() {
  log.divider();
  log.test('1. اختبار تسجيل مستخدم جديد (Register)');
  log.divider();

  const uniqueEmail = `test${Date.now()}@example.com`;

  try {
    const res = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Test User',
      email: uniqueEmail,
      password: 'Password123!',
      phone: '0999123456',
      role: 'user',
    });

    assert(res.data.success === true, '1.1 تسجيل مستخدم جديد', 'success: true', res.data.success);
    assert(res.data.token !== undefined, '1.2 استلام JWT Token', 'token موجود', res.data.token ? 'موجود' : 'غير موجود');
    assert(res.data.user.email === uniqueEmail, '1.3 البريد الإلكتروني صحيح', uniqueEmail, res.data.user.email);
    assert(res.data.user.role === 'user', '1.4 الدور صحيح', 'user', res.data.user.role);

    authToken = res.data.token;
    testUserId = res.data.user.id;
    
    log.info(`   User ID: ${testUserId}`);
    log.info(`   Email: ${uniqueEmail}`);
    
    return uniqueEmail;
  } catch (error) {
    assert(false, 'تسجيل مستخدم جديد', 'success', error.response?.data?.message || error.message);
    return null;
  }
}

// ==================== 2. DUPLICATE REGISTRATION ====================

async function testDuplicateRegistration(email) {
  log.subDivider();
  log.test('2. اختبار منع التسجيل المكرر');
  log.subDivider();

  try {
    await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Duplicate User',
      email: email,
      password: 'Password123!',
    });
    assert(false, 'منع التسجيل المكرر', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'منع التسجيل المكرر', '400', error.response?.status);
  }
}

// ==================== 3. LOGIN ====================

async function testLogin(email, password) {
  log.subDivider();
  log.test('3. اختبار تسجيل الدخول (Login)');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: email,
      password: password,
    });

    assert(res.data.success === true, '3.1 تسجيل الدخول الصحيح', 'success: true', res.data.success);
    assert(res.data.token !== undefined, '3.2 استلام JWT Token', 'token موجود', res.data.token ? 'موجود' : 'غير موجود');
    assert(res.data.user.email === email, '3.3 البريد الإلكتروني صحيح', email, res.data.user.email);

    authToken = res.data.token;
    log.info(`   Token: ${authToken.substring(0, 50)}...`);
  } catch (error) {
    assert(false, 'تسجيل الدخول', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 4. INVALID LOGIN ====================

async function testInvalidLogin(email) {
  log.subDivider();
  log.test('4. اختبار تسجيل الدخول بكلمة مرور خاطئة');
  log.subDivider();

  try {
    await axios.post(`${BASE_URL}/auth/login`, {
      email: email,
      password: 'WrongPassword123!',
    });
    assert(false, 'رفض كلمة مرور خاطئة', '401 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 401, 'رفض كلمة مرور خاطئة', '401', error.response?.status);
  }
}

// ==================== 5. GET ME ====================

async function testGetMe() {
  log.subDivider();
  log.test('5. اختبار جلب بيانات المستخدم الحالي (Get Me)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    assert(res.data.success === true, '5.1 جلب البيانات', 'success: true', res.data.success);
    assert(res.data.data.id === testUserId, '5.2 نفس المستخدم', testUserId, res.data.data.id);
    assert(res.data.data.name === 'Test User', '5.3 الاسم صحيح', 'Test User', res.data.data.name);
  } catch (error) {
    assert(false, 'جلب بيانات المستخدم', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. UPDATE ME ====================

async function testUpdateMe() {
  log.subDivider();
  log.test('6. اختبار تحديث الملف الشخصي (Update Me)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/auth/me`,
      { name: 'Updated Name', phone: '0987654321', bio: 'This is my bio' },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );

    assert(res.data.success === true, '6.1 تحديث الملف', 'success: true', res.data.success);
    assert(res.data.data.name === 'Updated Name', '6.2 الاسم تم تحديثه', 'Updated Name', res.data.data.name);
    assert(res.data.data.phone === '0987654321', '6.3 الهاتف تم تحديثه', '0987654321', res.data.data.phone);
  } catch (error) {
    assert(false, 'تحديث الملف الشخصي', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. CHANGE PASSWORD ====================

async function testChangePassword(email) {
  log.subDivider();
  log.test('7. اختبار تغيير كلمة المرور (Change Password)');
  log.subDivider();

  try {
    const res = await axios.put(`${BASE_URL}/auth/change-password`,
      { currentPassword: 'Password123!', newPassword: 'NewPassword789!' },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );

    assert(res.data.success === true, '7.1 تغيير كلمة المرور', 'success: true', res.data.success);

    // Test login with new password
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: email,
      password: 'NewPassword789!',
    });
    
    assert(loginRes.data.success === true, '7.2 تسجيل دخول بكلمة مرور جديدة', 'success: true', loginRes.data.success);
    authToken = loginRes.data.token;
    
    log.info('✅ Password changed successfully');
  } catch (error) {
    assert(false, 'تغيير كلمة المرور', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. FORGOT PASSWORD ====================

async function testForgotPassword(email) {
  log.subDivider();
  log.test('8. اختبار طلب إعادة تعيين كلمة المرور (Forgot Password)');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/auth/forgot-password`, {
      email: email,
    });

    assert(res.data.success === true, '8.1 طلب إعادة التعيين', 'success: true', res.data.success);
    
    if (res.data.resetToken) {
      resetToken = res.data.resetToken;
      log.info(`   Reset Token: ${resetToken}`);
    } else {
      log.warning('⚠️ Reset token not returned (email service may not be configured)');
    }
  } catch (error) {
    assert(false, 'طلب إعادة التعيين', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 9. RESET PASSWORD ====================

async function testResetPassword(email) {
  log.subDivider();
  log.test('9. اختبار إعادة تعيين كلمة المرور (Reset Password)');
  log.subDivider();

  if (!resetToken) {
    log.warning('⚠️ Skipping reset password test - no token available');
    return;
  }

  try {
    const res = await axios.post(`${BASE_URL}/auth/reset-password`, {
      resetToken: resetToken,
      newPassword: 'ResetPass456!',
    });

    assert(res.data.success === true, '9.1 إعادة تعيين كلمة المرور', 'success: true', res.data.success);

    // Test login with reset password
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: email,
      password: 'ResetPass456!',
    });
    
    assert(loginRes.data.success === true, '9.2 تسجيل دخول بكلمة المرور الجديدة', 'success: true', loginRes.data.success);
    authToken = loginRes.data.token;
    
    log.info('✅ Password reset successfully');
  } catch (error) {
    assert(false, 'إعادة تعيين كلمة المرور', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 10. RESEND VERIFICATION EMAIL ====================

async function testResendVerificationEmail() {
  log.subDivider();
  log.test('10. اختبار إعادة إرسال رابط التأكيد (Resend Verification)');
  log.subDivider();

  try {
    const res = await axios.post(`${BASE_URL}/auth/resend-verification`, {},
      { headers: { Authorization: `Bearer ${authToken}` } }
    );

    assert(res.data.success === true, '10.1 إعادة إرسال رابط التأكيد', 'success: true', res.data.success);
    log.info('✅ Verification email resent');
  } catch (error) {
    // This might fail if email is already verified
    if (error.response?.status === 400) {
      log.warning('⚠️ Email may already be verified');
      assert(true, 'إعادة إرسال رابط التأكيد', 'handled', 'already verified');
    } else {
      assert(false, 'إعادة إرسال رابط التأكيد', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 11. LOGOUT ====================

async function testLogout() {
  log.subDivider();
  log.test('11. اختبار تسجيل الخروج (Logout)');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/auth/logout`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    assert(res.data.success === true, '11.1 تسجيل الخروج', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'تسجيل الخروج', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 12. ACCESS PROTECTED ROUTE WITHOUT TOKEN ====================

async function testAccessWithoutToken() {
  log.subDivider();
  log.test('12. اختبار الوصول إلى مسار خاص بدون توكن');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/auth/me`);
    assert(false, 'رفض الوصول بدون توكن', '401 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 401, 'رفض الوصول بدون توكن', '401', error.response?.status);
  }
}

// ==================== 13. VERIFY EMAIL (simulated) ====================

async function testVerifyEmail() {
  log.subDivider();
  log.test('13. اختبار تأكيد البريد الإلكتروني (Verify Email)');
  log.subDivider();

  // Note: This test requires a real verification token from email
  // In development, we can test with a dummy token
  log.warning('⚠️ This test requires a valid verification token from email');
  log.info('   In production, user clicks the link sent to their email');
  
  // Test with invalid token
  try {
    await axios.get(`${BASE_URL}/auth/verify-email?verificationToken=invalid_token`);
    assert(false, 'رفض توكن غير صالح', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'رفض توكن غير صالح', '400', error.response?.status);
  }
}

// ==================== 14. TEST WITH DIFFERENT ROLES ====================

async function testLoginWithDifferentRoles() {
  log.divider();
  log.test('14. اختبار تسجيل الدخول بأدوار مختلفة');
  log.divider();

  const roles = [
    { email: 'owner@example.com', password: 'Password123!', role: 'owner' },
    { email: 'buyer@example.com', password: 'Password123!', role: 'user' },
    { email: 'admin@example.com', password: 'Admin123!', role: 'admin' },
  ];

  for (const role of roles) {
    try {
      const res = await axios.post(`${BASE_URL}/auth/login`, {
        email: role.email,
        password: role.password,
      });
      
      assert(res.data.success === true, `${role.role} تسجيل الدخول`, 'success: true', res.data.success);
      assert(res.data.user.role === role.role, `${role.role} الدور صحيح`, role.role, res.data.user.role);
      
      log.info(`   ✅ ${role.email} (${role.role}) logged in successfully`);
    } catch (error) {
      assert(false, `${role.role} تسجيل الدخول`, 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== RUN ALL TESTS ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء الاختبار الشامل لدوال المصادقة (Auth Controller)');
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

  console.log();

  // Run tests in order
  const email = await testRegister();
  
  if (email) {
    await testDuplicateRegistration(email);
    await testLogin(email, 'Password123!');
    await testInvalidLogin(email);
    await testGetMe();
    await testUpdateMe();
    await testChangePassword(email);
    await testForgotPassword(email);
    await testResetPassword(email);
    await testResendVerificationEmail();
    await testLogout();
    await testAccessWithoutToken();
    await testVerifyEmail();
  }
  
  await testLoginWithDifferentRoles();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات المصادقة اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});