// test-search.js - اختبار شامل لجميع دوال البحث (Search Controller)
const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/v1';
let userToken = null;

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

async function loginUser() {
  log.divider();
  log.test('🔐 1. تسجيل الدخول');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'buyer@example.com',
      password: 'Password123!',
    });
    
    if (res.data.success) {
      userToken = res.data.token;
      log.success(`✅ تم تسجيل الدخول: ${res.data.user.name}`);
      return true;
    }
  } catch (error) {
    log.error(`❌ فشل تسجيل الدخول: ${error.message}`);
    return false;
  }
}

// ==================== 2. اختبار البحث الأساسي ====================

async function testSearchProperties() {
  log.divider();
  log.test('2. اختبار البحث عن عقارات (GET /search/properties)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/search/properties?city=دمشق&type=sale`);
    
    assert(res.data.success === true, '2.1 البحث عن عقارات', 'success: true', res.data.success);
    assert(Array.isArray(res.data.data), '2.2 البيانات مصفوفة', 'array', typeof res.data.data);
    
    log.info(`   📋 عدد النتائج: ${res.data.count || res.data.data.length}`);
    log.info(`   📊 إجمالي النتائج: ${res.data.total || 0}`);
    
    if (res.data.pagination) {
      log.info(`   📄 الصفحة: ${res.data.pagination.currentPage || 1}`);
    }
  } catch (error) {
    assert(false, 'البحث عن عقارات', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 3. اختبار البحث مع فلترة متقدمة ====================

async function testSearchWithFilters() {
  log.subDivider();
  log.test('3. اختبار البحث مع فلترة متقدمة');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/search/properties?city=دمشق&type=sale&minPrice=100000&maxPrice=500000&rooms=3`);
    
    assert(res.data.success === true, '3.1 بحث مع فلترة', 'success: true', res.data.success);
    log.info(`   📋 عدد النتائج بعد الفلترة: ${res.data.count || 0}`);
  } catch (error) {
    assert(false, 'بحث مع فلترة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 4. اختبار البحث مع ترتيب ====================

async function testSearchWithSorting() {
  log.subDivider();
  log.test('4. اختبار البحث مع ترتيب');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/search/properties?sortBy=price_asc&limit=5`);
    
    assert(res.data.success === true, '4.1 بحث مع ترتيب', 'success: true', res.data.success);
    log.info(`   📋 ترتيب تصاعدي حسب السعر`);
  } catch (error) {
    assert(false, 'بحث مع ترتيب', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 5. اختبار البحث النصي ====================

async function testTextSearch() {
  log.subDivider();
  log.test('5. اختبار البحث النصي');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/search/properties?search=شقة`);
    
    assert(res.data.success === true, '5.1 بحث نصي', 'success: true', res.data.success);
    log.info(`   📋 نتائج البحث عن "شقة": ${res.data.count || 0}`);
  } catch (error) {
    assert(false, 'بحث نصي', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 6. اختبار Pagination ====================

async function testSearchWithPagination() {
  log.subDivider();
  log.test('6. اختبار Pagination');
  log.subDivider();

  try {
    const res = await axios.get(`${BASE_URL}/search/properties?page=1&limit=5`);
    
    assert(res.data.success === true, '6.1 Pagination', 'success: true', res.data.success);
    
    if (res.data.pagination) {
      log.info(`   📄 الصفحة الحالية: ${res.data.pagination.currentPage || 1}`);
      log.info(`   📄 إجمالي الصفحات: ${res.data.pagination.totalPages || 1}`);
      log.info(`   ⏩ هل يوجد下一页: ${res.data.pagination.hasNext || false}`);
    }
  } catch (error) {
    assert(false, 'Pagination', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 7. اختبار اقتراحات البحث ====================

async function testGetSuggestions() {
  log.divider();
  log.test('7. اختبار اقتراحات البحث (GET /search/suggestions)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/search/suggestions?q=شقة&limit=5`);
    
    assert(res.data.success === true, '7.1 اقتراحات البحث', 'success: true', res.data.success);
    
    log.info(`   📋 عدد الاقتراحات: ${res.data.data?.properties?.length || res.data.total || 0}`);
    
    if (res.data.data?.properties?.length > 0) {
      log.info(`   📝 أول اقتراح: ${res.data.data.properties[0].name}`);
    }
  } catch (error) {
    assert(false, 'اقتراحات البحث', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 8. اختبار اقتراحات بدون كلمة بحث ====================

async function testGetSuggestionsWithoutQuery() {
  log.subDivider();
  log.test('8. اختبار اقتراحات بدون كلمة بحث (يفشل)');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/search/suggestions`);
    assert(false, 'رفض بدون كلمة بحث', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'رفض بدون كلمة بحث', '400', error.response?.status);
  }
}

// ==================== 9. اختبار عقارات مشابهة ====================

async function testGetSimilarProperties() {
  log.divider();
  log.test('9. اختبار عقارات مشابهة (GET /search/similar/:propertyId)');
  log.divider();

  try {
    // First get a property ID
    const propsRes = await axios.get(`${BASE_URL}/properties?limit=1`);
    const propertyId = propsRes.data.data[0]?.id;
    
    if (!propertyId) {
      log.warning('⚠️ لا يوجد عقار للاختبار');
      return;
    }
    
    const res = await axios.get(`${BASE_URL}/search/similar/${propertyId}?limit=5`);
    
    assert(res.data.success === true, '9.1 عقارات مشابهة', 'success: true', res.data.success);
    log.info(`   📋 عدد العقارات المشابهة: ${res.data.count || 0}`);
  } catch (error) {
    assert(false, 'عقارات مشابهة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 10. اختبار خيارات الفلترة ====================

async function testGetFilterOptions() {
  log.divider();
  log.test('10. اختبار خيارات الفلترة (GET /search/filters/options)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/search/filters/options`);
    
    assert(res.data.success === true, '10.1 خيارات الفلترة', 'success: true', res.data.success);
    
    if (res.data.data) {
      log.info(`   🏙️ عدد المدن: ${res.data.data.cities?.length || 0}`);
      log.info(`   🏠 أنواع العقارات: ${res.data.data.types?.length || 0}`);
      log.info(`   ⭐ عدد الميزات: ${res.data.data.features?.length || 0}`);
      
      if (res.data.data.priceRange) {
        log.info(`   💰 نطاق الأسعار: ${res.data.data.priceRange.min} - ${res.data.data.priceRange.max}`);
      }
    }
  } catch (error) {
    assert(false, 'خيارات الفلترة', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 11. اختبار البحث الجغرافي ====================

async function testSearchNearby() {
  log.divider();
  log.test('11. اختبار البحث الجغرافي (GET /search/nearby)');
  log.divider();

  try {
    // Coordinates for Damascus
    const res = await axios.get(`${BASE_URL}/search/nearby?lat=33.5138&lng=36.2765&radius=50`);
    
    assert(res.data.success === true, '11.1 بحث جغرافي', 'success: true', res.data.success);
    log.info(`   📋 عدد العقارات القريبة: ${res.data.count || 0}`);
    log.info(`   📍 المركز: ${res.data.center?.longitude}, ${res.data.center?.latitude}`);
    log.info(`   📏 نصف القطر: ${res.data.radius} كم`);
  } catch (error) {
    assert(false, 'بحث جغرافي', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 12. اختبار البحث الجغرافي بدون إحداثيات ====================

async function testSearchNearbyWithoutCoordinates() {
  log.subDivider();
  log.test('12. اختبار البحث الجغرافي بدون إحداثيات (يفشل)');
  log.subDivider();

  try {
    await axios.get(`${BASE_URL}/search/nearby`);
    assert(false, 'رفض بدون إحداثيات', '400 error', '200 success');
  } catch (error) {
    assert(error.response?.status === 400, 'رفض بدون إحداثيات', '400', error.response?.status);
  }
}

// ==================== 13. اختبار البحث المتقدم (POST) ====================

async function testAdvancedSearch() {
  log.divider();
  log.test('13. اختبار البحث المتقدم (POST /search/advanced)');
  log.divider();

  try {
    const res = await axios.post(`${BASE_URL}/search/advanced`, {
      city: 'دمشق',
      type: 'sale',
      minPrice: 100000,
      maxPrice: 500000,
      rooms: 3,
      sortBy: 'price_asc',
      limit: 10,
    });
    
    assert(res.data.success === true, '13.1 بحث متقدم', 'success: true', res.data.success);
    log.info(`   📋 عدد النتائج: ${res.data.count || 0}`);
  } catch (error) {
    assert(false, 'بحث متقدم', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 14. اختبار أكثر الكلمات بحثاً ====================

async function testGetPopularSearches() {
  log.divider();
  log.test('14. اختبار أكثر الكلمات بحثاً (GET /search/popular)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/search/popular`);
    
    assert(res.data.success === true, '14.1 أكثر الكلمات بحثاً', 'success: true', res.data.success);
    log.info(`   📋 عدد الكلمات الشائعة: ${res.data.data?.length || 0}`);
  } catch (error) {
    assert(false, 'أكثر الكلمات بحثاً', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 15. اختبار إحصائيات الأسعار ====================

async function testGetPriceRangeStats() {
  log.divider();
  log.test('15. اختبار إحصائيات الأسعار (GET /search/price-range)');
  log.divider();

  try {
    const res = await axios.get(`${BASE_URL}/search/price-range`);
    
    assert(res.data.success === true, '15.1 إحصائيات الأسعار', 'success: true', res.data.success);
    
    if (res.data.data) {
      log.info(`   💰 أقل سعر: ${res.data.data.min}`);
      log.info(`   💰 أعلى سعر: ${res.data.data.max}`);
      log.info(`   💰 متوسط السعر: ${res.data.data.avg}`);
    }
  } catch (error) {
    assert(false, 'إحصائيات الأسعار', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== 16. اختبار سجل البحث (يتطلب تسجيل دخول) ====================

async function testSearchHistory() {
  log.divider();
  log.test('16. اختبار سجل البحث (يتطلب تسجيل دخول)');
  log.divider();

  if (!userToken) {
    log.warning('⚠️ لا يوجد توكن للمستخدم');
    return;
  }

  // 16.1 جلب سجل البحث
  log.subDivider();
  log.test('16.1 جلب سجل البحث (GET /search/history)');
  try {
    const res = await axios.get(`${BASE_URL}/search/history`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.data.success === true, 'جلب سجل البحث', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'جلب سجل البحث', 'success', error.response?.data?.message || error.message);
  }

  // 16.2 حفظ بحث في السجل
  log.subDivider();
  log.test('16.2 حفظ بحث في السجل (POST /search/history)');
  try {
    const res = await axios.post(`${BASE_URL}/search/history`,
      { query: 'شقة في دمشق', filters: { city: 'دمشق', type: 'sale' } },
      { headers: { Authorization: `Bearer ${userToken}` } }
    );
    assert(res.data.success === true, 'حفظ بحث', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'حفظ بحث', 'success', error.response?.data?.message || error.message);
  }

  // 16.3 مسح سجل البحث
  log.subDivider();
  log.test('16.3 مسح سجل البحث (DELETE /search/history)');
  try {
    const res = await axios.delete(`${BASE_URL}/search/history`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert(res.data.success === true, 'مسح سجل البحث', 'success: true', res.data.success);
  } catch (error) {
    assert(false, 'مسح سجل البحث', 'success', error.response?.data?.message || error.message);
  }
}

// ==================== تشغيل جميع الاختبارات ====================

async function runAllTests() {
  console.log();
  log.divider();
  log.test('🚀 بدء اختبار جميع دوال البحث (Search Controller)');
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

  // Login user for protected routes
  await loginUser();

  console.log();

  // Run tests
  await testSearchProperties();
  await testSearchWithFilters();
  await testSearchWithSorting();
  await testTextSearch();
  await testSearchWithPagination();
  await testGetSuggestions();
  await testGetSuggestionsWithoutQuery();
  await testGetSimilarProperties();
  await testGetFilterOptions();
  await testSearchNearby();
  await testSearchNearbyWithoutCoordinates();
  await testAdvancedSearch();
  await testGetPopularSearches();
  await testGetPriceRangeStats();
  await testSearchHistory();

  // Final Results
  console.log();
  log.divider();
  log.test('📊 النتائج النهائية لاختبارات البحث');
  log.divider();
  console.log();

  log.info(`📈 إجمالي الاختبارات: ${totalTests}`);
  log.success(`✅ الاختبارات الناجحة: ${testsPassed}`);
  if (testsFailed > 0) {
    log.error(`❌ الاختبارات الفاشلة: ${testsFailed}`);
  } else {
    log.success(`🎉 جميع اختبارات البحث اجتازت بنجاح!`);
  }
  console.log();

  process.exit(testsFailed > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
  console.error('خطأ غير متوقع:', error);
  process.exit(1);
});