// test-full-api.js - اختبار شامل لجميع ميزات النظام
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Configuration
const BASE_URL = 'http://localhost:5000/api/v1';
let authToken = null;
let testUserId = null;
let testPropertyId = null;
let testInterestId = null;
let testConversationId = null;
let testReviewId = null;
let testCityId = null;

// Colors for console output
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
  warning: (msg) => console.log(`${colors.yellow}⚠️ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}📘 ${msg}${colors.reset}`),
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

// ==================== 1. TEST AUTHENTICATION ====================

async function testAuth() {
  log.divider();
  log.test('📋 1. اختبار المصادقة (Authentication)');
  log.divider();

  const uniqueEmail = `test${Date.now()}@example.com`;

  // 1.1 Register
  log.subDivider();
  log.test('1.1 تسجيل مستخدم جديد');
  try {
    const res = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Test User',
      email: uniqueEmail,
      password: 'Password123!',
      phone: '0999123456',
      role: 'user',
    });
    
    assert(res.data.success === true, 'تسجيل مستخدم جديد', 'success: true', res.data.success);
    assert(res.data.token !== undefined, 'استلام JWT Token', 'token موجود', res.data.token ? 'موجود' : 'غير موجود');
    
    authToken = res.data.token;
    testUserId = res.data.user.id;
    log.info(`   User ID: ${testUserId}`);
    log.info(`   Email: ${uniqueEmail}`);
  } catch (error) {
    assert(false, 'تسجيل مستخدم جديد', 'success', error.response?.data?.message || error.message);
  }

  // 1.2 Duplicate Registration (should fail)
  log.subDivider();
  log.test('1.2 منع التسجيل المكرر');
  try {
    await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Duplicate User',
      email: uniqueEmail,
      password: 'Password123!',
    });
    assert(false, 'منع التسجيل المكرر', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'منع التسجيل المكرر', '400', error.response?.status);
  }

  // 1.3 Login
  log.subDivider();
  log.test('1.3 تسجيل الدخول');
  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: uniqueEmail,
      password: 'Password123!',
    });
    
    assert(res.data.success === true, 'تسجيل الدخول', 'success: true', res.data.success);
    assert(res.data.token !== undefined, 'استلام JWT Token', 'token موجود', res.data.token ? 'موجود' : 'غير موجود');
    authToken = res.data.token;
  } catch (error) {
    assert(false, 'تسجيل الدخول', 'success', error.response?.data?.message || error.message);
  }

  // 1.4 Invalid Login
  log.subDivider();
  log.test('1.4 تسجيل دخول بكلمة مرور خاطئة');
  try {
    await axios.post(`${BASE_URL}/auth/login`, {
      email: uniqueEmail,
      password: 'WrongPassword!',
    });
    assert(false, 'رفض كلمة مرور خاطئة', '401 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 401, 'رفض كلمة مرور خاطئة', '401', error.response?.status);
  }

  // 1.5 Get Current User (Me)
  log.subDivider();
  log.test('1.5 جلب بيانات المستخدم الحالي');
  try {
    const res = await axios.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    
    assert(res.data.success === true, 'جلب بيانات المستخدم', 'success: true', res.data.success);
    assert(res.data.data.email === uniqueEmail, 'البريد الإلكتروني صحيح', uniqueEmail, res.data.data.email);
  } catch (error) {
    assert(false, 'جلب بيانات المستخدم', 'success', error.response?.data?.message || error.message);
  }

  // 1.6 Update Profile
  log.subDivider();
  log.test('1.6 تحديث الملف الشخصي');
  try {
    const res = await axios.put(`${BASE_URL}/auth/me`, 
      { name: 'Updated Name', phone: '0987654321' },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    
    assert(res.data.success === true, 'تحديث الملف الشخصي', 'success: true', res.data.success);
    assert(res.data.data.name === 'Updated Name', 'الاسم تم تحديثه', 'Updated Name', res.data.data.name);
  } catch (error) {
    assert(false, 'تحديث الملف الشخصي', 'success', error.response?.data?.message || error.message);
  }

  // 1.7 Change Password
  log.subDivider();
  log.test('1.7 تغيير كلمة المرور');
  try {
    const res = await axios.put(`${BASE_URL}/auth/change-password`,
      { currentPassword: 'Password123!', newPassword: 'NewPassword789!' },
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    
    assert(res.data.success === true, 'تغيير كلمة المرور', 'success: true', res.data.success);
    
    // Test login with new password
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: uniqueEmail,
      password: 'NewPassword789!',
    });
    assert(loginRes.data.success === true, 'تسجيل دخول بكلمة مرور جديدة', 'success: true', loginRes.data.success);
    authToken = loginRes.data.token;
  } catch (error) {
    assert(false, 'تغيير كلمة المرور', 'success', error.response?.data?.message || error.message);
  }

  // 1.8 Logout
  log.subDivider();
  log.test('1.8 تسجيل الخروج');
  try {
    const res = await axios.get(`${BASE_URL}/auth/logout`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert(res.data.success === true, 'تسجيل الخروج', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'تسجيل الخروج', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 2. TEST CITIES ====================

async function testCities() {
  log.divider();
  log.test('📋 2. اختبار المدن (Cities)');
  log.divider();

  // 2.1 Get all cities
  log.subDivider();
  log.test('2.1 جلب جميع المدن');
  try {
    const res = await axios.get(`${BASE_URL}/cities`);
    assert(res.data.success === true, 'جلب المدن', 'success: true', res.data.success);
    assert(res.data.data.length > 0, 'وجود مدن في النظام', '> 0', res.data.data.length);
    log.info(`   عدد المدن: ${res.data.data.length}`);
    
    if (res.data.data.length > 0) {
      testCityId = res.data.data[0].id;
    }
  } catch (error) {
    assert(false, 'جلب المدن', 'success', error.response?.data?.message || error.message);
  }

  // 2.2 Get city by ID
  if (testCityId) {
    log.subDivider();
    log.test('2.2 جلب مدينة بالـ ID');
    try {
      const res = await axios.get(`${BASE_URL}/cities/${testCityId}`);
      assert(res.data.success === true, 'جلب مدينة بالـ ID', 'success: true', res.data.success);
    } catch (error) {
      assert(false, 'جلب مدينة بالـ ID', 'success', error.response?.data?.message || error.message);
    }
  }

  // 2.3 Get city areas
  if (testCityId) {
    log.subDivider();
    log.test('2.3 جلب مناطق المدينة');
    try {
      const res = await axios.get(`${BASE_URL}/cities/${testCityId}/areas`);
      assert(res.data.success === true, 'جلب مناطق المدينة', 'success: true', res.data.success);
    } catch (error) {
      assert(false, 'جلب مناطق المدينة', 'success', error.response?.data?.message || error.message);
    }
  }

  // 2.4 Get top cities
  log.subDivider();
  log.test('2.4 جلب أفضل المدن');
  try {
    const res = await axios.get(`${BASE_URL}/cities/top`);
    assert(res.data.success === true, 'جلب أفضل المدن', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'جلب أفضل المدن', 'success', error.response?.data?.message || error.message);
  }

  // 2.5 Get featured cities
  log.subDivider();
  log.test('2.5 جلب المدن المميزة');
  try {
    const res = await axios.get(`${BASE_URL}/cities/featured`);
    assert(res.data.success === true, 'جلب المدن المميزة', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'جلب المدن المميزة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 3. TEST PROPERTIES ====================

async function testProperties() {
  log.divider();
  log.test('📋 3. اختبار العقارات (Properties)');
  log.divider();

  // First, get a new token for the test user
  const uniqueEmail = `prop${Date.now()}@example.com`;
  let token = null;

  try {
    const registerRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Property Owner',
      email: uniqueEmail,
      password: 'Password123!',
      phone: '0999123456',
      role: 'owner',
    });
    token = registerRes.data.token;
  } catch (error) {
    log.error('Failed to create test user for properties');
    return;
  }

  // 3.1 Create property
  log.subDivider();
  log.test('3.1 إنشاء عقار جديد');
  try {
    const res = await axios.post(`${BASE_URL}/properties`,
      {
        title: 'شقة فاخرة للبيع',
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
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    assert(res.data.success === true, 'إنشاء عقار', 'success: true', res.data.success);
    assert(res.data.data.status === 'draft', 'حالة العقار draft', 'draft', res.data.data.status);
    
    testPropertyId = res.data.data.id;
    log.info(`   Property ID: ${testPropertyId}`);
  } catch (error) {
    assert(false, 'إنشاء عقار', 'success', error.response?.data?.message || error.message);
  }

  // 3.2 Get all properties
  log.subDivider();
  log.test('3.2 جلب جميع العقارات');
  try {
    const res = await axios.get(`${BASE_URL}/properties`);
    assert(res.data.success === true, 'جلب العقارات', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'جلب العقارات', 'success', error.response?.data?.message || error.message);
  }

  // 3.3 Get property by ID
  if (testPropertyId) {
    log.subDivider();
    log.test('3.3 جلب عقار بالـ ID');
    try {
      const res = await axios.get(`${BASE_URL}/properties/${testPropertyId}`);
      assert(res.data.success === true, 'جلب عقار بالـ ID', 'success: true', res.data.success);
      assert(res.data.data.title === 'شقة فاخرة للبيع', 'عنوان العقار صحيح', 'شقة فاخرة للبيع', res.data.data.title);
    } catch (error) {
      assert(false, 'جلب عقار بالـ ID', 'success', error.response?.data?.message || error.message);
    }
  }

  // 3.4 Update property
  if (testPropertyId) {
    log.subDivider();
    log.test('3.4 تحديث عقار');
    try {
      const res = await axios.put(`${BASE_URL}/properties/${testPropertyId}`,
        { price: 230000, description: 'سعر مخفض' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      assert(res.data.success === true, 'تحديث عقار', 'success: true', res.data.success);
      assert(res.data.data.price === 230000, 'السعر تم تحديثه', 230000, res.data.data.price);
    } catch (error) {
      assert(false, 'تحديث عقار', 'success', error.response?.data?.message || error.message);
    }
  }

  // 3.5 Publish property
  if (testPropertyId) {
    log.subDivider();
    log.test('3.5 نشر عقار');
    try {
      const res = await axios.put(`${BASE_URL}/properties/${testPropertyId}/publish`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      assert(res.data.success === true, 'نشر عقار', 'success: true', res.data.success);
      assert(res.data.data.status === 'published', 'حالة العقار published', 'published', res.data.data.status);
    } catch (error) {
      assert(false, 'نشر عقار', 'success', error.response?.data?.message || error.message);
    }
  }

  // 3.6 Search properties
  log.subDivider();
  log.test('3.6 بحث في العقارات');
  try {
    const res = await axios.get(`${BASE_URL}/properties?city=دمشق&minPrice=100000&maxPrice=300000`);
    assert(res.data.success === true, 'بحث في العقارات', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'بحث في العقارات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 4. TEST INTERESTS ====================

async function testInterests() {
  log.divider();
  log.test('📋 4. اختبار طلبات الاهتمام (Interests)');
  log.divider();

  // Create buyer user
  const buyerEmail = `buyer${Date.now()}@example.com`;
  let buyerToken = null;

  try {
    const registerRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Buyer User',
      email: buyerEmail,
      password: 'Password123!',
      phone: '0999123456',
      role: 'user',
    });
    buyerToken = registerRes.data.token;
  } catch (error) {
    log.error('Failed to create buyer user');
    return;
  }

  // 4.1 Create interest
  if (testPropertyId) {
    log.subDivider();
    log.test('4.1 إنشاء طلب اهتمام');
    try {
      const res = await axios.post(`${BASE_URL}/interests`,
        { propertyId: testPropertyId, message: 'أود معاينة هذا العقار', proposedPrice: 220000 },
        { headers: { Authorization: `Bearer ${buyerToken}` } }
      );
      
      assert(res.data.success === true, 'إنشاء طلب اهتمام', 'success: true', res.data.success);
      testInterestId = res.data.data.id;
      log.info(`   Interest ID: ${testInterestId}`);
    } catch (error) {
      assert(false, 'إنشاء طلب اهتمام', 'success', error.response?.data?.message || error.message);
    }
  }

  // 4.2 Get my interests
  log.subDivider();
  log.test('4.2 جلب طلبات الاهتمام الخاصة بي');
  try {
    const res = await axios.get(`${BASE_URL}/interests/my`, {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    assert(res.data.success === true, 'جلب طلبات الاهتمام', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'جلب طلبات الاهتمام', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 5. TEST NOTIFICATIONS ====================

async function testNotifications() {
  log.divider();
  log.test('📋 5. اختبار الإشعارات (Notifications)');
  log.divider();

  const userEmail = `notify${Date.now()}@example.com`;
  let userToken = null;

  try {
    const registerRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Notification User',
      email: userEmail,
      password: 'Password123!',
      phone: '0999123456',
    });
    userToken = registerRes.data.token;
  } catch (error) {
    log.error('Failed to create test user for notifications');
    return;
  }

  // 5.1 Get notifications
  log.subDivider();
  log.test('5.1 جلب الإشعارات');
  try {
    const res = await axios.get(`${BASE_URL}/notifications`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.data.success === true, 'جلب الإشعارات', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'جلب الإشعارات', 'success', error.response?.data?.message || error.message);
  }

  // 5.2 Get unread count
  log.subDivider();
  log.test('5.2 جلب عدد الإشعارات غير المقروءة');
  try {
    const res = await axios.get(`${BASE_URL}/notifications/unread/count`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.data.success === true, 'جلب عدد الإشعارات غير المقروءة', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'جلب عدد الإشعارات غير المقروءة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. TEST FAVORITES ====================

async function testFavorites() {
  log.divider();
  log.test('📋 6. اختبار المفضلة (Favorites)');
  log.divider();

  const userEmail = `fav${Date.now()}@example.com`;
  let userToken = null;

  try {
    const registerRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Favorite User',
      email: userEmail,
      password: 'Password123!',
      phone: '0999123456',
    });
    userToken = registerRes.data.token;
  } catch (error) {
    log.error('Failed to create test user for favorites');
    return;
  }

  // 6.1 Add to favorites
  if (testPropertyId) {
    log.subDivider();
    log.test('6.1 إضافة إلى المفضلة');
    try {
      const res = await axios.post(`${BASE_URL}/favorites/${testPropertyId}`,
        {},
        { headers: { Authorization: `Bearer ${userToken}` } }
      );
      assert(res.data.success === true, 'إضافة إلى المفضلة', 'success: true', res.data.success);
    } catch (error) {
      assert(false, 'إضافة إلى المفضلة', 'success', error.response?.data?.message || error.message);
    }
  }

  // 6.2 Get favorites
  log.subDivider();
  log.test('6.2 جلب المفضلة');
  try {
    const res = await axios.get(`${BASE_URL}/favorites`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.data.success === true, 'جلب المفضلة', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'جلب المفضلة', 'success', error.response?.data?.message || error.message);
  }

  // 6.3 Remove from favorites
  if (testPropertyId) {
    log.subDivider();
    log.test('6.3 إزالة من المفضلة');
    try {
      const res = await axios.delete(`${BASE_URL}/favorites/${testPropertyId}`,
        { headers: { Authorization: `Bearer ${userToken}` } }
      );
      assert(res.data.success === true, 'إزالة من المفضلة', 'success: true', res.data.success);
    } catch (error) {
      assert(false, 'إزالة من المفضلة', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 7. TEST SEARCH ====================

async function testSearch() {
  log.divider();
  log.test('📋 7. اختبار البحث (Search)');
  log.divider();

  // 7.1 Search properties
  log.subDivider();
  log.test('7.1 بحث في العقارات');
  try {
    const res = await axios.get(`${BASE_URL}/search/properties?city=دمشق&type=sale`);
    assert(res.data.success === true, 'بحث في العقارات', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'بحث في العقارات', 'success', error.response?.data?.message || error.message);
  }

  // 7.2 Get suggestions
  log.subDivider();
  log.test('7.2 اقتراحات البحث');
  try {
    const res = await axios.get(`${BASE_URL}/search/suggestions?q=شقة`);
    assert(res.data.success === true, 'اقتراحات البحث', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'اقتراحات البحث', 'success', error.response?.data?.message || error.message);
  }

  // 7.3 Get filter options
  log.subDivider();
  log.test('7.3 خيارات الفلترة');
  try {
    const res = await axios.get(`${BASE_URL}/search/filters/options`);
    assert(res.data.success === true, 'خيارات الفلترة', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'خيارات الفلترة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. TEST CONTACT ====================

async function testContact() {
  log.divider();
  log.test('📋 8. اختبار نموذج الاتصال (Contact)');
  log.divider();

  // 8.1 Submit contact form
  log.subDivider();
  log.test('8.1 إرسال رسالة اتصال');
  try {
    const res = await axios.post(`${BASE_URL}/contact`, {
      name: 'Test User',
      email: 'test@example.com',
      subject: 'استفسار عن عقار',
      message: 'أود الاستفسار عن عقاركم',
      phone: '0999123456',
    });
    assert(res.data.success === true, 'إرسال رسالة اتصال', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'إرسال رسالة اتصال', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 9. TEST CATEGORIES ====================

async function testCategories() {
  log.divider();
  log.test('📋 9. اختبار الفئات (Categories)');
  log.divider();

  // 9.1 Get categories
  log.subDivider();
  log.test('9.1 جلب الفئات');
  try {
    const res = await axios.get(`${BASE_URL}/categories`);
    assert(res.data.success === true, 'جلب الفئات', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'جلب الفئات', 'success', error.response?.data?.message || error.message);
  }

  // 9.2 Get category stats
  log.subDivider();
  log.test('9.2 إحصائيات الفئات');
  try {
    const res = await axios.get(`${BASE_URL}/categories/stats`);
    assert(res.data.success === true, 'إحصائيات الفئات', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'إحصائيات الفئات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 10. TEST REVIEWS ====================

async function testReviews() {
  log.divider();
  log.test('📋 10. اختبار التقييمات (Reviews)');
  log.divider();

  // Create a buyer user for review
  const buyerEmail = `reviewer${Date.now()}@example.com`;
  let buyerToken = null;

  try {
    const registerRes = await axios.post(`${BASE_URL}/auth/register`, {
      name: 'Reviewer User',
      email: buyerEmail,
      password: 'Password123!',
      phone: '0999123456',
    });
    buyerToken = registerRes.data.token;
  } catch (error) {
    log.error('Failed to create reviewer user');
    return;
  }

  // 10.1 Create review
  if (testPropertyId) {
    log.subDivider();
    log.test('10.1 إنشاء تقييم');
    try {
      const res = await axios.post(`${BASE_URL}/reviews`,
        { propertyId: testPropertyId, rating: 5, comment: 'عقار رائع جداً' },
        { headers: { Authorization: `Bearer ${buyerToken}` } }
      );
      assert(res.data.success === true, 'إنشاء تقييم', 'success: true', res.data.success);
      testReviewId = res.data.data?.id;
    } catch (error) {
      assert(false, 'إنشاء تقييم', 'success', error.response?.data?.message || error.message);
    }
  }

  // 10.2 Get property reviews
  if (testPropertyId) {
    log.subDivider();
    log.test('10.2 جلب تقييمات العقار');
    try {
      const res = await axios.get(`${BASE_URL}/reviews/property/${testPropertyId}`);
      assert(res.data.success === true, 'جلب تقييمات العقار', 'success: true', res.data.success);
    } catch (error) {
      assert(false, 'جلب تقييمات العقار', 'success', error.response?.data?.message || error.message);
    }
  }
}

// ==================== 11. TEST HEALTH CHECK ====================

async function testHealthCheck() {
  log.divider();
  log.test('📋 11. اختبار صحة الخادم (Health Check)');
  log.divider();

  try {
    const res = await axios.get('http://localhost:5000/health');
    assert(res.data.status === 'success', 'فحص صحة الخادم', 'success', res.data.status);
  } catch (error) {
    assert(false, 'فحص صحة الخادم', 'success', error.message);
  }

  try {
    const res = await axios.get('http://localhost:5000/');
    assert(res.data.status === 'success', 'الصفحة الرئيسية', 'success', res.data.status);
  } catch (error) {
    assert(false, 'الصفحة الرئيسية', 'success', error.message);
  }
}

// ==================== RUN ALL TESTS ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء الاختبار الشامل لجميع ميزات النظام');
  log.divider();
  console.log();

  // Check if server is running
  try {
    await axios.get('http://localhost:5000/health');
    log.success('✅ الخادم يعمل بشكل صحيح');
  } catch (error) {
    log.error('❌ الخادم لا يعمل. يرجى تشغيل: npm run dev');
    console.log();
    process.exit(1);
  }

  console.log();
  await testHealthCheck();
  await testAuth();
  await testCities();
  await testProperties();
  await testInterests();
  await testNotifications();
  await testFavorites();
  await testSearch();
  await testContact();
  await testCategories();
  await testReviews();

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
    log.success(`🎉 جميع الاختبارات اجتازت بنجاح! النظام يعمل بشكل ممتاز.`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});