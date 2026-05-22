// backend/tests/unit/auth.test.js

const { 
  register, 
  login, 
  logout, 
  forgotPassword, 
  resetPassword,
  getMe,
  updateMe,
  changePassword,
  uploadAvatar
} = require('../../src/controllers/authController');
const User = require('../../src/models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Mock dependencies
jest.mock('../../src/models/User');
jest.mock('bcryptjs');
jest.mock('jsonwebtoken');
jest.mock('crypto');
jest.mock('../../src/services/emailService');

describe('🔐 Auth Controller - Unit Tests', () => {
  
  let req, res, next;
  
  beforeEach(() => {
    jest.resetAllMocks();
    req = { body: {}, params: {}, query: {}, user: null, file: null };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      cookie: jest.fn()
    };
    next = jest.fn();
  });

  // ==================== 1. اختبار التسجيل ====================
  describe('📝 register', () => {
    
    beforeEach(() => {
      crypto.randomBytes = jest.fn().mockReturnValue(Buffer.alloc(32, 0));
      req.user = { id: 'owner-id', phone: '0999123456', email: 'owner@example.com' };
      req.body = {
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        password: 'Test123456',
        role: 'user',
        phone: '0999123456'
      };
      req.files = null;
    });
    
    test('✅ should create owner user with company', async () => {
      req.body = {
        name: 'شركة عقارات',
        email: 'company@example.com',
        password: 'Test123456',
        role: 'owner',
        company: 'عقارات سوريا'
      };
      
      User.findOne.mockResolvedValue(null);
      
      const mockUser = {
        _id: '69deadffb88e306c84a034d4',
        name: 'شركة عقارات',
        email: 'company@example.com',
        role: 'owner',
        company: 'عقارات سوريا',
        getSignedJwtToken: jest.fn().mockReturnValue('mock-token')
      };
      
      User.create.mockResolvedValue(mockUser);
      
      await register(req, res);
      
      expect(User.create).toHaveBeenCalledWith(expect.objectContaining({
        company: 'عقارات سوريا',
        role: 'owner'
      }));
    });
    
    test('❌ should return error if email already exists', async () => {
      req.body = {
        name: 'أحمد محمد',
        email: 'existing@example.com',
        password: 'Test123456'
      };
      
      User.findOne.mockResolvedValue({ email: 'existing@example.com' });
      
      await register(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'البريد الإلكتروني مستخدم بالفعل'
      }));
    });
    
    test('❌ should return error if name is missing', async () => {
      req.body = {
        email: 'test@example.com',
        password: 'Test123456'
      };
      
      await register(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'يرجى تقديم الاسم والبريد الإلكتروني وكلمة المرور'
      }));
    });
    
    test('❌ should return error if password is too short', async () => {
      req.body = {
        name: 'أحمد محمد',
        email: 'test@example.com',
        password: '123'
      };
      
      await register(req, res, next);
      
      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });
    
    test('❌ should handle validation errors from Mongoose', async () => {
      req.body = {
        name: 'أحمد محمد',
        email: 'invalid-email',
        password: 'Test123456'
      };
      
      const validationError = new Error('Validation failed');
      validationError.name = 'ValidationError';
      validationError.errors = {
        email: { message: 'Please add a valid email' }
      };
      
      User.create.mockRejectedValue(validationError);
      
      await register(req, res, next);
      
      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });
    
    test('❌ should handle database errors', async () => {
      req.body = {
        name: 'أحمد محمد',
        email: 'test@example.com',
        password: 'Test123456'
      };
      
      User.findOne.mockRejectedValue(new Error('Database connection failed'));
      
      await register(req, res, next);
      
      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  // ==================== 2. اختبار تسجيل الدخول ====================
  describe('🔑 login', () => {
    
    let loginQuery;
    
    beforeEach(() => {
      req.body = {
        email: 'ahmed@example.com',
        password: 'Test123456'
      };
      loginQuery = { select: jest.fn() };
      User.findOne.mockReturnValue(loginQuery);
    });
    
    test('✅ should login user successfully with valid credentials', async () => {
      const mockUser = {
        _id: '69deadffb88e306c84a034d3',
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        role: 'user',
        isActive: true,
        comparePassword: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true),
        getSignedJwtToken: jest.fn().mockReturnValue('mock-token-123')
      };
      
      loginQuery.select.mockResolvedValue(mockUser);
      
      await login(req, res, next);
      
      expect(User.findOne).toHaveBeenCalledWith({ email: 'ahmed@example.com' });
      expect(mockUser.comparePassword).toHaveBeenCalledWith('Test123456');
      expect(mockUser.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        token: 'mock-token-123'
      }));
    });
    
    test('✅ should update loginCount and lastLogin on successful login', async () => {
      const mockUser = {
        _id: '69deadffb88e306c84a034d3',
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        role: 'user',
        isActive: true,
        loginCount: 5,
        comparePassword: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true),
        getSignedJwtToken: jest.fn().mockReturnValue('token')
      };
      
      loginQuery.select.mockResolvedValue(mockUser);
      
      await login(req, res, next);
      
      expect(mockUser.loginCount).toBe(6);
      expect(mockUser.lastLogin).toBeDefined();
      expect(mockUser.lastActive).toBeDefined();
    });
    
    test('❌ should return error if email is missing', async () => {
      req.body = { password: 'Test123456' };
      
      await login(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
      }));
    });
    
    test('❌ should return error if password is missing', async () => {
      req.body = { email: 'ahmed@example.com' };
      
      await login(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
      }));
    });
    
    test('❌ should return error if user not found', async () => {
      loginQuery.select.mockResolvedValue(null);
      
      await login(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      }));
    });
    
    test('❌ should return error if account is deactivated', async () => {
      const mockUser = {
        email: 'ahmed@example.com',
        isActive: false,
        comparePassword: jest.fn()
      };
      loginQuery.select.mockResolvedValue(mockUser);
      
      await login(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'تم تعطيل الحساب. يرجى التواصل مع الدعم لإعادة تفعيله'
      }));
      expect(mockUser.comparePassword).not.toHaveBeenCalled();
    });
    
    test('❌ should return error if password is incorrect', async () => {
      const mockUser = {
        email: 'ahmed@example.com',
        isActive: true,
        comparePassword: jest.fn().mockResolvedValue(false)
      };
      loginQuery.select.mockResolvedValue(mockUser);
      
      await login(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
      }));
    });
    
    test('❌ should handle database errors gracefully', async () => {
      loginQuery.select.mockRejectedValue(new Error('Database error'));
      
      await login(req, res, next);
      
      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  // ==================== 3. اختبار تسجيل الخروج ====================
  describe('🚪 logout', () => {
    
    test('✅ should logout user successfully', () => {
      req.user = { _id: 'test-id', name: 'test', email: 'test@test.com', role: 'user' };
      logout(req, res);
      
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
      }));
    });
  });

  // ==================== 4. اختبار استعادة كلمة المرور ====================
  describe('📧 forgotPassword', () => {
    
    beforeEach(() => {
      req.body = { email: 'ahmed@example.com' };
    });
    
    test('✅ should send reset password email successfully', async () => {
      const mockUser = {
        _id: '69deadffb88e306c84a034d3',
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        getResetPasswordToken: jest.fn().mockReturnValue('reset-token-123'),
        save: jest.fn().mockResolvedValue(true)
      };
      
      User.findOne.mockResolvedValue(mockUser);
      
      await forgotPassword(req, res);
      
      expect(User.findOne).toHaveBeenCalledWith({ email: 'ahmed@example.com' });
      expect(mockUser.getResetPasswordToken).toHaveBeenCalled();
      expect(mockUser.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Password reset email sent'
      }));
    });
    
    test('❌ should return error if email is missing', async () => {
      req.body = {};
      
      await forgotPassword(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Please provide an email'
      }));
    });
    
    test('❌ should return error if user not found', async () => {
      User.findOne.mockResolvedValue(null);
      
      await forgotPassword(req, res);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'No user found with this email'
      }));
    });
    
    test('✅ should include resetToken in development mode', async () => {
      process.env.NODE_ENV = 'development';
      
      const mockUser = {
        _id: '69deadffb88e306c84a034d3',
        getResetPasswordToken: jest.fn().mockReturnValue('reset-token-123'),
        save: jest.fn().mockResolvedValue(true)
      };
      
      User.findOne.mockResolvedValue(mockUser);
      
      await forgotPassword(req, res);
      
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        resetToken: 'reset-token-123'
      }));
      
      process.env.NODE_ENV = 'test';
    });
  });

  // ==================== 5. اختبار إعادة تعيين كلمة المرور ====================
  describe('🔄 resetPassword', () => {
    
    beforeEach(() => {
      req.body = {
        resetToken: 'valid-reset-token',
        newPassword: 'NewTest123456'
      };
    });
    
    test('✅ should reset password successfully', async () => {
      const mockUser = {
        _id: '69deadffb88e306c84a034d3',
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        resetPasswordToken: 'hashed-token',
        resetPasswordExpire: Date.now() + 600000,
        password: 'old-password',
        save: jest.fn().mockResolvedValue(true)
      };
      
      crypto.createHash = jest.fn().mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('hashed-token')
      });
      
      User.findOne.mockResolvedValue(mockUser);
      
      await resetPassword(req, res);
      
      expect(User.findOne).toHaveBeenCalled();
      expect(mockUser.password).toBe('NewTest123456');
      expect(mockUser.resetPasswordToken).toBeUndefined();
      expect(mockUser.resetPasswordExpire).toBeUndefined();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Password reset successfully'
      }));
    });
    
    test('❌ should return error if reset token is missing', async () => {
      req.body = { newPassword: 'NewTest123456' };
      
      await resetPassword(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Please provide reset token and new password'
      }));
    });
    
    test('❌ should return error if new password is too short', async () => {
      req.body = { resetToken: 'token', newPassword: '123' };
      
      await resetPassword(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Password must be at least 6 characters'
      }));
    });
    
    test('❌ should return error if token is invalid or expired', async () => {
      crypto.createHash = jest.fn().mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue('hashed-token')
      });
      
      User.findOne.mockResolvedValue(null);
      
      await resetPassword(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Invalid or expired reset token'
      }));
    });
  });

  // ==================== 6. اختبار جلب بيانات المستخدم ====================
  describe('👤 getMe', () => {
    let getMeQuery;
    
    beforeEach(() => {
      getMeQuery = { select: jest.fn() };
      User.findById.mockReturnValue(getMeQuery);
    });
    
    test('✅ should return current user profile', async () => {
      req.user = { id: '69deadffb88e306c84a034d3' };
      
      const mockUser = {
        _id: '69deadffb88e306c84a034d3',
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        role: 'user',
        phone: '0999123456',
      };
      
      getMeQuery.select.mockResolvedValue(mockUser);
      
      await getMe(req, res, next);
      
      expect(User.findById).toHaveBeenCalledWith('69deadffb88e306c84a034d3');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
      }));
    });
    
    test('❌ should return error if user not found', async () => {
      req.user = { id: 'non-existent-id' };
      getMeQuery.select.mockResolvedValue(null);
      
      await getMe(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'User not found'
      }));
    });
  });

  // ==================== 7. اختبار تحديث الملف الشخصي ====================
  describe('✏️ updateMe', () => {
    let updateMeQuery;
    
    beforeEach(() => {
      req.user = { id: '69deadffb88e306c84a034d3' };
      req.body = {
        name: 'أحمد محمد علي',
        phone: '0999888777',
        bio: 'وسيط عقاري معتمد'
      };
      updateMeQuery = { select: jest.fn() };
      User.findByIdAndUpdate.mockReturnValue(updateMeQuery);
    });
    
    test('✅ should update user profile successfully', async () => {
      const updatedUser = {
        _id: '69deadffb88e306c84a034d3',
        name: 'أحمد محمد علي',
        phone: '0999888777',
        bio: 'وسيط عقاري معتمد',
        email: 'ahmed@example.com'
      };
      
      updateMeQuery.select.mockResolvedValue(updatedUser);
      
      await updateMe(req, res, next);
      
      expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
        '69deadffb88e306c84a034d3',
        expect.objectContaining({
          name: 'أحمد محمد علي',
          phone: '0999888777',
          bio: 'وسيط عقاري معتمد'
        }),
        expect.any(Object)
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
      }));
    });
    
    test('✅ should only update allowed fields', async () => {
      req.body = {
        name: 'اسم جديد',
        email: 'hacked@example.com',
        role: 'admin',
        password: 'newpass'
      };
      
      updateMeQuery.select.mockResolvedValue({ name: 'اسم جديد' });
      
      await updateMe(req, res, next);
      
      expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
        expect.any(String),
        expect.not.objectContaining({
          email: 'hacked@example.com',
          role: 'admin',
          password: 'newpass'
        }),
        expect.any(Object)
      );
    });
  });

  // ==================== 8. اختبار تغيير كلمة المرور ====================
  describe('🔒 changePassword', () => {
    let changePwQuery;
    
    beforeEach(() => {
      req.user = { id: '69deadffb88e306c84a034d3' };
      req.body = {
        currentPassword: 'OldTest123',
        newPassword: 'NewTest123456'
      };
      changePwQuery = { select: jest.fn() };
      User.findById.mockReturnValue(changePwQuery);
    });
    
    test('✅ should change password successfully', async () => {
      const mockUser = {
        _id: '69deadffb88e306c84a034d3',
        comparePassword: jest.fn().mockResolvedValue(true),
        password: 'old-hashed',
        save: jest.fn().mockResolvedValue(true)
      };
      
      changePwQuery.select.mockResolvedValue(mockUser);
      
      await changePassword(req, res, next);
      
      expect(User.findById).toHaveBeenCalledWith('69deadffb88e306c84a034d3');
      expect(mockUser.comparePassword).toHaveBeenCalledWith('OldTest123');
      expect(mockUser.password).toBe('NewTest123456');
      expect(mockUser.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Password changed successfully'
      }));
    });
    
    test('❌ should return error if current password is missing', async () => {
      req.body = { newPassword: 'NewTest123456' };
      
      await changePassword(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Please provide current password and new password'
      }));
    });
    
    test('❌ should return error if new password is too short', async () => {
      req.body = { currentPassword: 'OldTest123', newPassword: '123' };
      
      await changePassword(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'New password must be at least 6 characters'
      }));
    });
    
    test('❌ should return error if current password is incorrect', async () => {
      const mockUser = {
        comparePassword: jest.fn().mockResolvedValue(false),
        save: jest.fn()
      };
      
      changePwQuery.select.mockResolvedValue(mockUser);
      
      await changePassword(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Current password is incorrect'
      }));
    });
  });

  // ==================== 9. اختبار رفع الصورة الشخصية ====================
  describe('📸 uploadAvatar', () => {
    
    beforeEach(() => {
      req.user = { id: '69deadffb88e306c84a034d3', save: jest.fn().mockResolvedValue(true) };
      req.file = { path: '/temp/avatar-123.jpg' };
    });
    
    test('✅ should upload avatar successfully', async () => {
      const mockProcessResult = {
        avatar: 'uploads/profiles/avatar-69deadffb88e306c84a034d3-1700000000000.webp',
        thumbnail: 'uploads/profiles/avatar-69deadffb88e306c84a034d3-1700000000000-thumb.webp'
      };
      
      jest.mock('../../src/middleware/uploadMiddleware', () => ({
        processProfileAvatar: jest.fn().mockResolvedValue(mockProcessResult)
      }));
      
      const { processProfileAvatar } = require('../../src/middleware/uploadMiddleware');
      processProfileAvatar.mockResolvedValue(mockProcessResult);
      
      await uploadAvatar(req, res);
      
      expect(req.user.avatar).toBe(mockProcessResult.avatar);
      expect(req.user.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        avatar: mockProcessResult.avatar,
        message: 'تم تحديث الصورة الشخصية بنجاح'
      }));
    });
    
    test('❌ should return error if no file uploaded', async () => {
      req.file = null;
      
      await uploadAvatar(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
      }));
    });
  });
});