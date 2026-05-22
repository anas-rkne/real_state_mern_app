// backend/tests/integration/property.test.js

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Property = require('../../src/models/Property');


let authToken;
let userId;

beforeAll(async () => {
  const { connectToMemoryServer } = require('./setup');
  await connectToMemoryServer();
});

afterAll(async () => {
  const { disconnectFromMemoryServer } = require('./setup');
  await disconnectFromMemoryServer();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Property.deleteMany({});
  
  // إنشاء مستخدم والحصول على توكن
  const registerResponse = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'مالك العقار',
      email: 'owner@example.com',
      password: 'Test123456',
      role: 'owner'
    });
  
  authToken = registerResponse.body.token;
  userId = registerResponse.body.user.id;
});

describe('🏠 Properties API - Integration Tests', () => {
  
  // ==================== 1. اختبار إضافة عقار جديد ====================
  describe('POST /api/v1/properties', () => {
    
    test('✅ should create a new property successfully', async () => {
      const propertyData = {
        title: 'فيلا فاخرة للبيع في دمشق',
        description: 'فيلا فاخرة جداً بمساحة 450 متر مربع...',
        price: '500000000',
        type: 'sale',
        location: JSON.stringify({
          city: 'دمشق',
          area: 'المالكي',
          address: 'شارع 8'
        }),
        specs: JSON.stringify({
          rooms: 5,
          bathrooms: 4,
          area: 450,
          floor: 2,
          totalFloors: 3,
          yearBuilt: 2022,
          furnished: 'fully-furnished'
        }),
        features: JSON.stringify(['مسبح', 'حديقة', 'موقف سيارات']),
        isNegotiable: 'true'
      };
      
      const response = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${authToken}`)
        .field('title', propertyData.title)
        .field('description', propertyData.description)
        .field('price', propertyData.price)
        .field('type', propertyData.type)
        .field('location', propertyData.location)
        .field('specs', propertyData.specs)
        .field('features', propertyData.features)
        .field('isNegotiable', propertyData.isNegotiable);
      
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        title: 'فيلا فاخرة للبيع في دمشق',
        price: 500000000,
        type: 'sale',
        status: 'draft'
      });
      
      // التحقق من حفظ العقار في قاعدة البيانات
      const propertyInDb = await Property.findOne({ title: 'فيلا فاخرة للبيع في دمشق' });
      expect(propertyInDb).not.toBeNull();
      expect(propertyInDb.owner.toString()).toBe(userId);
    });
    
    test('❌ should return error if required fields missing', async () => {
      const response = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ title: 'فيلا فقط' });
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
    
    test('❌ should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/v1/properties')
        .send({ title: 'فيلا' });
      
      expect(response.status).toBe(401);
    });
  });
  
  // ==================== 2. اختبار جلب العقارات ====================
  describe('GET /api/v1/properties', () => {
    
    beforeEach(async () => {
      // إنشاء عدة عقارات للاختبار
      await Property.create([
        {
          title: 'شقة للبيع في دمشق',
          description: 'شقة جميلة في دمشق',
          price: 250000000,
          type: 'sale',
          status: 'published',
          location: { city: 'دمشق', area: 'المزة' },
          specs: { rooms: 3, bathrooms: 2, area: 180 },
          owner: userId
        },
        {
          title: 'فيلا للبيع في حلب',
          description: 'فيلا فخمة في حلب',
          price: 400000000,
          type: 'sale',
          status: 'published',
          location: { city: 'حلب', area: 'الفرقان' },
          specs: { rooms: 5, bathrooms: 4, area: 350 },
          owner: userId
        },
        {
          title: 'شقة للإيجار في اللاذقية',
          description: 'شقة للإيجار في اللاذقية',
          price: 2500000,
          type: 'rent',
          status: 'published',
          location: { city: 'اللاذقية', area: 'الشاطئ' },
          specs: { rooms: 2, bathrooms: 1, area: 120 },
          owner: userId
        }
      ]);
    });
    
    test('✅ should return all published properties', async () => {
      const response = await request(app)
        .get('/api/v1/properties');
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(3);
      expect(response.body.total).toBe(3);
    });
    
    test('✅ should filter properties by city', async () => {
      const response = await request(app)
        .get('/api/v1/properties?city=' + encodeURIComponent('دمشق'));
      
      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].title).toContain('دمشق');
    });
    
    test('✅ should filter properties by type', async () => {
      const response = await request(app)
        .get('/api/v1/properties?type=rent');
      
      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].type).toBe('rent');
    });
    
    test('✅ should filter properties by price range', async () => {
      const response = await request(app)
        .get('/api/v1/properties?minPrice=300000000&maxPrice=450000000');
      
      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].price).toBe(400000000);
    });
    
    test('✅ should sort properties by price ascending', async () => {
      const response = await request(app)
        .get('/api/v1/properties?sort=price');
      
      expect(response.status).toBe(200);
      expect(response.body.data[0].price).toBe(2500000); // Rent property
      expect(response.body.data[1].price).toBe(250000000);
      expect(response.body.data[2].price).toBe(400000000);
    });
    
    test('✅ should paginate results', async () => {
      const response = await request(app)
        .get('/api/v1/properties?page=1&limit=2');
      
      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(2);
      expect(response.body.pagination).toMatchObject({
        next: { page: 2, limit: 2 }
      });
    });
  });
  
  // ==================== 3. اختبار جلب عقار محدد ====================
  describe('GET /api/v1/properties/:id', () => {
    
    let propertyId;
    
    beforeEach(async () => {
      const property = await Property.create({
        title: 'شقة فاخرة للبيع',
        description: 'شقة فاخرة في أبو رمانة',
        price: 350000000,
        type: 'sale',
        status: 'published',
        location: { city: 'دمشق', area: 'أبو رمانة' },
        specs: { rooms: 4, bathrooms: 3, area: 220 },
        owner: userId,
        views: 100
      });
      propertyId = property._id;
    });
    
    test('✅ should return property details', async () => {
      const response = await request(app)
        .get(`/api/v1/properties/${propertyId}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('شقة فاخرة للبيع');
      expect(response.body.data.views).toBe(101); // Views incremented
    });
    
    test('❌ should return 404 for non-existent property', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/v1/properties/${nonExistentId}`);
      
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });
  
  // ==================== 4. اختبار نشر عقار ====================
  describe('PUT /api/v1/properties/:id/publish', () => {
    
    let draftPropertyId;
    
    beforeEach(async () => {
      const draftProperty = await Property.create({
        title: 'عقار مسودة',
        description: 'عقار مسودة للبيع',
        price: 200000000,
        type: 'sale',
        status: 'draft',
        location: { city: 'دمشق', area: 'المزة' },
        specs: { rooms: 3, bathrooms: 2, area: 150 },
        images: ['image1.jpg'],
        owner: userId
      });
      draftPropertyId = draftProperty._id;
    });
    
    test('✅ should publish draft property successfully', async () => {
      const response = await request(app)
        .put(`/api/v1/properties/${draftPropertyId}/publish`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('published');
      expect(response.body.data.publishedAt).toBeDefined();
      expect(response.body.data.expiresAt).toBeDefined();
    });
    
    test('❌ should return error if property is not draft', async () => {
      const publishedProperty = await Property.create({
        title: 'عقار منشور',
        description: 'عقار منشور للبيع',
        price: 300000000,
        type: 'sale',
        status: 'published',
        location: { city: 'دمشق', area: 'المزة' },
        specs: { rooms: 3, bathrooms: 2, area: 150 },
        owner: userId
      });
      
      const response = await request(app)
        .put(`/api/v1/properties/${publishedProperty._id}/publish`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
    
    test('❌ should return 403 if user is not owner', async () => {
      // إنشاء مستخدم آخر
      const otherUserRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'مستخدم آخر',
          email: 'other@example.com',
          password: 'Test123456'
        });
      
      const otherToken = otherUserRes.body.token;
      
      const response = await request(app)
        .put(`/api/v1/properties/${draftPropertyId}/publish`)
        .set('Authorization', `Bearer ${otherToken}`);
      
      expect(response.status).toBe(403);
    });
  });
  
  // ==================== 5. اختبار المفضلة ====================
  describe('Favorites API', () => {
    
    let propertyId;
    
    beforeEach(async () => {
      const property = await Property.create({
        title: 'عقار للمفضلة',
        description: 'عقار تجريبي للمفضلة',
        price: 150000000,
        type: 'sale',
        status: 'published',
        location: { city: 'دمشق', area: 'المزة' },
        specs: { rooms: 2, bathrooms: 1, area: 100 },
        owner: new mongoose.Types.ObjectId()
      });
      propertyId = property._id;
    });
    
    test('✅ should add property to favorites', async () => {
      const response = await request(app)
        .post(`/api/v1/properties/${propertyId}/favorite`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      // التحقق من تحديث المفضلة في قاعدة البيانات
      const user = await User.findById(userId);
      expect(user.favorites).toContainEqual(propertyId);
    });
    
    test('✅ should remove property from favorites', async () => {
      // إضافة إلى المفضلة أولاً
      await request(app)
        .post(`/api/v1/properties/${propertyId}/favorite`)
        .set('Authorization', `Bearer ${authToken}`);
      
      // ثم الإزالة
      const response = await request(app)
        .delete(`/api/v1/properties/${propertyId}/favorite`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      const user = await User.findById(userId);
      expect(user.favorites).not.toContainEqual(propertyId);
    });
    
    test('✅ should get user favorites', async () => {
      // إضافة عقارين للمفضلة
      await request(app)
        .post(`/api/v1/properties/${propertyId}/favorite`)
        .set('Authorization', `Bearer ${authToken}`);
      
      const response = await request(app)
        .get('/api/v1/properties/favorites/list')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(1);
    });
    
    test('❌ should not add own property to favorites', async () => {
      // Verify userId is valid
      const userDoc = await User.findById(userId);
      const ownProperty = await Property.create({
        title: 'عقاري الخاص',
        description: 'عقاري الخاص للتجربة',
        price: 100000000,
        type: 'sale',
        status: 'published',
        location: { city: 'دمشق', area: 'المزة' },
        specs: { rooms: 2, bathrooms: 1, area: 90 },
        owner: userId
      });
      
      // Fetch the property to verify owner was saved correctly
      const savedProp = await Property.findById(ownProperty._id);
      
      const response = await request(app)
        .post(`/api/v1/properties/${ownProperty._id}/favorite`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('You cannot add your own property to favorites');
    });
  });
});