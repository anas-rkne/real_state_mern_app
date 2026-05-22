// backend/tests/unit/notification.test.js

const Notification = require('../../src/models/Notification');
const User = require('../../src/models/User');
const {
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllRead,
  dismissNotification,
  createNotification
} = require('../../src/controllers/notificationController');

// Mock dependencies
jest.mock('../../src/models/Notification');
jest.mock('../../src/models/User');

describe('🔔 Notification Controller - Unit Tests', () => {
  
  let req, res, next;
  
  beforeEach(() => {
    req = { body: {}, params: {}, query: {}, user: null };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  // ==================== 1. اختبار إنشاء إشعار ====================
  describe('📝 createNotification', () => {
    
    test('✅ should create notification and emit via socket', async () => {
      const mockNotification = {
        _id: 'notif-1',
        user: 'user-1',
        title: 'رسالة جديدة',
        message: 'لديك رسالة جديدة',
        type: 'message',
        priority: 'medium',
        createdAt: new Date(),
        actionUrl: '/messages'
      };
      
      Notification.create.mockResolvedValue(mockNotification);
      
      const ioMock = { to: jest.fn().mockReturnThis(), emit: jest.fn() };
      global.io = ioMock;
      
      const result = await createNotification(
        'user-1',
        'رسالة جديدة',
        'لديك رسالة جديدة',
        'message',
        {},
        'medium',
        '/messages'
      );
      
      expect(Notification.create).toHaveBeenCalled();
      expect(ioMock.to).toHaveBeenCalledWith('user_user-1');
      expect(result).toEqual(mockNotification);
    });
  });

  // ==================== 2. اختبار جلب الإشعارات ====================
  describe('📋 getMyNotifications', () => {
    
    beforeEach(() => {
      req.user = { id: 'user-1' };
      req.query = { page: '1', limit: '20' };
    });
    
    test('✅ should return user notifications with pagination', async () => {
      const mockNotifications = [
        { _id: '1', title: 'إشعار 1', read: false },
        { _id: '2', title: 'إشعار 2', read: true }
      ];
      
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockNotifications)
      };
      Notification.find.mockReturnValue(mockQuery);
      Notification.countDocuments.mockResolvedValueOnce(10); // total
      Notification.countDocuments.mockResolvedValueOnce(3); // unread
      
      await getMyNotifications(req, res, next);
      
      expect(Notification.find).toHaveBeenCalledWith(expect.objectContaining({ user: 'user-1' }));
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 2,
        total: 10,
        unreadCount: 3
      }));
    });
    
    test('✅ should filter by read status', async () => {
      req.query.read = 'false';
      
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      };
      Notification.find.mockReturnValue(mockQuery);
      Notification.countDocuments.mockResolvedValue(0);
      
      await getMyNotifications(req, res, next);
      
      expect(Notification.find).toHaveBeenCalledWith(expect.objectContaining({ user: 'user-1', read: false }));
    });
    
    test('✅ should filter by type', async () => {
      req.query.type = 'message';
      
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      };
      Notification.find.mockReturnValue(mockQuery);
      Notification.countDocuments.mockResolvedValue(0);
      
      await getMyNotifications(req, res, next);
      
      expect(Notification.find).toHaveBeenCalledWith(expect.objectContaining({ user: 'user-1', type: 'message' }));
    });
  });

  // ==================== 3. اختبار تعليم إشعار كمقروء ====================
  describe('✓ markAsRead', () => {
    
    beforeEach(() => {
      req.params = { notificationId: 'notif-1' };
      req.user = { id: 'user-1', role: 'user' };
    });
    
    test('✅ should mark notification as read', async () => {
      const mockNotification = {
        _id: 'notif-1',
        user: 'user-1',
        read: false,
        markAsRead: jest.fn().mockResolvedValue(true)
      };
      
      Notification.findById.mockResolvedValue(mockNotification);
      
      await markAsRead(req, res, next);
      
      expect(mockNotification.markAsRead).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockNotification
      }));
    });
    
    test('❌ should return error if notification not found', async () => {
      Notification.findById.mockResolvedValue(null);
      
      await markAsRead(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Notification not found'
      }));
    });
    
    test('❌ should return error if user is not owner', async () => {
      const mockNotification = {
        _id: 'notif-1',
        user: 'other-user',
        read: false
      };
      
      Notification.findById.mockResolvedValue(mockNotification);
      
      await markAsRead(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized to mark this notification as read'
      }));
    });
  });

  // ==================== 4. اختبار تعليم الكل كمقروء ====================
  describe('✓✓ markAllAsRead', () => {
    
    beforeEach(() => {
      req.user = { id: 'user-1' };
    });
    
    test('✅ should mark all notifications as read', async () => {
      Notification.updateMany.mockResolvedValue({ modifiedCount: 5 });
      
      await markAllAsRead(req, res, next);
      
      expect(Notification.updateMany).toHaveBeenCalledWith(
        { user: 'user-1', read: false },
        { read: true, readAt: expect.any(Date) }
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'All notifications marked as read',
        count: 5
      }));
    });
  });

  // ==================== 5. اختبار حذف إشعار ====================
  describe('🗑️ deleteNotification', () => {
    
    beforeEach(() => {
      req.params = { notificationId: 'notif-1' };
      req.user = { id: 'user-1', role: 'user' };
    });
    
    test('✅ should delete notification', async () => {
      const mockNotification = {
        _id: 'notif-1',
        user: 'user-1',
        deleteOne: jest.fn().mockResolvedValue(true)
      };
      
      Notification.findById.mockResolvedValue(mockNotification);
      
      await deleteNotification(req, res, next);
      
      expect(mockNotification.deleteOne).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Notification deleted successfully'
      }));
    });
    
    test('✅ should allow admin to delete any notification', async () => {
      req.user = { id: 'admin-id', role: 'admin' };
      
      const mockNotification = {
        _id: 'notif-1',
        user: 'other-user',
        deleteOne: jest.fn().mockResolvedValue(true)
      };
      
      Notification.findById.mockResolvedValue(mockNotification);
      
      await deleteNotification(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  // ==================== 6. اختبار حذف الإشعارات المقروءة ====================
  describe('🗑️ deleteAllRead', () => {
    
    beforeEach(() => {
      req.user = { id: 'user-1' };
    });
    
    test('✅ should delete all read notifications', async () => {
      Notification.deleteMany.mockResolvedValue({ deletedCount: 3 });
      
      await deleteAllRead(req, res, next);
      
      expect(Notification.deleteMany).toHaveBeenCalledWith({
        user: 'user-1',
        read: true
      });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'All read notifications deleted successfully',
        count: 3
      }));
    });
  });

  // ==================== 7. اختبار تجاهل إشعار ====================
  describe('🙈 dismissNotification', () => {
    
    beforeEach(() => {
      req.params = { notificationId: 'notif-1' };
      req.user = { id: 'user-1' };
    });
    
    test('✅ should dismiss notification', async () => {
      const mockNotification = {
        _id: 'notif-1',
        user: 'user-1',
        dismiss: jest.fn().mockResolvedValue(true)
      };
      
      Notification.findById.mockResolvedValue(mockNotification);
      
      await dismissNotification(req, res, next);
      
      expect(mockNotification.dismiss).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Notification dismissed'
      }));
    });
  });
});