const Category = require('../../src/models/Category');
const Property = require('../../src/models/Property');
const {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryStats
} = require('../../src/controllers/categoryController');

jest.mock('../../src/models/Category');
jest.mock('../../src/models/Property');

describe('🏷️ Category Controller - Unit Tests', () => {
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

  describe('📋 getCategories', () => {
    test('✅ should return all active categories with property counts', async () => {
      req.query = { isActive: 'true' };

      const mockCategories = [
        { _id: 'cat-1', name: 'apartment', nameAr: 'شقة', toObject: () => ({ _id: 'cat-1', name: 'apartment' }) },
        { _id: 'cat-2', name: 'villa', nameAr: 'فيلا', toObject: () => ({ _id: 'cat-2', name: 'villa' }) }
      ];

      const mockQuery = {
        sort: jest.fn().mockResolvedValue(mockCategories)
      };
      Category.find.mockReturnValue(mockQuery);
      Property.countDocuments.mockResolvedValue(5);

      await getCategories(req, res, next);

      expect(Category.find).toHaveBeenCalledWith({ isActive: true });
      expect(Property.countDocuments).toHaveBeenCalledTimes(2);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 2,
        data: expect.arrayContaining([
          expect.objectContaining({ propertyCount: 5 })
        ])
      }));
    });

    test('✅ should return empty array when no categories', async () => {
      const mockQuery = {
        sort: jest.fn().mockResolvedValue([])
      };
      Category.find.mockReturnValue(mockQuery);

      await getCategories(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 0,
        data: []
      }));
    });
  });

  describe('🔍 getCategoryById', () => {
    test('✅ should return category with properties', async () => {
      req.params = { id: 'cat-1' };

      const mockCategory = {
        _id: 'cat-1',
        name: 'apartment',
        nameAr: 'شقة',
        toObject: () => ({ _id: 'cat-1', name: 'apartment' })
      };

      const mockProperties = [
        { _id: 'prop-1', title: 'شقة للبيع', price: 100000 },
        { _id: 'prop-2', title: 'شقة للإيجار', price: 50000 }
      ];

      const mockQuery = {
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue(mockProperties)
      };
      Category.findById.mockResolvedValue(mockCategory);
      Property.find.mockReturnValue(mockQuery);
      Property.countDocuments.mockResolvedValue(2);

      await getCategoryById(req, res, next);

      expect(Category.findById).toHaveBeenCalledWith('cat-1');
      expect(Property.countDocuments).toHaveBeenCalledWith({
        category: 'cat-1',
        status: 'published'
      });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          propertyCount: 2,
          recentProperties: mockProperties
        })
      }));
    });

    test('❌ should return 404 if category not found', async () => {
      req.params = { id: 'non-existent' };
      Category.findById.mockResolvedValue(null);

      await getCategoryById(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Category not found'
      }));
    });
  });

  describe('➕ createCategory', () => {
    test('✅ should create category successfully', async () => {
      req.body = {
        name: 'shop',
        nameAr: 'محل تجاري',
        icon: '🏪',
        color: '#e74c3c'
      };

      Category.findOne.mockResolvedValue(null);
      const mockCategory = {
        _id: 'cat-new',
        name: 'shop',
        nameAr: 'محل تجاري',
        icon: '🏪',
        color: '#e74c3c',
        description: '',
        sortOrder: 0,
        isActive: true
      };
      Category.create.mockResolvedValue(mockCategory);

      await createCategory(req, res, next);

      expect(Category.findOne).toHaveBeenCalledWith({
        $or: [{ name: 'shop' }, { nameAr: 'محل تجاري' }]
      });
      expect(Category.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Category created successfully',
        data: mockCategory
      }));
    });

    test('❌ should return 400 if category name already exists', async () => {
      req.body = { name: 'shop', nameAr: 'محل تجاري' };
      Category.findOne.mockResolvedValue({ _id: 'existing', name: 'shop' });

      await createCategory(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Category already exists'
      }));
    });
  });

  describe('✏️ updateCategory', () => {
    test('✅ should update category successfully', async () => {
      req.params = { id: 'cat-1' };
      req.body = { name: 'villa', nameAr: 'فيلا', isActive: false };

      const mockCategory = {
        _id: 'cat-1',
        name: 'apartment',
        nameAr: 'شقة',
        icon: '🏠',
        color: '#3498db',
        description: '',
        sortOrder: 0,
        isActive: true,
        save: jest.fn().mockResolvedValue(true)
      };

      Category.findById.mockResolvedValue(mockCategory);

      await updateCategory(req, res, next);

      expect(mockCategory.name).toBe('villa');
      expect(mockCategory.nameAr).toBe('فيلا');
      expect(mockCategory.isActive).toBe(false);
      expect(mockCategory.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Category updated successfully'
      }));
    });

    test('❌ should return 404 if category not found', async () => {
      req.params = { id: 'non-existent' };
      Category.findById.mockResolvedValue(null);

      await updateCategory(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('🗑️ deleteCategory', () => {
    test('✅ should delete category successfully', async () => {
      req.params = { id: 'cat-1' };

      const mockCategory = {
        _id: 'cat-1',
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      Category.findById.mockResolvedValue(mockCategory);
      Property.countDocuments.mockResolvedValue(0);

      await deleteCategory(req, res, next);

      expect(Property.countDocuments).toHaveBeenCalledWith({ category: 'cat-1' });
      expect(mockCategory.deleteOne).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Category deleted successfully'
      }));
    });

    test('❌ should return 400 if category has properties', async () => {
      req.params = { id: 'cat-1' };

      const mockCategory = { _id: 'cat-1' };
      Category.findById.mockResolvedValue(mockCategory);
      Property.countDocuments.mockResolvedValue(5);

      await deleteCategory(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.stringContaining('Cannot delete category with 5 associated properties')
      }));
    });

    test('❌ should return 404 if category not found', async () => {
      req.params = { id: 'non-existent' };
      Category.findById.mockResolvedValue(null);

      await deleteCategory(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('📊 getCategoryStats', () => {
    test('✅ should return category statistics', async () => {
      const mockCategories = [
        { _id: 'cat-1', name: 'apartment', nameAr: 'شقة', icon: '🏠', color: '#3498db' },
        { _id: 'cat-2', name: 'villa', nameAr: 'فيلا', icon: '🏡', color: '#2ecc71' }
      ];

      Category.find.mockResolvedValue(mockCategories);
      Property.countDocuments.mockResolvedValue(3);
      Property.aggregate.mockResolvedValue([{ _id: null, avg: 150000 }]);

      await getCategoryStats(req, res, next);

      expect(Category.find).toHaveBeenCalledWith({ isActive: true });
      expect(Property.aggregate).toHaveBeenCalledTimes(2);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.arrayContaining([
          expect.objectContaining({ propertyCount: 3, averagePrice: 150000 })
        ])
      }));
    });

    test('✅ should handle empty categories', async () => {
      Category.find.mockResolvedValue([]);

      await getCategoryStats(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: []
      }));
    });
  });
});
