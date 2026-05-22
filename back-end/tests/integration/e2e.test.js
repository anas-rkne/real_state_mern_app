// backend/tests/integration/e2e.test.js

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Property = require('../../src/models/Property');
const Interest = require('../../src/models/Interest');
const Conversation = require('../../src/models/Conversation');
const Message = require('../../src/models/Message');
const Review = require('../../src/models/Review');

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
  await Conversation.deleteMany({});
  await Message.deleteMany({});
});

describe('🔄 Complete Workflow - End-to-End Tests', () => {
  
  test('✅ Complete flow: Register → Add Property → Send Interest → Accept → Chat → Complete Transaction', async () => {
    
    // ==================== الخطوة 1: تسجيل مالك العقار ====================
    const ownerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'مالك العقار',
        email: 'owner@example.com',
        password: 'Test123456',
        role: 'owner'
      });
    
    expect(ownerRes.status).toBe(201);
    const ownerToken = ownerRes.body.token;
    const ownerId = ownerRes.body.user.id;
    
    // ==================== الخطوة 2: إضافة عقار جديد ====================
    const propertyRes = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${ownerToken}`)
      .field('title', 'فيلا فاخرة للبيع')
      .field('description', 'فيلا فاخرة جداً')
      .field('price', '500000000')
      .field('type', 'sale')
      .field('location', JSON.stringify({ city: 'دمشق', area: 'المالكي' }))
      .field('specs', JSON.stringify({ rooms: 5, bathrooms: 4, area: 450 }))
      .field('images', JSON.stringify(['test-image.jpg']));
    
    expect(propertyRes.status).toBe(201);
    const propertyId = propertyRes.body.data._id;
    
    // ==================== الخطوة 3: نشر العقار ====================
    const publishRes = await request(app)
      .put(`/api/v1/properties/${propertyId}/publish`)
      .set('Authorization', `Bearer ${ownerToken}`);
    
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.status).toBe('published');
    
    // ==================== الخطوة 4: تسجيل باحث عن عقار ====================
    const seekerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'باحث عن عقار',
        email: 'seeker@example.com',
        password: 'Test123456'
      });
    
    expect(seekerRes.status).toBe(201);
    const seekerToken = seekerRes.body.token;
    const seekerId = seekerRes.body.user.id;
    
    // ==================== الخطوة 5: إرسال طلب اهتمام ====================
    const interestRes = await request(app)
      .post('/api/v1/interests')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        propertyId: propertyId,
        message: 'أنا مهتم جداً بهذا العقار',
        proposedPrice: 480000000
      });
    
    expect(interestRes.status).toBe(201);
    const interestId = interestRes.body.data._id;
    const conversationId = interestRes.body.conversationId;
    
    // ==================== الخطوة 6: قبول طلب الاهتمام ====================
    const acceptRes = await request(app)
      .put(`/api/v1/interests/${interestId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ newStatus: 'accepted' });
    
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('accepted');
    
    // التحقق من تحديث حالة العقار إلى negotiation
    const propertyAfterAccept = await Property.findById(propertyId);
    expect(propertyAfterAccept.status).toBe('negotiation');
    
    // ==================== الخطوة 7: إرسال رسالة في المحادثة ====================
    const messageRes = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        content: 'مرحباً، العقار ما زال متاحاً. متى تود المعاينة؟',
        messageType: 'text'
      });
    
    expect(messageRes.status).toBe(201);
    expect(messageRes.body.data.content).toBe('مرحباً، العقار ما زال متاحاً. متى تود المعاينة؟');
    
    // ==================== الخطوة 8: الرد على الرسالة ====================
    const replyRes = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        content: 'أود المعاينة يوم السبت القادم',
        messageType: 'text'
      });
    
    expect(replyRes.status).toBe(201);
    
    // ==================== الخطوة 9: إكمال الصفقة ====================
    const completeRes = await request(app)
      .put(`/api/v1/interests/${interestId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ newStatus: 'completed' });
    
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.status).toBe('completed');
    
    // التحقق من تحديث حالة العقار إلى sold
    const propertyAfterComplete = await Property.findById(propertyId);
    expect(propertyAfterComplete.status).toBe('sold');
    
    // ==================== الخطوة 10: إغلاق المحادثة ====================
    const closeRes = await request(app)
      .put(`/api/v1/conversations/${conversationId}/close`)
      .set('Authorization', `Bearer ${ownerToken}`);
    
    expect(closeRes.status).toBe(200);
    
    const conversation = await Conversation.findById(conversationId);
    expect(conversation.status).toBe('closed');
  });
  
  test('✅ Complete flow: Add to Favorites → Remove from Favorites', async () => {
    
    // تسجيل مستخدم
    const userRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'مستخدم عادي',
        email: 'user@example.com',
        password: 'Test123456'
      });
    
    const userToken = userRes.body.token;
    
    // إنشاء عقار
    const property = await Property.create({
      title: 'عقار للبيع',
      description: 'Test property description',
    price: 200000000,
      type: 'sale',
      status: 'published',
      location: { city: 'دمشق', area: 'المزة' },
      specs: { rooms: 3, bathrooms: 2, area: 150 },
      owner: new mongoose.Types.ObjectId()
    });
    
    // إضافة إلى المفضلة
    const addFavoriteRes = await request(app)
      .post(`/api/v1/properties/${property._id}/favorite`)
      .set('Authorization', `Bearer ${userToken}`);
    
    expect(addFavoriteRes.status).toBe(200);
    
    // التحقق من وجود العقار في المفضلة
    const user = await User.findById(userRes.body.user.id);
    expect(user.favorites.map(id => id.toString())).toContainEqual(property._id.toString());
    
    // إزالة من المفضلة
    const removeFavoriteRes = await request(app)
      .delete(`/api/v1/properties/${property._id}/favorite`)
      .set('Authorization', `Bearer ${userToken}`);
    
    expect(removeFavoriteRes.status).toBe(200);
    
    // التحقق من إزالة العقار من المفضلة
    const updatedUser = await User.findById(userRes.body.user.id);
    expect(updatedUser.favorites.map(id => id.toString())).not.toContainEqual(property._id.toString());
  });
  
  test('✅ Complete flow: Add Review → Like Review', async () => {
    
    // تسجيل مالك وباحث
    const ownerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'مالك العقار',
        email: 'owner@example.com',
        password: 'Test123456',
        role: 'owner'
      });
    
    const seekerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'باحث',
        email: 'seeker@example.com',
        password: 'Test123456'
      });
    
    const seekerToken = seekerRes.body.token;
    
    // إنشاء عقار منشور
    const property = await Property.create({
      title: 'عقار للبيع',
      description: 'Test property description',
    price: 300000000,
      type: 'sale',
      status: 'published',
      location: { city: 'دمشق', area: 'المزة' },
      specs: { rooms: 4, bathrooms: 3, area: 200 },
      owner: ownerRes.body.user.id
    });
    
    // إضافة تقييم
    const reviewRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        propertyId: property._id,
        rating: 5,
        comment: 'عقار ممتاز جداً، أنصح به'
      });
    
    expect(reviewRes.status).toBe(201);
    const reviewId = reviewRes.body.data._id;
    
    // الإعجاب بالتقييم
    const likeRes = await request(app)
      .post(`/api/v1/reviews/${reviewId}/like`)
      .set('Authorization', `Bearer ${seekerToken}`);
    
    expect(likeRes.status).toBe(200);
    expect(likeRes.body.liked).toBe(true);
    
    // التحقق من تحديث التقييمات
    const review = await Review.findById(reviewId);
    expect(review.likes.map(id => id.toString())).toContainEqual(seekerRes.body.user.id);
  });
});