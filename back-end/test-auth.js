// test-auth.js - اختبار شامل لخدمات المصادقة
require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios'); // npm install axios --save-dev
const { connectDB, disconnectDB } = require('./src/config/database');

const BASE_URL = 'http://localhost:5000/api/v1/auth';
let authToken = null;
let verificationToken = null;
let resetToken = null;

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}📘 ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️ ${msg}${colors.reset}`),
  test: (msg) => console.log(`${colors.cyan}🧪 ${msg}${colors.reset}`),
  divider: () => console.log(`${colors.cyan}${'='.repeat(70)}${colors.reset}`),
};

async function testAPI() {
  console.log();
  log.divider();
  log.test('بدء اختبار خدمات المصادقة (Auth)');
  log.divider();
  console.log();

  // ==================== 1. اختبار التسجيل ====================
  log.test('1. اختبار تسجيل مستخدم جديد');
  
  const uniqueEmail = `test${Date.now()}@example.com`;
  
  try {
    const registerRes = await axios.post(`${BASE_URL}/register`, {
      name: 'Test User',
      email: uniqueEmail,
      password: 'Password123!',
      phone: '0999123456',
      role: 'user',
    });
    
    if (registerRes.data.success) {
      log.success(`تم تسجيل المستخدم: ${uniqueEmail}`);
      log.success(`Token مستلم: ${registerRes.data.token.substring(0, 50)}...`);
      authToken = registerRes.data.token;
    } else {
      log.error('فشل التسجيل');
    }
  } catch (error) {
    log.error(`خطأ في التسجيل: ${error.response?.data?.message || error.message}`);
  }
  
  console.log();

  // ==================== 2. اختبار منع التسجيل المكرر ====================
  log.test('2. اختبار منع التسجيل بنفس البريد');
  
  try {
    await axios.post(`${BASE_URL}/register`, {
      name: 'Duplicate User',
      email: uniqueEmail,
      password: 'Password123!',
    });
    log.error('تم قبول بريد مكرر (خطأ)');
  } catch (error) {
    if (error.response?.status === 400) {
      log.success('تم رفض البريد المكرر بنجاح');
    } else {
      log.error(`خطأ غير متوقع: ${error.message}`);
    }
  }
  
  console.log();

  // ==================== 3. اختبار تسجيل الدخول ====================
  log.test('3. اختبار تسجيل الدخول');
  
  try {
    const loginRes = await axios.post(`${BASE_URL}/login`, {
      email: uniqueEmail,
      password: 'Password123!',
    });
    
    if (loginRes.data.success) {
      log.success('تسجيل الدخول ناجح');
      log.success(`المستخدم: ${loginRes.data.user.name}`);
      log.success(`الدور: ${loginRes.data.user.role}`);
      authToken = loginRes.data.token;
    }
  } catch (error) {
    log.error(`فشل تسجيل الدخول: ${error.response?.data?.message || error.message}`);
  }
  
  console.log();

  // ==================== 4. اختبار تسجيل الدخول بكلمة مرور خاطئة ====================
  log.test('4. اختبار تسجيل الدخول بكلمة مرور خاطئة');
  
  try {
    await axios.post(`${BASE_URL}/login`, {
      email: uniqueEmail,
      password: 'WrongPassword!',
    });
    log.error('تم قبول كلمة مرور خاطئة (خطأ)');
  } catch (error) {
    if (error.response?.status === 401) {
      log.success('تم رفض كلمة المرور الخاطئة بنجاح');
    } else {
      log.error(`خطأ غير متوقع: ${error.message}`);
    }
  }
  
  console.log();

  // ==================== 5. اختبار جلب الملف الشخصي ====================
  log.test('5. اختبار جلب الملف الشخصي (GET /me)');
  
  try {
    const meRes = await axios.get(`${BASE_URL}/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    
    if (meRes.data.success) {
      log.success('تم جلب الملف الشخصي بنجاح');
      log.success(`الاسم: ${meRes.data.data.name}`);
      log.success(`البريد: ${meRes.data.data.email}`);
      log.success(`رقم الهاتف: ${meRes.data.data.phone}`);
    }
  } catch (error) {
    log.error(`فشل جلب الملف الشخصي: ${error.response?.data?.message || error.message}`);
  }
  
  console.log();

  // ==================== 6. اختبار تحديث الملف الشخصي ====================
  log.test('6. اختبار تحديث الملف الشخصي (PUT /updateme)');
  
  try {
    const updateRes = await axios.put(`${BASE_URL}/updateme`, 
      {
        name: 'Updated Name',
        phone: '0987654321',
        bio: 'This is my bio',
      },
      {
        headers: { Authorization: `Bearer ${authToken}` },
      }
    );
    
    if (updateRes.data.success) {
      log.success('تم تحديث الملف الشخصي بنجاح');
      log.success(`الاسم الجديد: ${updateRes.data.data.name}`);
      log.success(`الهاتف الجديد: ${updateRes.data.data.phone}`);
    }
  } catch (error) {
    log.error(`فشل تحديث الملف الشخصي: ${error.response?.data?.message || error.message}`);
  }
  
  console.log();

  // ==================== 7. اختبار تغيير كلمة المرور ====================
  log.test('7. اختبار تغيير كلمة المرور');
  
  try {
    const changePassRes = await axios.put(`${BASE_URL}/changepassword`,
      {
        currentPassword: 'Password123!',
        newPassword: 'NewPassword789!',
      },
      {
        headers: { Authorization: `Bearer ${authToken}` },
      }
    );
    
    if (changePassRes.data.success) {
      log.success('تم تغيير كلمة المرور بنجاح');
      
      // اختبار تسجيل الدخول بكلمة المرور الجديدة
      const loginWithNewPass = await axios.post(`${BASE_URL}/login`, {
        email: uniqueEmail,
        password: 'NewPassword789!',
      });
      
      if (loginWithNewPass.data.success) {
        log.success('تسجيل الدخول بكلمة المرور الجديدة ناجح');
        authToken = loginWithNewPass.data.token;
      }
    }
  } catch (error) {
    log.error(`فشل تغيير كلمة المرور: ${error.response?.data?.message || error.message}`);
  }
  
  console.log();

  // ==================== 8. اختبار طلب إعادة تعيين كلمة المرور ====================
  log.test('8. اختبار طلب إعادة تعيين كلمة المرور');
  
  try {
    const forgotRes = await axios.post(`${BASE_URL}/forgot-password`, {
      email: uniqueEmail,
    });
    
    if (forgotRes.data.success) {
      log.success('تم طلب إعادة تعيين كلمة المرور بنجاح');
      if (forgotRes.data.resetToken) {
        resetToken = forgotRes.data.resetToken;
        log.info(`Reset Token: ${resetToken}`);
      }
    }
  } catch (error) {
    log.error(`فشل طلب إعادة التعيين: ${error.response?.data?.message || error.message}`);
  }
  
  console.log();

  // ==================== 9. اختبار الوصول بدون توكن ====================
  log.test('9. اختبار الوصول إلى مسار خاص بدون توكن');
  
  try {
    await axios.get(`${BASE_URL}/me`);
    log.error('تم الوصول إلى مسار خاص بدون توكن (خطأ)');
  } catch (error) {
    if (error.response?.status === 401) {
      log.success('تم رفض الوصول بدون توكن بنجاح');
    } else {
      log.error(`خطأ غير متوقع: ${error.message}`);
    }
  }
  
  console.log();

  // ==================== 10. اختبار تسجيل الخروج ====================
  log.test('10. اختبار تسجيل الخروج');
  
  try {
    const logoutRes = await axios.get(`${BASE_URL}/logout`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    
    if (logoutRes.data.success) {
      log.success('تم تسجيل الخروج بنجاح');
    }
  } catch (error) {
    log.error(`فشل تسجيل الخروج: ${error.response?.data?.message || error.message}`);
  }
  
  console.log();

  // ==================== النتائج النهائية ====================
  log.divider();
  log.test('نتائج اختبارات Auth');
  log.divider();
  console.log();
  log.success('✅ تم الانتهاء من اختبار جميع خدمات المصادقة!');
  console.log();
}

// تشغيل الاختبار
async function run() {
  try {
    // تأكد من أن الخادم يعمل أولاً
    console.log();
    log.warning('تأكد من تشغيل الخادم أولاً: npm run dev');
    log.warning('سيبدأ الاختبار خلال 3 ثوان...');
    console.log();
    
    setTimeout(async () => {
      await testAPI();
      process.exit(0);
    }, 3000);
  } catch (error) {
    console.error('خطأ:', error);
    process.exit(1);
  }
}

run();