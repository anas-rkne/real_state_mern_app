// backend/tests/unit/city.test.js

const City = require('../../src/models/City');
const Property = require('../../src/models/Property');
const {
  getCities,
  getCityById,
  getCityStats,
  getTopCities,
  getFeaturedCities,
  searchCities,
  createCity,
  updateCity,
  deleteCity,
  addCityArea,
  removeCityArea,
  updateCityStats
} = require('../../src/controllers/cityController');

// Mock dependencies
jest.mock('../../src/models/City');
jest.mock('../../src/models/Property');

describe('🏙️ City Controller - Unit Tests', () => {
  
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

  // ==================== 1. اختبار جلب المدن ====================
  describe('📋 getCities', () => {
    
    test('✅ should return all active cities with pagination', async () => {
      req.query = { page: '1', limit: '20' };
      
      const mockCities = [
        { _id: '1', name: 'دمشق', nameAr: 'دمشق', propertyCount: 150 },
        { _id: '2', name: 'حلب', nameAr: 'حلب', propertyCount: 89 }
      ];
      
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue(mockCities)
      };
      City.find.mockReturnValue(mockQuery);
      City.countDocuments.mockResolvedValue(14);
      
      await getCities(req, res, next);
      
      expect(City.find).toHaveBeenCalledWith({ isActive: true });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 2,
        total: 14
      }));
    });
    
    test('✅ should filter by search term', async () => {
      req.query = { search: 'دمشق' };
      
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue([])
      };
      City.find.mockReturnValue(mockQuery);
      City.countDocuments.mockResolvedValue(1);
      
      await getCities(req, res, next);
      
      expect(City.find).toHaveBeenCalledWith({
        isActive: true,
        $or: [
          { name: { $regex: 'دمشق', $options: 'i' } },
          { nameAr: { $regex: 'دمشق', $options: 'i' } },
          { region: { $regex: 'دمشق', $options: 'i' } }
        ]
      });
    });
    
    test('✅ should filter by featured', async () => {
      req.query = { featured: 'true' };
      
      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue([])
      };
      City.find.mockReturnValue(mockQuery);
      City.countDocuments.mockResolvedValue(6);
      
      await getCities(req, res, next);
      
      expect(City.find).toHaveBeenCalledWith({ isActive: true, featured: true });
    });
  });

  // ==================== 2. اختبار جلب مدينة محددة ====================
  describe('🔍 getCityById', () => {
    
    test('✅ should return city details with stats', async () => {
      req.params = { id: 'city-1' };
      
      const mockCity = {
        _id: 'city-1',
        name: 'دمشق',
        nameAr: 'دمشق',
        propertyCount: 150,
        averagePrice: 500000000,
        incrementViews: jest.fn().mockResolvedValue(true),
        getPropertyStatsByType: jest.fn().mockResolvedValue({
          sale: { count: 120, avgPrice: 550000000 },
          rent: { count: 30, avgPrice: 2500000 }
        }),
        getPopularAreas: jest.fn().mockResolvedValue([
          { _id: 'المالكي', count: 45, avgPrice: 600000000 },
          { _id: 'أبو رمانة', count: 30, avgPrice: 550000000 }
        ]),
        getPriceRange: jest.fn().mockResolvedValue({ min: 100000000, max: 1000000000, avg: 500000000 }),
        toObject: jest.fn().mockReturnValue({ _id: 'city-1', name: 'دمشق' })
      };
      
      City.findById.mockResolvedValue(mockCity);
      
      await getCityById(req, res, next);
      
      expect(mockCity.incrementViews).toHaveBeenCalled();
      expect(mockCity.getPropertyStatsByType).toHaveBeenCalled();
      expect(mockCity.getPopularAreas).toHaveBeenCalledWith(5);
      expect(mockCity.getPriceRange).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          propertyStats: expect.any(Object),
          popularAreas: expect.any(Array),
          priceRange: expect.any(Object)
        })
      }));
    });
    
    test('❌ should return 404 if city not found', async () => {
      req.params = { id: 'non-existent' };
      City.findById.mockResolvedValue(null);
      
      await getCityById(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'City not found'
      }));
    });
  });

  // ==================== 3. اختبار أفضل المدن ====================
  describe('🏆 getTopCities', () => {
    
    test('✅ should return top cities by property count', async () => {
      req.query = { limit: '5' };
      
      const mockCities = [
        { name: 'دمشق', propertyCount: 150 },
        { name: 'حلب', propertyCount: 89 },
        { name: 'حمص', propertyCount: 67 }
      ];
      
      City.getTopCities = jest.fn().mockResolvedValue(mockCities);
      
      await getTopCities(req, res, next);
      
      expect(City.getTopCities).toHaveBeenCalledWith(5);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 3,
        data: mockCities
      }));
    });
  });

  // ==================== 4. اختبار إنشاء مدينة (Admin) ====================
  describe('➕ createCity (Admin)', () => {
    
    beforeEach(() => {
      req.user = { role: 'admin' };
      req.body = {
        name: 'damascus',
        nameAr: 'دمشق',
        region: 'دمشق',
        areas: ['المالكي', 'أبو رمانة', 'الربوة'],
        coordinates: [36.2765, 33.5138],
        featured: true
      };
    });
    
    test('✅ should create city successfully', async () => {
      City.findOne.mockResolvedValue(null);
      
      const mockCity = {
        _id: 'new-city',
        name: 'damascus',
        nameAr: 'دمشق',
        region: 'دمشق',
        areas: ['المالكي', 'أبو رمانة', 'الربوة'],
        isActive: true,
        featured: true
      };
      City.create.mockResolvedValue(mockCity);
      
      await createCity(req, res, next);
      
      expect(City.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'City created successfully',
        data: mockCity
      }));
    });
    
    test('❌ should return error if city already exists', async () => {
      City.findOne.mockResolvedValue({ _id: 'existing-city' });
      
      await createCity(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'City already exists with this name'
      }));
    });
  });
});