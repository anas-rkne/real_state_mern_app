// backend/tests/unit/property.test.js

const Property = require('../../src/models/Property');
const Interest = require('../../src/models/Interest');
const Conversation = require('../../src/models/Conversation');
const User = require('../../src/models/User');
const { 
  createProperty,
  getProperties,
  getPropertyById,
  updateProperty,
  deleteProperty,
  publishProperty,
  changePropertyStatus,
  getMyProperties,
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  toggleFeatured,
  isValidTransition,
  updateCityStats
} = require('../../src/controllers/propertyController');

// Mock dependencies
jest.mock('../../src/models/Property');
jest.mock('../../src/models/Interest');
jest.mock('../../src/models/Conversation');
jest.mock('../../src/models/User');
jest.mock('../../src/middleware/uploadMiddleware');

describe('🏠 Property Controller - Unit Tests', () => {
  
  let req, res, next;
  
  beforeEach(() => {
    req = { body: {}, params: {}, query: {}, user: null, files: null, app: { get: jest.fn() } };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  // ==================== 1. اختبار إنشاء عقار ====================
  describe('➕ createProperty', () => {
    
    beforeEach(() => {
      req.user = { id: 'owner-id', phone: '0999123456', email: 'owner@example.com' };
      req.body = {
        title: 'فيلا فاخرة للبيع',
        description: 'وصف تفصيلي للعقار...',
        price: '500000000',
        type: 'sale',
        location: JSON.stringify({ city: 'دمشق', area: 'المالكي' }),
        specs: JSON.stringify({ rooms: 5, bathrooms: 4, area: 450 }),
        features: JSON.stringify(['مسبح', 'حديقة']),
        contactPhone: '0999888777',
        contactEmail: 'contact@example.com',
        isNegotiable: 'true'
      };
      req.files = [{ path: '/temp/img1.jpg' }, { path: '/temp/img2.jpg' }];
    });
    
    test('✅ should create property successfully with images', async () => {
      req.user.incrementPropertiesCount = jest.fn().mockResolvedValue(true);
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        title: 'فيلا فاخرة للبيع',
        status: 'draft',
        save: jest.fn().mockResolvedValue(true),
      };
      
      Property.create.mockResolvedValue(mockProperty);
      Property.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockProperty)
      });
      
      const mockProcessImage = jest.fn().mockResolvedValue({ 
        main: 'uploads/properties/image.webp' 
      });
      require('../../src/middleware/uploadMiddleware').processPropertyImage = mockProcessImage;
      
      await createProperty(req, res, next);
      
      expect(Property.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: expect.any(String)
      }));
    });
    
    test('✅ should create property without images', async () => {
      req.files = null;
      req.user.incrementPropertiesCount = jest.fn().mockResolvedValue(true);
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        title: 'فيلا فاخرة للبيع',
        images: [],
        thumbnail: null,
        save: jest.fn()
      };
      
      Property.create.mockResolvedValue(mockProperty);
      Property.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockProperty)
      });
      
      await createProperty(req, res, next);
      
      expect(Property.create).toHaveBeenCalledWith(expect.objectContaining({
        images: [],
        thumbnail: null
      }));
    });
    
    test('✅ should create rent property with rentPeriod and deposit', async () => {
      req.body.type = 'rent';
      req.body.rentPeriod = 'monthly';
      req.body.deposit = '50000';
      req.user.incrementPropertiesCount = jest.fn().mockResolvedValue(true);
      
      const mockProperty = { _id: 'rent-property-id', type: 'rent', save: jest.fn() };
      Property.create.mockResolvedValue(mockProperty);
      Property.findById.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockProperty)
      });
      
      await createProperty(req, res, next);
      
      expect(Property.create).toHaveBeenCalledWith(expect.objectContaining({
        type: 'rent',
        rentPeriod: 'monthly',
        deposit: 50000
      }));
    });
    
    test('❌ should return error if required fields are missing', async () => {
      req.body = { title: 'فيلا' }; // Missing description, price, etc.
      
      await createProperty(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.any(String)
      }));
    });
    
    test('❌ should return error if area is missing', async () => {
      req.body.specs = JSON.stringify({ rooms: 5, bathrooms: 4 }); // Missing area
      
      await createProperty(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: expect.any(String)
      }));
    });
    
    test('❌ should handle validation errors', async () => {
      const validationError = new Error('Validation failed');
      validationError.name = 'ValidationError';
      validationError.errors = {
        title: { message: 'Title is required' }
      };
      
      Property.create.mockRejectedValue(validationError);
      
      await createProperty(req, res, next);
      
      expect(next).toHaveBeenCalledWith(validationError);
    });
  });

  // ==================== 2. اختبار جلب العقارات ====================
  describe('📋 getProperties', () => {
    
    test('✅ should return paginated properties with default filters', async () => {
      req.query = { page: '1', limit: '10' };
      req.user = null;
      
      const mockProperties = [
        { _id: '1', title: 'عقار 1', status: 'published' },
        { _id: '2', title: 'عقار 2', status: 'published' }
      ];
      
      Property.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue(mockProperties)
      });
      Property.countDocuments.mockResolvedValue(10);
      
      await getProperties(req, res);
      
      expect(Property.find).toHaveBeenCalledWith({ status: 'published' });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 2,
        total: 10
      }));
    });
    
    test('✅ should apply city filter', async () => {
      req.query = { city: 'دمشق' };
      req.user = null;
      
      Property.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue([])
      });
      Property.countDocuments.mockResolvedValue(0);
      
      await getProperties(req, res);
      
      expect(Property.find).toHaveBeenCalledWith({
        status: 'published',
        'location.city': { $regex: new RegExp('دمشق', 'i') }
      });
    });
    
    test('✅ should apply price range filter', async () => {
      req.query = { minPrice: '1000000', maxPrice: '5000000' };
      req.user = null;
      
      Property.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue([])
      });
      Property.countDocuments.mockResolvedValue(0);
      
      await getProperties(req, res);
      
      expect(Property.find).toHaveBeenCalledWith({
        status: 'published',
        price: { $gte: 1000000, $lte: 5000000 }
      });
    });
    
    test('✅ should apply area range filter', async () => {
      req.query = { minArea: '100', maxArea: '500' };
      req.user = null;
      
      Property.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue([])
      });
      Property.countDocuments.mockResolvedValue(0);
      
      await getProperties(req, res);
      
      expect(Property.find).toHaveBeenCalledWith({
        status: 'published',
        'specs.area': { $gte: 100, $lte: 500 }
      });
    });
    
    test('✅ should apply rooms filter', async () => {
      req.query = { rooms: '3' };
      req.user = null;
      
      Property.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue([])
      });
      Property.countDocuments.mockResolvedValue(0);
      
      await getProperties(req, res);
      
      expect(Property.find).toHaveBeenCalledWith({
        status: 'published',
        'specs.rooms': { $gte: 3 }
      });
    });
    
    test('✅ should ignore unsupported features filter', async () => {
      req.query = { features: ['مسبح', 'حديقة'] };
      req.user = null;
      
      Property.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue([])
      });
      Property.countDocuments.mockResolvedValue(0);
      
      await getProperties(req, res);
      
      // Controller doesn't support features filter; should default to published only
      expect(Property.find).toHaveBeenCalledWith({
        status: 'published'
      });
    });
    
    test('✅ should apply text search', async () => {
      req.query = { search: 'فيلا' };
      req.user = null;
      
      Property.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue([])
      });
      Property.countDocuments.mockResolvedValue(0);
      
      await getProperties(req, res);
      
      expect(Property.find).toHaveBeenCalledWith({
        status: 'published',
        $text: { $search: 'فيلا' }
      });
    });
    
    test('✅ should show all statuses for admin users', async () => {
      req.query = {};
      req.user = { role: 'admin' };
      
      Property.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue([])
      });
      Property.countDocuments.mockResolvedValue(0);
      
      await getProperties(req, res);
      
      expect(Property.find).toHaveBeenCalledWith({}); // No status filter for admin
    });
    
    test('✅ should apply sort by price ascending', async () => {
      req.query = { sort: 'price' };
      req.user = null;
      
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue([])
      };
      Property.find.mockReturnValue(mockQuery);
      Property.countDocuments.mockResolvedValue(0);
      
      await getProperties(req, res);
      
      expect(mockQuery.sort).toHaveBeenCalledWith('price');
    });
    
    test('✅ should apply sort by price descending', async () => {
      req.query = { sort: '-price' };
      req.user = null;
      
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockResolvedValue([])
      };
      Property.find.mockReturnValue(mockQuery);
      Property.countDocuments.mockResolvedValue(0);
      
      await getProperties(req, res);
      
      expect(mockQuery.sort).toHaveBeenCalledWith('-price');
    });
  });

  // ==================== 3. اختبار جلب عقار محدد ====================
  describe('🔍 getPropertyById', () => {
    
    test('✅ should return property details successfully', async () => {
      req.params = { id: '69d83dee1ec310f1de4fa3aa' };
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        title: 'فيلا فاخرة',
        price: 500000000,
        views: 100,
        save: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({})
      };
      
      // Create a thenable mock that supports .populate() chaining
      const mockPromise = Promise.resolve(mockProperty);
      mockPromise.populate = jest.fn().mockReturnValue(mockPromise);
      Property.findById.mockReturnValue(mockPromise);
      Interest.countDocuments.mockResolvedValue(5);
      
      await getPropertyById(req, res, next);
      
      expect(Property.findById).toHaveBeenCalledWith('69d83dee1ec310f1de4fa3aa');
      expect(mockProperty.views).toBe(101); // Views incremented
      expect(res.status).toHaveBeenCalledWith(200);
    });
    
    test('❌ should return 404 if property not found', async () => {
      req.params = { id: 'non-existent-id' };
      
      const mockPromise = Promise.resolve(null);
      mockPromise.populate = jest.fn().mockReturnValue(mockPromise);
      Property.findById.mockReturnValue(mockPromise);
      
      await getPropertyById(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Property not found'
      }));
    });
    
    test('✅ should include interests count in response', async () => {
      req.params = { id: '69d83dee1ec310f1de4fa3aa' };
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        title: 'فيلا فاخرة',
        views: 0,
        save: jest.fn().mockResolvedValue(true),
        toObject: jest.fn().mockReturnValue({ _id: '69d83dee1ec310f1de4fa3aa' })
      };
      
      const mockPromise = Promise.resolve(mockProperty);
      mockPromise.populate = jest.fn().mockReturnValue(mockPromise);
      Property.findById.mockReturnValue(mockPromise);
      Interest.countDocuments.mockResolvedValue(8);
      
      await getPropertyById(req, res, next);
      
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({
          interestsCount: 8
        })
      }));
    });
  });

  // ==================== 4. اختبار تحديث عقار ====================
  describe('✏️ updateProperty', () => {
    
    beforeEach(() => {
      req.params = { id: '69d83dee1ec310f1de4fa3aa' };
      req.user = { id: 'owner-id', role: 'user' };
      req.body = {
        title: 'عنوان محدث',
        price: '450000000',
        description: 'وصف محدث'
      };
    });
    
    test('✅ should update property successfully (owner)', async () => {
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'draft',
        location: { city: 'دمشق' }
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      const updatedProperty = { ...mockProperty, title: 'عنوان محدث' };
      Property.findByIdAndUpdate.mockReturnValue({
        populate: jest.fn().mockResolvedValue(updatedProperty)
      });
      
      await updateProperty(req, res, next);
      
      expect(Property.findByIdAndUpdate).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: updatedProperty
      }));
    });
    
    test('✅ should allow admin to update any property', async () => {
      req.user = { id: 'admin-id', role: 'admin' };
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'other-owner',
        status: 'draft',
        location: { city: 'دمشق' }
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      Property.findByIdAndUpdate.mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockProperty)
      });
      
      await updateProperty(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(200);
    });
    
    test('❌ should return 403 if user is not owner and not admin', async () => {
      req.user = { id: 'other-user', role: 'user' };
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'draft'
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      await updateProperty(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized to update this property'
      }));
    });
    
    test('❌ should not allow update if property is sold', async () => {
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'sold'
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      await updateProperty(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Cannot update property with status: sold. Only draft and published properties can be updated.'
      }));
    });
    
    test('❌ should return 404 if property not found', async () => {
      Property.findById.mockResolvedValue(null);
      
      await updateProperty(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Property not found'
      }));
    });
  });

  // ==================== 5. اختبار حذف عقار ====================
  describe('🗑️ deleteProperty', () => {
    
    beforeEach(() => {
      req.params = { id: '69d83dee1ec310f1de4fa3aa' };
      req.user = { id: 'owner-id', role: 'user' };
    });
    
    test('✅ should soft delete property successfully (owner)', async () => {
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'published',
        location: { city: 'دمشق' },
        save: jest.fn().mockResolvedValue(true)
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      Interest.updateMany.mockResolvedValue({ modifiedCount: 3 });
      Conversation.updateMany.mockResolvedValue({ modifiedCount: 2 });
      
      const mockOwner = { decrementPropertiesCount: jest.fn().mockResolvedValue(true) };
      User.findById.mockResolvedValue(mockOwner);
      
      await deleteProperty(req, res);
      
      expect(mockProperty.status).toBe('archived');
      expect(mockProperty.save).toHaveBeenCalled();
      expect(Interest.updateMany).toHaveBeenCalled();
      expect(Conversation.updateMany).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Property archived successfully'
      }));
    });
    
    test('❌ should return 403 if user is not owner', async () => {
      req.user = { id: 'other-user', role: 'user' };
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id'
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      await deleteProperty(req, res);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized to delete this property'
      }));
    });
  });

  // ==================== 6. اختبار نشر عقار ====================
  describe('📢 publishProperty', () => {
    
    beforeEach(() => {
      req.params = { id: '69d83dee1ec310f1de4fa3aa' };
      req.user = { id: 'owner-id', role: 'user' };
    });
    
    test('✅ should publish draft property successfully', async () => {
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'draft',
        title: 'عقار للبيع',
        price: 500000000,
        location: { city: 'دمشق', area: 'المالكي' },
        images: ['image1.jpg'],
        specs: { area: 450 },
        save: jest.fn().mockResolvedValue(true)
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      const mockOwner = { propertiesCount: 2, save: jest.fn().mockResolvedValue(true) };
      User.findById.mockResolvedValue(mockOwner);
      Property.countDocuments.mockResolvedValue(3);
      
      await publishProperty(req, res);
      
      expect(mockProperty.status).toBe('published');
      expect(mockProperty.publishedAt).toBeDefined();
      expect(mockProperty.expiresAt).toBeDefined();
      expect(mockProperty.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Property published successfully'
      }));
    });
    
    test('❌ should return 403 if user is not owner', async () => {
      req.user = { id: 'other-user', role: 'user' };
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'draft'
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      await publishProperty(req, res);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Only the property owner can publish this property'
      }));
    });
    
    test('❌ should return error if property is not draft', async () => {
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'published'
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      await publishProperty(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Cannot publish property with status: published. Only draft properties can be published.'
      }));
    });
    
    test('❌ should return error if required fields are missing', async () => {
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'draft',
        title: 'عقار', // Has title
        // Missing price, location, images, specs.area
        save: jest.fn()
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      await publishProperty(req, res);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Cannot publish property. Missing required fields:'
      }));
    });
  });

  // ==================== 7. اختبار تغيير حالة العقار ====================
  describe('🔄 changePropertyStatus', () => {
    
    beforeEach(() => {
      req.params = { id: '69d83dee1ec310f1de4fa3aa' };
      req.user = { id: 'owner-id', role: 'user' };
      req.body = { newStatus: 'negotiation' };
    });
    
    test('✅ should change status from published to negotiation', async () => {
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'published',
        location: { city: 'دمشق' },
        save: jest.fn().mockResolvedValue(true)
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      Interest.findOne.mockResolvedValue({ _id: 'interest-id' }); // Has pending interest
      
      await changePropertyStatus(req, res, next);
      
      expect(mockProperty.status).toBe('negotiation');
      expect(mockProperty.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Property status changed from published to negotiation'
      }));
    });
    
    test('✅ should change status from negotiation to reserved', async () => {
      req.body = { newStatus: 'reserved' };
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'negotiation',
        location: { city: 'دمشق' },
        save: jest.fn().mockResolvedValue(true)
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      await changePropertyStatus(req, res, next);
      
      expect(mockProperty.status).toBe('reserved');
      expect(res.status).toHaveBeenCalledWith(200);
    });
    
    test('✅ should change status from reserved to sold', async () => {
      req.body = { newStatus: 'sold' };
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'reserved',
        type: 'sale',
        location: { city: 'دمشق' },
        save: jest.fn().mockResolvedValue(true)
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      Interest.updateMany.mockResolvedValue({ modifiedCount: 2 });
      Conversation.updateMany.mockResolvedValue({ modifiedCount: 1 });
      
      await changePropertyStatus(req, res, next);
      
      expect(mockProperty.status).toBe('sold');
      expect(Interest.updateMany).toHaveBeenCalled();
      expect(Conversation.updateMany).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });
    
    test('❌ should return error for invalid status transition', async () => {
      req.body = { newStatus: 'sold' }; // Can't go from published to sold directly
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'published',
        location: { city: 'دمشق' }
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      await changePropertyStatus(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Invalid status transition from published to sold'
      }));
    });
    
    test('❌ should return error if newStatus is not provided', async () => {
      req.body = {};
      
      await changePropertyStatus(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Please provide newStatus'
      }));
    });
    
    test('❌ should return error if user is not authorized', async () => {
      req.user = { id: 'other-user', role: 'user' };
      
      const mockProperty = {
        _id: '69d83dee1ec310f1de4fa3aa',
        owner: 'owner-id',
        status: 'published'
      };
      
      Property.findById.mockResolvedValue(mockProperty);
      
      await changePropertyStatus(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized to change property status'
      }));
    });
  });

  // ==================== 8. اختبار المفضلة ====================
  describe('❤️ Favorites Management', () => {
    
    beforeEach(() => {
      req.params = { id: '69d83dee1ec310f1de4fa3aa' };
      req.user = { id: 'user-id', favorites: [], isFavorite: jest.fn().mockReturnValue(false), save: jest.fn().mockResolvedValue(true) };
    });
    
    describe('addToFavorites', () => {
      
      test('✅ should add property to favorites', async () => {
        const mockProperty = {
          _id: '69d83dee1ec310f1de4fa3aa',
          owner: 'owner-id',
          favoritedBy: [],
          save: jest.fn().mockResolvedValue(true)
        };
        
        Property.findById.mockResolvedValue(mockProperty);
        
        await addToFavorites(req, res, next);
        
        expect(req.user.favorites).toContain('69d83dee1ec310f1de4fa3aa');
        expect(mockProperty.favoritedBy).toContain('user-id');
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
          success: true,
          message: 'Property added to favorites'
        }));
      });
      
    test('❌ should return error if property already in favorites', async () => {
      req.user.favorites = ['69d83dee1ec310f1de4fa3aa'];
      req.user.isFavorite = jest.fn().mockReturnValue(true);
      
        const mockProperty = {
          _id: '69d83dee1ec310f1de4fa3aa',
          owner: 'owner-id',
          favoritedBy: []
        };
        Property.findById.mockResolvedValue(mockProperty);
        
        await addToFavorites(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
          success: false,
          message: 'Property already in favorites'
        }));
      });
      
      test('❌ should return error if property not found', async () => {
        Property.findById.mockResolvedValue(null);
        
        await addToFavorites(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
          success: false,
          message: 'Property not found'
        }));
      });
    });
    
    describe('removeFromFavorites', () => {
      
      test('✅ should remove property from favorites', async () => {
        req.user.favorites = ['69d83dee1ec310f1de4fa3aa', 'another-id'];
        req.user.save = jest.fn().mockResolvedValue(true);
        
        const mockProperty = {
          _id: '69d83dee1ec310f1de4fa3aa',
          favoritedBy: ['user-id', 'other-user'],
          save: jest.fn().mockResolvedValue(true)
        };
        
        Property.findById.mockResolvedValue(mockProperty);
        
        await removeFromFavorites(req, res, next);
        
        expect(req.user.favorites).not.toContain('69d83dee1ec310f1de4fa3aa');
        expect(req.user.favorites).toContain('another-id');
        expect(mockProperty.favoritedBy).not.toContain('user-id');
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
          success: true,
          message: 'Property removed from favorites'
        }));
      });
    });
    
    describe('getFavorites', () => {
      
      test('✅ should return user favorite properties', async () => {
        req.user = { id: 'user-id' };
        
        const mockUser = {
          favorites: [
            { _id: '1', title: 'عقار 1' },
            { _id: '2', title: 'عقار 2' }
          ]
        };
        
        User.findById.mockReturnValue({
          populate: jest.fn().mockResolvedValue(mockUser)
        });
        
        await getFavorites(req, res, next);
        
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
          success: true,
          count: 2,
          data: mockUser.favorites
        }));
      });
    });
  });

  // ==================== 9. اختبار دالة التحقق من انتقال الحالة ====================
  describe('✅ isValidTransition', () => {
    
    test('should return true for valid transitions', () => {
      expect(isValidTransition('draft', 'published')).toBe(true);
      expect(isValidTransition('draft', 'archived')).toBe(true);
      expect(isValidTransition('published', 'negotiation', true)).toBe(true);
      expect(isValidTransition('published', 'archived')).toBe(true);
      expect(isValidTransition('negotiation', 'reserved')).toBe(true);
      expect(isValidTransition('negotiation', 'published')).toBe(true);
      expect(isValidTransition('negotiation', 'archived')).toBe(true);
      expect(isValidTransition('reserved', 'sold')).toBe(true);
      expect(isValidTransition('reserved', 'rented')).toBe(true);
      expect(isValidTransition('reserved', 'negotiation')).toBe(true);
      expect(isValidTransition('reserved', 'archived')).toBe(true);
      expect(isValidTransition('archived', 'draft')).toBe(true);
      expect(isValidTransition('archived', 'published')).toBe(true);
    });
    
    test('should return false for invalid transitions', () => {
      expect(isValidTransition('draft', 'sold')).toBe(false);
      expect(isValidTransition('draft', 'rented')).toBe(false);
      expect(isValidTransition('draft', 'negotiation')).toBe(false);
      expect(isValidTransition('published', 'sold')).toBe(false);
      expect(isValidTransition('published', 'rented')).toBe(false);
      expect(isValidTransition('published', 'negotiation', false)).toBe(false);
      expect(isValidTransition('sold', 'draft')).toBe(false);
      expect(isValidTransition('sold', 'published')).toBe(false);
      expect(isValidTransition('rented', 'draft')).toBe(false);
      expect(isValidTransition('rented', 'published')).toBe(false);
      expect(isValidTransition('negotiation', 'sold')).toBe(false);
      expect(isValidTransition('negotiation', 'rented')).toBe(false);
    });
  });
});