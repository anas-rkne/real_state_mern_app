// backend/tests/integration/interest.test.js

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Property = require('../../src/models/Property');
const Interest = require('../../src/models/Interest');


let seekerToken, ownerToken;
let seekerId, ownerId;
let propertyId;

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
  await Interest.deleteMany({});
  
  // إنشاء باحث
  const seekerRes = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'باحث عن عقار',
      email: 'seeker@example.com',
      password: 'Test123456'
    });
  seekerToken = seekerRes.body.token;
  seekerId = seekerRes.body.user.id;
  
  // إنشاء مالك
  const ownerRes = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'مالك عقار',
      email: 'owner@example.com',
      password: 'Test123456',
      role: 'owner'
    });
  ownerToken = ownerRes.body.token;
  ownerId = ownerRes.body.user.id;
  
  // إنشاء عقار منشور
  const property = await Property.create({
    title: 'عقار للبيع',
    description: 'Test property description',
    price: 300000000,
    type: 'sale',
    status: 'published',
    location: { city: 'دمشق', area: 'المزة' },
    specs: { rooms: 4, bathrooms: 3, area: 200 },
    owner: ownerId
  });
  propertyId = property._id.toString();
});

describe('💌 Interests API - Integration Tests', () => {
  
  // ==================== 1. اختبار إرسال طلب اهتمام ====================
  describe('POST /api/v1/interests', () => {
    
    test('✅ should send interest request successfully', async () => {
      const response = await request(app)
        .post('/api/v1/interests')
        .set('Authorization', `Bearer ${seekerToken}`)
        .send({
          propertyId: propertyId,
          message: 'أنا مهتم جداً بهذا العقار',
          proposedPrice: 280000000
        });
      
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        property: propertyId,
        user: seekerId,
        status: 'pending',
        proposedPrice: 280000000
      });
      
      // التحقق من إنشاء محادثة تلقائياً
      expect(response.body.conversationId).toBeDefined();
      
      // التحقق من حفظ طلب الاهتمام في قاعدة البيانات
      const interestInDb = await Interest.findOne({ property: propertyId, user: seekerId });
      expect(interestInDb).not.toBeNull();
      expect(interestInDb.status).toBe('pending');
    });
    
    test('❌ should return error if property not published', async () => {
      const draftProperty = await Property.create({
        title: 'عقار مسودة',
        description: 'Test property description',
    price: 200000000,
        type: 'sale',
        status: 'draft',
        location: { city: 'دمشق', area: 'المزة' },
        specs: { rooms: 3, bathrooms: 2, area: 150 },
        owner: ownerId
      });
      
      const response = await request(app)
        .post('/api/v1/interests')
        .set('Authorization', `Bearer ${seekerToken}`)
        .send({
          propertyId: draftProperty._id,
          message: 'مهتم'
        });
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
    
    test('❌ should return error if user is property owner', async () => {
      const response = await request(app)
        .post('/api/v1/interests')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          propertyId: propertyId,
          message: 'مهتم بعقاري'
        });
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('cannot express interest in your own property');
    });
    
    test('❌ should return error for duplicate interest', async () => {
      // إرسال طلب أول
      await request(app)
        .post('/api/v1/interests')
        .set('Authorization', `Bearer ${seekerToken}`)
        .send({
          propertyId: propertyId,
          message: 'مهتم أول مرة'
        });
      
      // محاولة إرسال طلب ثانٍ
      const response = await request(app)
        .post('/api/v1/interests')
        .set('Authorization', `Bearer ${seekerToken}`)
        .send({
          propertyId: propertyId,
          message: 'مهتم مرة أخرى'
        });
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already have a pending or accepted interest');
    });
    
    test('❌ should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/v1/interests')
        .send({
          propertyId: propertyId,
          message: 'مهتم'
        });
      
      expect(response.status).toBe(401);
    });
  });
  
  // ==================== 2. اختبار قبول طلب اهتمام ====================
  describe('PUT /api/v1/interests/:interestId/status (Accept)', () => {
    
    let interestId;
    
    beforeEach(async () => {
      const interestRes = await request(app)
        .post('/api/v1/interests')
        .set('Authorization', `Bearer ${seekerToken}`)
        .send({
          propertyId: propertyId,
          message: 'مهتم بالعقار'
        });
      interestId = interestRes.body.data._id;
    });
    
    test('✅ should accept interest request (owner)', async () => {
      const response = await request(app)
        .put(`/api/v1/interests/${interestId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          newStatus: 'accepted',
          responseMessage: 'مرحباً، يسعدنا التواصل معك'
        });
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('accepted');
      
      // التحقق من تحديث حالة العقار إلى negotiation
      const property = await Property.findById(propertyId);
      expect(property.status).toBe('negotiation');
    });
    
    test('❌ should return error if user is not property owner', async () => {
      const response = await request(app)
        .put(`/api/v1/interests/${interestId}/status`)
        .set('Authorization', `Bearer ${seekerToken}`)
        .send({
          newStatus: 'accepted'
        });
      
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });
  
  // ==================== 3. اختبار إكمال طلب اهتمام ====================
  describe('PUT /api/v1/interests/:interestId/status (Complete)', () => {
    
    let interestId;
    
    beforeEach(async () => {
      // إرسال طلب
      const interestRes = await request(app)
        .post('/api/v1/interests')
        .set('Authorization', `Bearer ${seekerToken}`)
        .send({
          propertyId: propertyId,
          message: 'مهتم بالعقار'
        });
      interestId = interestRes.body.data._id;
      
      // قبول الطلب أولاً
      await request(app)
        .put(`/api/v1/interests/${interestId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ newStatus: 'accepted' });
    });
    
    test('✅ should complete transaction (owner)', async () => {
      const response = await request(app)
        .put(`/api/v1/interests/${interestId}/status`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          newStatus: 'completed',
          responseMessage: 'تمت الصفقة بنجاح'
        });
      
      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('completed');
      
      // التحقق من تحديث حالة العقار إلى sold
      const property = await Property.findById(propertyId);
      expect(property.status).toBe('sold');
    });
  });
  
  // ==================== 4. اختبار إلغاء طلب اهتمام ====================
  describe('PUT /api/v1/interests/:interestId/status (Cancel)', () => {
    
    let interestId;
    
    beforeEach(async () => {
      const interestRes = await request(app)
        .post('/api/v1/interests')
        .set('Authorization', `Bearer ${seekerToken}`)
        .send({
          propertyId: propertyId,
          message: 'مهتم بالعقار'
        });
      interestId = interestRes.body.data._id;
    });
    
    test('✅ should cancel interest request (requester)', async () => {
      const response = await request(app)
        .put(`/api/v1/interests/${interestId}/status`)
        .set('Authorization', `Bearer ${seekerToken}`)
        .send({
          newStatus: 'cancelled',
          responseMessage: 'غير مهتم حالياً'
        });
      
      expect(response.status).toBe(200);
      expect(response.body.data.status).toBe('cancelled');
    });
  });
});