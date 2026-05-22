// backend/tests/integration/notification.test.js

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Notification = require('../../src/models/Notification');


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
  await Notification.deleteMany({});
  
  const registerResponse = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'أحمد محمد',
      email: 'ahmed@example.com',
      password: 'Test123456'
    });
  
  authToken = registerResponse.body.token;
  userId = registerResponse.body.user.id;
  
  // إنشاء بعض الإشعارات للاختبار
  await Notification.create([
    {
      user: userId,
      title: 'إشعار 1',
      message: 'هذا إشعار تجريبي 1',
      type: 'system',
      read: false
    },
    {
      user: userId,
      title: 'إشعار 2',
      message: 'هذا إشعار تجريبي 2',
      type: 'message',
      read: true
    },
    {
      user: userId,
      title: 'إشعار 3',
      message: 'هذا إشعار تجريبي 3',
      type: 'interest',
      read: false,
      priority: 'high'
    }
  ]);
});

describe('🔔 Notifications API - Integration Tests', () => {
  
  // ==================== 1. اختبار جلب الإشعارات ====================
  describe('GET /api/v1/notifications', () => {
    
    test('✅ should return user notifications', async () => {
      const response = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(3);
      expect(response.body.total).toBe(3);
      expect(response.body.unreadCount).toBe(2);
    });
    
    test('✅ should filter by read status', async () => {
      const response = await request(app)
        .get('/api/v1/notifications?read=false')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(2);
      expect(response.body.data.every(n => n.read === false)).toBe(true);
    });
    
    test('✅ should filter by type', async () => {
      const response = await request(app)
        .get('/api/v1/notifications?type=message')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].type).toBe('message');
    });
    
    test('✅ should paginate results', async () => {
      const response = await request(app)
        .get('/api/v1/notifications?page=1&limit=2')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(2);
      expect(response.body.pagination).toMatchObject({
        currentPage: 1,
        totalPages: 2,
        hasNext: true,
        hasPrev: false
      });
    });
  });
  
  // ==================== 2. اختبار تعليم إشعار كمقروء ====================
  describe('PUT /api/v1/notifications/:id/read', () => {
    
    let notificationId;
    
    beforeEach(async () => {
      const notification = await Notification.findOne({ user: userId, read: false });
      notificationId = notification._id;
    });
    
    test('✅ should mark notification as read', async () => {
      const response = await request(app)
        .put(`/api/v1/notifications/${notificationId}/read`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      const notification = await Notification.findById(notificationId);
      expect(notification.read).toBe(true);
      expect(notification.readAt).toBeDefined();
    });
    
    test('❌ should return 404 if notification not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .put(`/api/v1/notifications/${fakeId}/read`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(404);
    });
  });
  
  // ==================== 3. اختبار تعليم الكل كمقروء ====================
  describe('PUT /api/v1/notifications/read-all', () => {
    
    test('✅ should mark all notifications as read', async () => {
      const response = await request(app)
        .put('/api/v1/notifications/read-all')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(2); // 2 unread notifications
      
      const unreadCount = await Notification.countDocuments({ user: userId, read: false });
      expect(unreadCount).toBe(0);
    });
  });
  
  // ==================== 4. اختبار حذف إشعار ====================
  describe('DELETE /api/v1/notifications/:id', () => {
    
    let notificationId;
    
    beforeEach(async () => {
      const notification = await Notification.findOne({ user: userId });
      notificationId = notification._id;
    });
    
    test('✅ should delete notification', async () => {
      const response = await request(app)
        .delete(`/api/v1/notifications/${notificationId}`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      const notification = await Notification.findById(notificationId);
      expect(notification).toBeNull();
    });
  });
});