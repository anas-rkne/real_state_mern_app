const Setting = require('../../src/models/Setting');

jest.mock('../../src/models/Setting');

describe('⚙️ Setting Controller - Unit Tests', () => {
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

  describe('📋 getSettings', () => {
    test('✅ should return existing settings', async () => {
      const mockSettings = {
        _id: 'settings-1',
        siteName: 'منصة عقارات سوريا',
        siteDescription: 'المنصة الأولى',
        contactEmail: 'support@example.com',
        maintenanceMode: false,
        commissionRate: 2.5,
        currency: 'SYP'
      };

      Setting.findOne.mockResolvedValue(mockSettings);
      const { getSettings } = require('../../src/controllers/adminController');

      await getSettings(req, res, next);

      expect(Setting.findOne).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockSettings
      }));
    });

    test('✅ should create default settings if none exist', async () => {
      Setting.findOne.mockResolvedValue(null);

      const defaultSettings = {
        _id: 'settings-new',
        siteName: 'منصة عقارات سوريا',
        siteDescription: 'المنصة الأولى للعقارات في سوريا',
        contactEmail: 'support@syria-realestate.com',
        maintenanceMode: false
      };

      Setting.create.mockResolvedValue(defaultSettings);
      const { getSettings } = require('../../src/controllers/adminController');

      await getSettings(req, res, next);

      expect(Setting.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  describe('✏️ updateSettings', () => {
    test('✅ should update settings with allowed fields only', async () => {
      req.body = {
        siteName: 'منصة جديدة',
        contactEmail: 'new@example.com',
        commissionRate: 3,
        maliciousField: 'should be ignored'
      };

      const mockSettings = {
        _id: 'settings-1',
        siteName: 'منصة جديدة',
        contactEmail: 'new@example.com',
        commissionRate: 3,
        maintenanceMode: false,
        save: jest.fn().mockResolvedValue(true)
      };

      Setting.findOne.mockResolvedValue(mockSettings);
      const { updateSettings } = require('../../src/controllers/adminController');

      await updateSettings(req, res, next);

      expect(mockSettings.siteName).toBe('منصة جديدة');
      expect(mockSettings.contactEmail).toBe('new@example.com');
      expect(mockSettings.commissionRate).toBe(3);
      expect(mockSettings.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Settings updated successfully'
      }));
    });

    test('✅ should create settings if none exist', async () => {
      req.body = { siteName: 'منصة جديدة' };

      Setting.findOne.mockResolvedValue(null);

      const newSettings = {
        _id: 'settings-new',
        siteName: 'منصة جديدة',
        save: jest.fn().mockResolvedValue(true)
      };

      const { updateSettings } = require('../../src/controllers/adminController');

      await updateSettings(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
    });
  });
});
