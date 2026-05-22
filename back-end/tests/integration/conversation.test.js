// backend/tests/integration/conversation.test.js

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Property = require('../../src/models/Property');
const Conversation = require('../../src/models/Conversation');
const Message = require('../../src/models/Message');


let senderToken, receiverToken;
let senderId, receiverId;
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
  await Conversation.deleteMany({});
  await Message.deleteMany({});
  
  // إنشاء مستخدم مرسل
  const senderRes = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'أحمد المرسل',
      email: 'sender@example.com',
      password: 'Test123456'
    });
  senderToken = senderRes.body.token;
  senderId = senderRes.body.user.id;
  
  // إنشاء مستخدم مستقبل
  const receiverRes = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'محمد المستقبل',
      email: 'receiver@example.com',
      password: 'Test123456'
    });
  receiverToken = receiverRes.body.token;
  receiverId = receiverRes.body.user.id;
  
  // إنشاء عقار
  const property = await Property.create({
    title: 'عقار للمحادثة',
    description: 'Test property description',
    price: 200000000,
    type: 'sale',
    status: 'published',
    location: { city: 'دمشق', area: 'المزة' },
    specs: { rooms: 3, bathrooms: 2, area: 150 },
    owner: receiverId
  });
  propertyId = property._id.toString();
});

