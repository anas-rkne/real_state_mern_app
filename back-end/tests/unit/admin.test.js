const User = require('../../src/models/User');
const Property = require('../../src/models/Property');
const Interest = require('../../src/models/Interest');
const Conversation = require('../../src/models/Conversation');
const Report = require('../../src/models/Report');
const Notification = require('../../src/models/Notification');
const Setting = require('../../src/models/Setting');
const mongoose = require('mongoose');
const {
  getDashboardStats,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getAllProperties,
  approveProperty,
  rejectProperty,
  featureProperty,
  deleteProperty,
  getSettings,
  updateSettings,
  getReports,
  resolveReport,
  getSystemLogs,
  getActivityStats,
  getSystemHealth
} = require('../../src/controllers/adminController');

jest.mock('../../src/models/User');
jest.mock('../../src/models/Property');
jest.mock('../../src/models/Interest');
jest.mock('../../src/models/Conversation');
jest.mock('../../src/models/Report');
jest.mock('../../src/models/Notification');
jest.mock('../../src/models/Setting');

describe('🛡️ Admin Controller - Unit Tests', () => {
  let req, res, next;

  beforeEach(() => {
    req = { body: {}, params: {}, query: {}, user: { id: 'admin-1', role: 'admin' } };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('📊 getDashboardStats', () => {
    test('✅ should return all dashboard stats', async () => {
      User.countDocuments.mockResolvedValueOnce(100).mockResolvedValueOnce(10).mockResolvedValueOnce(85);
      Property.countDocuments
        .mockResolvedValueOnce(500).mockResolvedValueOnce(300).mockResolvedValueOnce(50)
        .mockResolvedValueOnce(30).mockResolvedValueOnce(20).mockResolvedValueOnce(10)
        .mockResolvedValueOnce(350).mockResolvedValueOnce(150);
      Interest.countDocuments
        .mockResolvedValueOnce(200).mockResolvedValueOnce(50).mockResolvedValueOnce(80).mockResolvedValueOnce(40);
      Conversation.countDocuments
        .mockResolvedValueOnce(150).mockResolvedValueOnce(120).mockResolvedValueOnce(30);
      Report.countDocuments
        .mockResolvedValueOnce(40).mockResolvedValueOnce(15).mockResolvedValueOnce(20);
      Property.countDocuments.mockResolvedValue(25);
      Property.aggregate.mockResolvedValue([{ total: 50000 }]);

      await getDashboardStats(req, res, next);

      expect(User.countDocuments).toHaveBeenCalled();
      expect(Property.countDocuments).toHaveBeenCalled();
      expect(Property.aggregate).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          users: expect.any(Object),
          properties: expect.any(Object),
          interests: expect.any(Object),
          conversations: expect.any(Object),
          reports: expect.any(Object),
        })
      }));
    });

    test('❌ should handle errors gracefully', async () => {
      User.countDocuments.mockRejectedValue(new Error('DB error'));

      await getDashboardStats(req, res, next);

      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('👥 getAllUsers', () => {
    test('✅ should return users with pagination', async () => {
      req.query = { page: '1', limit: '20' };

      const mockUsers = [{ _id: '1', name: 'أحمد', email: 'ahmed@test.com' }];
      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockUsers)
      };
      User.find.mockReturnValue(mockQuery);
      User.countDocuments.mockResolvedValue(50);

      await getAllUsers(req, res, next);

      expect(User.find).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        total: 50,
        pagination: expect.objectContaining({ currentPage: 1 })
      }));
    });

    test('✅ should filter by search term', async () => {
      req.query = { search: 'أحمد', role: 'user', isActive: 'true', isVerified: 'true' };

      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      };
      User.find.mockReturnValue(mockQuery);
      User.countDocuments.mockResolvedValue(1);

      await getAllUsers(req, res, next);

      expect(User.find).toHaveBeenCalledWith(expect.objectContaining({
        role: 'user',
        isActive: true,
        isVerified: true,
        $or: expect.any(Array)
      }));
    });
  });

  describe('🔍 getUserById', () => {
    test('✅ should return user with details', async () => {
      req.params = { id: 'user-1' };

      const mockUser = {
        _id: 'user-1',
        name: 'أحمد',
        toObject: () => ({ _id: 'user-1', name: 'أحمد' })
      };
      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue(mockUser)
      };
      User.findById.mockReturnValue(mockQuery);
      Property.find.mockReturnValue({ sort: jest.fn().mockReturnValue({ limit: jest.fn().mockResolvedValue([]) }) });
      Interest.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({ sort: jest.fn().mockReturnValue({ limit: jest.fn().mockResolvedValue([]) }) })
      });
      Conversation.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({ sort: jest.fn().mockReturnValue({ limit: jest.fn().mockResolvedValue([]) }) })
      });

      await getUserById(req, res, next);

      expect(User.findById).toHaveBeenCalledWith('user-1');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true
      }));
    });

    test('❌ should return 404 if user not found', async () => {
      req.params = { id: 'non-existent' };
      const mockQuery = {
        select: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue(null)
      };
      User.findById.mockReturnValue(mockQuery);

      await getUserById(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('✏️ updateUser', () => {
    test('✅ should update user fields', async () => {
      req.params = { id: 'user-1' };
      req.body = { role: 'admin', isVerified: true, isActive: false, name: 'أحمد المحدث', phone: '0999999999' };

      const mockUser = {
        _id: 'user-1',
        name: 'أحمد',
        role: 'user',
        isVerified: false,
        isActive: true,
        phone: '0999123456',
        save: jest.fn().mockResolvedValue(true)
      };

      User.findById.mockResolvedValue(mockUser);

      await updateUser(req, res, next);

      expect(mockUser.role).toBe('admin');
      expect(mockUser.isVerified).toBe(true);
      expect(mockUser.isActive).toBe(false);
      expect(mockUser.name).toBe('أحمد المحدث');
      expect(mockUser.phone).toBe('0999999999');
      expect(mockUser.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });

    test('❌ should return 404 if user not found', async () => {
      req.params = { id: 'non-existent' };
      User.findById.mockResolvedValue(null);

      await updateUser(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('🗑️ deleteUser', () => {
    test('✅ should soft-delete user', async () => {
      req.params = { id: 'user-1' };

      const mockUser = {
        _id: 'user-1',
        isActive: true,
        deactivatedAt: null,
        save: jest.fn().mockResolvedValue(true)
      };

      User.findById.mockResolvedValue(mockUser);
      Property.updateMany.mockResolvedValue({ modifiedCount: 5 });

      await deleteUser(req, res, next);

      expect(mockUser.isActive).toBe(false);
      expect(mockUser.deactivatedAt).toBeDefined();
      expect(mockUser.save).toHaveBeenCalled();
      expect(Property.updateMany).toHaveBeenCalledWith(
        { owner: 'user-1' },
        { status: 'archived' }
      );
      expect(res.status).toHaveBeenCalledWith(200);
    });

    test('❌ should return 404 if user not found', async () => {
      req.params = { id: 'non-existent' };
      User.findById.mockResolvedValue(null);

      await deleteUser(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('🏠 getAllProperties', () => {
    test('✅ should return properties with pagination and filters', async () => {
      req.query = { page: '1', limit: '10', status: 'published', type: 'sale', isFeatured: 'true' };

      const mockProps = [{ _id: 'prop-1', title: 'شقة', owner: { name: 'مالك' } }];
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockProps)
      };
      Property.find.mockReturnValue(mockQuery);
      Property.countDocuments.mockResolvedValue(100);

      await getAllProperties(req, res, next);

      expect(Property.find).toHaveBeenCalledWith(expect.objectContaining({
        status: 'published',
        type: 'sale',
        isFeatured: true
      }));
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe('✅ approveProperty', () => {
    test('✅ should approve and publish property', async () => {
      req.params = { id: 'prop-1' };

      const mockProperty = {
        _id: 'prop-1',
        title: 'شقة للبيع',
        status: 'draft',
        publishedAt: null,
        expiresAt: null,
        owner: 'user-1',
        save: jest.fn().mockResolvedValue(true)
      };

      Property.findById.mockResolvedValue(mockProperty);
      Notification.create.mockResolvedValue({});

      await approveProperty(req, res, next);

      expect(mockProperty.status).toBe('published');
      expect(mockProperty.publishedAt).toBeDefined();
      expect(mockProperty.expiresAt).toBeDefined();
      expect(mockProperty.save).toHaveBeenCalled();
      expect(Notification.create).toHaveBeenCalledWith(expect.objectContaining({
        user: 'user-1',
        type: 'property_status'
      }));
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe('❌ rejectProperty', () => {
    test('✅ should reject property with reason', async () => {
      req.params = { id: 'prop-1' };
      req.body = { reason: 'بيانات غير مكتملة' };

      const mockProperty = {
        _id: 'prop-1',
        title: 'شقة',
        status: 'draft',
        owner: 'user-1',
        save: jest.fn().mockResolvedValue(true)
      };

      Property.findById.mockResolvedValue(mockProperty);
      Notification.create.mockResolvedValue({});

      await rejectProperty(req, res, next);

      expect(mockProperty.status).toBe('rejected');
      expect(Notification.create).toHaveBeenCalledWith(expect.objectContaining({
        message: expect.stringContaining('بيانات غير مكتملة')
      }));
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe('⭐ featureProperty', () => {
    test('✅ should toggle featured status on', async () => {
      req.params = { id: 'prop-1' };

      const mockProperty = {
        _id: 'prop-1',
        title: 'شقة مميزة',
        isFeatured: false,
        owner: 'user-1',
        save: jest.fn().mockResolvedValue(true)
      };

      Property.findById.mockResolvedValue(mockProperty);
      Notification.create.mockResolvedValue({});

      await featureProperty(req, res, next);

      expect(mockProperty.isFeatured).toBe(true);
      expect(Notification.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });

    test('✅ should toggle featured status off', async () => {
      req.params = { id: 'prop-1' };

      const mockProperty = {
        _id: 'prop-1',
        title: 'شقة مميزة',
        isFeatured: true,
        owner: 'user-1',
        save: jest.fn().mockResolvedValue(true)
      };

      Property.findById.mockResolvedValue(mockProperty);

      await featureProperty(req, res, next);

      expect(mockProperty.isFeatured).toBe(false);
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe('🗑️ deleteProperty', () => {
    test('✅ should permanently delete property', async () => {
      req.params = { id: 'prop-1' };

      Property.findByIdAndDelete.mockResolvedValue({ _id: 'prop-1' });

      await deleteProperty(req, res, next);

      expect(Property.findByIdAndDelete).toHaveBeenCalledWith('prop-1');
      expect(res.status).toHaveBeenCalledWith(200);
    });

    test('❌ should return 404 if property not found', async () => {
      req.params = { id: 'non-existent' };
      Property.findByIdAndDelete.mockResolvedValue(null);

      await deleteProperty(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('📋 getReports', () => {
    test('✅ should return reports with pagination', async () => {
      req.query = { page: '1', limit: '20', status: 'pending' };

      const mockReports = [{ _id: '1', reason: 'مخالف' }];
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockReports)
      };
      Report.find.mockReturnValue(mockQuery);
      Report.countDocuments.mockResolvedValue(10);

      await getReports(req, res, next);

      expect(Report.find).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending' }));
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe('🔧 resolveReport', () => {
    test('✅ should resolve report with warn action', async () => {
      req.params = { id: 'report-1' };
      req.body = { resolution: 'accept', action: 'warn', actionDetails: 'تحذير' };

      const mockReport = {
        _id: 'report-1',
        status: 'pending',
        targetId: 'user-1',
        targetType: 'property',
        resolve: jest.fn().mockResolvedValue(true)
      };

      Report.findById.mockResolvedValue(mockReport);
      Notification.create.mockResolvedValue({});

      await resolveReport(req, res, next);

      expect(Notification.create).toHaveBeenCalledWith(expect.objectContaining({
        user: 'user-1',
        type: 'system'
      }));
      expect(mockReport.resolve).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });

    test('✅ should resolve report with delete action', async () => {
      req.params = { id: 'report-1' };
      req.body = { resolution: 'accept', action: 'delete', actionDetails: 'حذف' };

      const mockReport = {
        _id: 'report-1',
        status: 'pending',
        targetId: 'prop-1',
        targetType: 'property',
        resolve: jest.fn().mockResolvedValue(true)
      };

      Report.findById.mockResolvedValue(mockReport);

      await resolveReport(req, res, next);

      expect(Property.findByIdAndUpdate).toHaveBeenCalledWith('prop-1', { status: 'archived' });
      expect(res.status).toHaveBeenCalledWith(200);
    });

    test('✅ should reject report', async () => {
      req.params = { id: 'report-1' };
      req.body = { resolution: 'reject', actionDetails: 'بلاغ غير صحيح' };

      const mockReport = {
        _id: 'report-1',
        status: 'pending',
        reject: jest.fn().mockResolvedValue(true)
      };

      Report.findById.mockResolvedValue(mockReport);

      await resolveReport(req, res, next);

      expect(mockReport.reject).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });

    test('❌ should return 400 if already resolved', async () => {
      req.params = { id: 'report-1' };
      req.body = { resolution: 'accept' };

      const mockReport = {
        _id: 'report-1',
        status: 'resolved'
      };

      Report.findById.mockResolvedValue(mockReport);

      await resolveReport(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
    });
  });

  describe('📜 getSystemLogs', () => {
    test('✅ should return system logs', async () => {
      req.query = { level: 'ERROR', limit: '50' };

      await getSystemLogs(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true
      }));
    });
  });

  describe('📈 getActivityStats', () => {
    test('✅ should return activity statistics', async () => {
      req.query = { period: 'month' };

      User.aggregate.mockResolvedValue([{ _id: '2024-01-01', count: 5 }]);
      Property.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            populate: jest.fn().mockReturnValue({
              select: jest.fn().mockResolvedValue([])
            })
          })
        })
      });
      User.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            select: jest.fn().mockResolvedValue([])
          })
        })
      });
      Property.aggregate.mockResolvedValue([{ _id: '2024-01-01', count: 3 }]);
      Interest.aggregate.mockResolvedValue([{ _id: '2024-01-01', count: 2 }]);

      await getActivityStats(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          period: 'month',
          dailyActiveUsers: expect.any(Array),
          newProperties: expect.any(Array),
          newInterests: expect.any(Array)
        })
      }));
    });
  });

  describe('💚 getSystemHealth', () => {
    test('✅ should return system health', async () => {
      const originalConnection = mongoose.connection.readyState;
      mongoose.connection.readyState = 1;

      await getSystemHealth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          status: 'healthy',
          database: expect.objectContaining({ status: 'connected' })
        })
      }));

      mongoose.connection.readyState = originalConnection;
    });
  });
});
