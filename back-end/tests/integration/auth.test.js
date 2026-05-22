// backend/tests/integration/auth.test.js

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');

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
});

describe('🔐 Auth API - Integration Tests', () => {
  
  // ==================== 1. اختبار تسجيل مستخدم جديد ====================
  describe('POST /api/v1/auth/register', () => {
    
    test('✅ should register a new user successfully', async () => {
      const userData = {
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        password: 'Test123456',
        phone: '0999123456',
        role: 'user'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData);
      
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
      expect(response.body.user).toMatchObject({
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        role: 'user'
      });
      
      // التحقق من حفظ المستخدم في قاعدة البيانات
      const userInDb = await User.findOne({ email: 'ahmed@example.com' });
      expect(userInDb).not.toBeNull();
      expect(userInDb.name).toBe('أحمد محمد');
    });
    
    test('✅ should create owner user with company', async () => {
      const userData = {
        name: 'شركة عقارات',
        email: 'company@example.com',
        password: 'Test123456',
        role: 'owner',
        company: 'عقارات سوريا'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData);
      
      expect(response.status).toBe(201);
      expect(response.body.user.company).toBe('عقارات سوريا');
      
      const userInDb = await User.findOne({ email: 'company@example.com' });
      expect(userInDb.company).toBe('عقارات سوريا');
      expect(userInDb.role).toBe('owner');
    });
    
    test('❌ should return error if email already exists', async () => {
      // إنشاء مستخدم أولاً
      await User.create({
        name: 'مستخدم موجود',
        email: 'existing@example.com',
        password: 'hashedpassword'
      });
      
      const userData = {
        name: 'مستخدم جديد',
        email: 'existing@example.com',
        password: 'Test123456'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('البريد الإلكتروني مستخدم بالفعل');
    });
    
    test('❌ should return error if required fields missing', async () => {
      const userData = {
        name: 'أحمد محمد'
        // Missing email and password
      };
      
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
    
    test('❌ should return error if password is too short', async () => {
      const userData = {
        name: 'أحمد محمد',
        email: 'test@example.com',
        password: '123'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData);
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
  
  // ==================== 2. اختبار تسجيل الدخول ====================
  describe('POST /api/v1/auth/login', () => {
    
    beforeEach(async () => {
      // إنشاء مستخدم للاختبار
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'أحمد محمد',
          email: 'ahmed@example.com',
          password: 'Test123456'
        });
    });
    
    test('✅ should login successfully with valid credentials', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'ahmed@example.com',
          password: 'Test123456'
        });
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.token).toBeDefined();
      expect(response.body.user.email).toBe('ahmed@example.com');
    });
    
    test('❌ should return error with invalid password', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'ahmed@example.com',
          password: 'WrongPassword123'
        });
      
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBeDefined();
    });
    
    test('❌ should return error with non-existent email', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'Test123456'
        });
      
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
    
    test('❌ should return error if email or password missing', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'ahmed@example.com' });
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
  
  // ==================== 3. اختبار جلب بيانات المستخدم ====================
  describe('GET /api/v1/auth/me', () => {
    
    let authToken;
    
    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'أحمد محمد',
          email: 'ahmed@example.com',
          password: 'Test123456'
        });
      
      authToken = registerResponse.body.token;
    });
    
    test('✅ should return current user profile with valid token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe('ahmed@example.com');
      expect(response.body.data.name).toBe('أحمد محمد');
    });
    
    test('❌ should return 401 without token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me');
      
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
    
    test('❌ should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401);
    });
  });
  
  // ==================== 4. اختبار تغيير كلمة المرور ====================
  describe('PUT /api/v1/auth/change-password', () => {
    
    let authToken;
    
    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'أحمد محمد',
          email: 'ahmed@example.com',
          password: 'Test123456'
        });
      
      authToken = registerResponse.body.token;
    });
    
    test('✅ should change password successfully', async () => {
      const response = await request(app)
        .put('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          currentPassword: 'Test123456',
          newPassword: 'NewTest123456'
        });
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      // التحقق من إمكانية تسجيل الدخول بكلمة المرور الجديدة
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'ahmed@example.com',
          password: 'NewTest123456'
        });
      
      expect(loginResponse.status).toBe(200);
    });
    
    test('❌ should return error if current password is incorrect', async () => {
      const response = await request(app)
        .put('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          currentPassword: 'WrongPassword',
          newPassword: 'NewTest123456'
        });
      
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Current password is incorrect');
    });
    
    test('❌ should return error if new password is too short', async () => {
      const response = await request(app)
        .put('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          currentPassword: 'Test123456',
          newPassword: '123'
        });
      
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
});