describe('💬 Conversations API - Integration Tests', () => {
  
  // ==================== 1. اختبار بدء محادثة جديدة ====================
  describe('POST /api/v1/conversations', () => {
    
    test('✅ should start a new conversation', async () => {
      const response = await request(app)
        .post('/api/v1/conversations')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          propertyId: propertyId,
          recipientId: receiverId,
          initialMessage: 'مرحباً، أنا مهتم بهذا العقار'
        });
      
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toMatchObject({
        participants: expect.arrayContaining([
          expect.objectContaining({_id: senderId}),
          expect.objectContaining({_id: receiverId})
        ]),
        property: expect.objectContaining({_id: propertyId}),
        status: 'active'
      });
      
      // التحقق من حفظ المحادثة في قاعدة البيانات
      const conversationInDb = await Conversation.findOne({ property: propertyId });
      expect(conversationInDb).not.toBeNull();
      
      // التحقق من حفظ الرسالة
      const messageInDb = await Message.findOne({ conversation: conversationInDb._id, isSystemMessage: { $ne: true } });
      expect(messageInDb).not.toBeNull();
      expect(messageInDb.content).toBe('مرحباً، أنا مهتم بهذا العقار');
    });
    
    test('✅ should return existing conversation if already exists', async () => {
      // إنشاء محادثة أولاً
      await request(app)
        .post('/api/v1/conversations')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          propertyId: propertyId,
          recipientId: receiverId
        });
      
      // محاولة إنشاء محادثة جديدة لنفس العقار
      const response = await request(app)
        .post('/api/v1/conversations')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          propertyId: propertyId,
          recipientId: receiverId
        });
      
      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Conversation already exists');
    });
    
    test('❌ should return error if property not found', async () => {
      const fakePropertyId = new mongoose.Types.ObjectId();
      
      const response = await request(app)
        .post('/api/v1/conversations')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          propertyId: fakePropertyId,
          recipientId: receiverId
        });
      
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
    
    test('❌ should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/v1/conversations')
        .send({
          propertyId: propertyId,
          recipientId: receiverId
        });
      
      expect(response.status).toBe(401);
    });
  });
  
  // ==================== 2. اختبار جلب محادثات المستخدم ====================
  describe('GET /api/v1/conversations', () => {
    
    beforeEach(async () => {
      // إنشاء محادثة
      await request(app)
        .post('/api/v1/conversations')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          propertyId: propertyId,
          recipientId: receiverId,
          initialMessage: 'مرحباً'
        });
    });
    
    test('✅ should return user conversations', async () => {
      const response = await request(app)
        .get('/api/v1/conversations')
        .set('Authorization', `Bearer ${senderToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].property._id).toBe(propertyId);
    });
    
    test('✅ should return conversations for receiver as well', async () => {
      const response = await request(app)
        .get('/api/v1/conversations')
        .set('Authorization', `Bearer ${receiverToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(1);
    });
    
    test('✅ should filter by status', async () => {
      const response = await request(app)
        .get('/api/v1/conversations?status=active')
        .set('Authorization', `Bearer ${senderToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(1);
    });
  });
  
  // ==================== 3. اختبار إرسال رسالة ====================
  describe('POST /api/v1/conversations/:conversationId/messages', () => {
    
    let conversationId;
    
    beforeEach(async () => {
      const convRes = await request(app)
        .post('/api/v1/conversations')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          propertyId: propertyId,
          recipientId: receiverId
        });
      conversationId = convRes.body.data._id;
    });
    
    test('✅ should send message successfully', async () => {
      const response = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          content: 'هل العقار ما زال متاحاً؟',
          messageType: 'text'
        });
      
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.content).toBe('هل العقار ما زال متاحاً؟');
      
      // التحقق من تحديث آخر رسالة في المحادثة
      const conversation = await Conversation.findById(conversationId);
      expect(conversation.lastMessage).toBe('هل العقار ما زال متاحاً؟');
      expect(conversation.lastMessageAt).toBeDefined();
    });
    
    test('❌ should return error if conversation is closed', async () => {
      // إغلاق المحادثة أولاً
      await request(app)
        .put(`/api/v1/conversations/${conversationId}/close`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      const response = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          content: 'رسالة جديدة',
          messageType: 'text'
        });
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('closed');
    });
    
    test('❌ should return 403 if user is not participant', async () => {
      // إنشاء مستخدم ثالث
      const thirdUserRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'مستخدم ثالث',
          email: 'third@example.com',
          password: 'Test123456'
        });
      const thirdToken = thirdUserRes.body.token;
      
      const response = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set('Authorization', `Bearer ${thirdToken}`)
        .send({
          content: 'رسالة غير مصرح بها',
          messageType: 'text'
        });
      
      expect(response.status).toBe(403);
    });
  });
  
  // ==================== 4. اختبار إغلاق محادثة ====================
  describe('PUT /api/v1/conversations/:conversationId/close', () => {
    
    let conversationId;
    
    beforeEach(async () => {
      const convRes = await request(app)
        .post('/api/v1/conversations')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          propertyId: propertyId,
          recipientId: receiverId
        });
      conversationId = convRes.body.data._id;
    });
    
    test('✅ should close conversation successfully', async () => {
      const response = await request(app)
        .put(`/api/v1/conversations/${conversationId}/close`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      const conversation = await Conversation.findById(conversationId);
      expect(conversation.status).toBe('closed');
      expect(conversation.closedBy.toString()).toBe(senderId);
      expect(conversation.closedAt).toBeDefined();
    });
    
    test('❌ should return error if conversation already closed', async () => {
      await request(app)
        .put(`/api/v1/conversations/${conversationId}/close`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      const response = await request(app)
        .put(`/api/v1/conversations/${conversationId}/close`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
  
  // ==================== 5. اختبار تثبيت وكتم المحادثة ====================
  describe('Pin/Mute Conversation', () => {
    
    let conversationId;
    
    beforeEach(async () => {
      const convRes = await request(app)
        .post('/api/v1/conversations')
        .set('Authorization', `Bearer ${senderToken}`)
        .send({
          propertyId: propertyId,
          recipientId: receiverId
        });
      conversationId = convRes.body.data._id;
    });
    
    test('✅ should pin conversation', async () => {
      const response = await request(app)
        .put(`/api/v1/conversations/${conversationId}/pin`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      const conversation = await Conversation.findById(conversationId);
      expect(conversation.pinnedBy.map(id => id.toString())).toContainEqual(senderId);
    });
    
    test('✅ should unpin conversation', async () => {
      // تثبيت أولاً
      await request(app)
        .put(`/api/v1/conversations/${conversationId}/pin`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      // إلغاء التثبيت
      const response = await request(app)
        .put(`/api/v1/conversations/${conversationId}/unpin`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      expect(response.status).toBe(200);
      
      const conversation = await Conversation.findById(conversationId);
      expect(conversation.pinnedBy.map(id => id.toString())).not.toContainEqual(senderId);
    });
    
    test('✅ should mute conversation', async () => {
      const response = await request(app)
        .put(`/api/v1/conversations/${conversationId}/mute`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      expect(response.status).toBe(200);
      
      const conversation = await Conversation.findById(conversationId);
      expect(conversation.mutedBy.map(id => id.toString())).toContainEqual(senderId);
    });
    
    test('✅ should unmute conversation', async () => {
      // كتم أولاً
      await request(app)
        .put(`/api/v1/conversations/${conversationId}/mute`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      // إلغاء الكتم
      const response = await request(app)
        .put(`/api/v1/conversations/${conversationId}/unmute`)
        .set('Authorization', `Bearer ${senderToken}`);
      
      expect(response.status).toBe(200);
      
      const conversation = await Conversation.findById(conversationId);
      expect(conversation.mutedBy.map(id => id.toString())).not.toContainEqual(senderId);
    });
  });
});