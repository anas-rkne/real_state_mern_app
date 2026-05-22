// src/services/searchService.js
const Property = require('../models/Property');

// ==================== HELPER FUNCTIONS ====================

// Build filter object from query parameters
// Build filter object from query parameters
// Build filter object from query parameters
const buildFilters = (filters, isAdmin = false) => {
  const filter = {};
  
  // Status filter
  if (isAdmin && filters.status) {
    filter.status = filters.status;
  } else {
    filter.status = 'published';
  }
  
  // ✅ City filter - بحث بسيط غير حساس لحالة الأحرف
  if (filters.city) {
    filter['location.city'] = { $regex: new RegExp(filters.city, 'i') };
  }
  
  // Area filter
  if (filters.area) {
    filter['location.area'] = { $regex: new RegExp(filters.area, 'i') };
  }
  
  // Property type
  if (filters.type) {
    filter.type = filters.type;
  }
  
  // Price range
  if (filters.minPrice || filters.maxPrice) {
    filter.price = {};
    if (filters.minPrice) filter.price.$gte = parseFloat(filters.minPrice);
    if (filters.maxPrice) filter.price.$lte = parseFloat(filters.maxPrice);
  }
  
  // Area range
  if (filters.minArea || filters.maxArea) {
    filter['specs.area'] = {};
    if (filters.minArea) filter['specs.area'].$gte = parseFloat(filters.minArea);
    if (filters.maxArea) filter['specs.area'].$lte = parseFloat(filters.maxArea);
  }
  
  // Rooms
  if (filters.rooms) {
    filter['specs.rooms'] = { $gte: parseInt(filters.rooms) };
  }
  
  // Bathrooms
  if (filters.bathrooms) {
    filter['specs.bathrooms'] = { $gte: parseInt(filters.bathrooms) };
  }
  
  // Features
  if (filters.features && filters.features.length > 0) {
    filter.features = { $all: filters.features };
  }
  
  // Featured
  if (filters.featured === 'true') {
    filter.isFeatured = true;
  }
  
  // Owner
  if (filters.ownerId) {
    filter.owner = filters.ownerId;
  }
  
  return filter;
};
// Build sort object
const buildSort = (sortBy, sortOrder = 'desc') => {
  const sort = {};
  
  switch (sortBy) {
    case 'price_asc':
      sort.price = 1;
      break;
    case 'price_desc':
      sort.price = -1;
      break;
    case 'date_asc':
      sort.createdAt = 1;
      break;
    case 'date_desc':
      sort.createdAt = -1;
      break;
    case 'views':
      sort.views = -1;
      break;
    case 'relevance':
    default:
      sort.createdAt = -1;
      break;
  }
  
  return sort;
};

// Build text search query
const buildTextSearch = (searchTerm) => {
  if (!searchTerm) return {};
  
  return {
    $or: [
      { title: { $regex: searchTerm, $options: 'i' } },
      { description: { $regex: searchTerm, $options: 'i' } },
      { 'location.city': { $regex: searchTerm, $options: 'i' } },
      { 'location.area': { $regex: searchTerm, $options: 'i' } },
      { features: { $regex: searchTerm, $options: 'i' } },
    ],
  };
};

// ==================== MAIN SEARCH FUNCTION ====================

// Search properties with filters and pagination
const searchProperties = async (filters = {}, pagination = {}, isAdmin = false) => {
  try {
    const {
      page = 1,
      limit = 20,
      sortBy = 'date_desc',
      searchTerm = null,
    } = pagination;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Build query
    let query = {};
    
    // Add filters
    const filterQuery = buildFilters(filters, isAdmin);
    query = { ...query, ...filterQuery };
    
    // Add text search
    if (searchTerm) {
      const textSearchQuery = buildTextSearch(searchTerm);
      query = { ...query, ...textSearchQuery };
    }
    
    // Build sort
    const sort = buildSort(sortBy);
    
    // Execute query
    const properties = await Property.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .populate('owner', 'name email phone avatar rating');
    
    const total = await Property.countDocuments(query);
    const totalPages = Math.ceil(total / limitNum);
    
    // Calculate price statistics for the results
    const priceStats = await Property.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
          avgPrice: { $avg: '$price' },
        },
      },
    ]);
    
    return {
      success: true,
      data: properties,
      count: properties.length,
      total,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
        limit: limitNum,
      },
      stats: {
        minPrice: priceStats[0]?.minPrice || 0,
        maxPrice: priceStats[0]?.maxPrice || 0,
        avgPrice: Math.round(priceStats[0]?.avgPrice || 0),
      },
    };
  } catch (error) {
    console.error('Search properties error:', error);
    throw error;
  }
};

// ==================== AUTOCOMPLETE SUGGESTIONS ====================

// Get property suggestions for autocomplete
const getPropertySuggestions = async (query, limit = 10) => {
  try {
    if (!query || query.length < 2) {
      return { success: true, data: [] };
    }
    
    const regex = new RegExp(query, 'i');
    
    // Search in titles
    const titleSuggestions = await Property.find({
      title: regex,
      status: 'published',
    })
      .select('title location.city price type images')
      .limit(limit)
      .lean();
    
    // Search in cities
    const citySuggestions = await Property.aggregate([
      {
        $match: {
          'location.city': regex,
          status: 'published',
        },
      },
      {
        $group: {
          _id: '$location.city',
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          name: '$_id',
          type: 'city',
          count: 1,
        },
      },
      { $limit: limit },
    ]);
    
    // Search in areas
    const areaSuggestions = await Property.aggregate([
      {
        $match: {
          'location.area': regex,
          status: 'published',
        },
      },
      {
        $group: {
          _id: '$location.area',
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          name: '$_id',
          type: 'area',
          count: 1,
        },
      },
      { $limit: limit },
    ]);
    
    // Format results
    const formattedTitles = titleSuggestions.map(p => ({
      id: p._id,
      name: p.title,
      type: 'property',
      location: p.location.city,
      price: p.price,
      image: p.images?.[0],
    }));
    
    const suggestions = {
      properties: formattedTitles.slice(0, 5),
      cities: citySuggestions.slice(0, 3),
      areas: areaSuggestions.slice(0, 3),
    };
    
    return {
      success: true,
      data: suggestions,
      total: formattedTitles.length + citySuggestions.length + areaSuggestions.length,
    };
  } catch (error) {
    console.error('Get property suggestions error:', error);
    throw error;
  }
};

// ==================== SIMILAR PROPERTIES ====================

// Helper function to build match condition for aggregation
const buildMatchCondition = (criteria) => {
  const key = Object.keys(criteria)[0];
  const value = criteria[key];
  
  if (key === 'features') {
    return { $gte: [{ $size: { $setIntersection: ['$features', value.$in] } }, 1] };
  }
  
  if (typeof value === 'object') {
    if (value.$gte && value.$lte) {
      return {
        $and: [
          { $gte: [`$${key}`, value.$gte] },
          { $lte: [`$${key}`, value.$lte] },
        ],
      };
    }
    if (value.$in) {
      return { $in: [`$${key}`, value.$in] };
    }
  }
  
  return { $eq: [`$${key}`, value] };
};

// Get similar properties based on city, type, price, features
const getSimilarProperties = async (propertyId, limit = 6) => {
  try {
    const property = await Property.findById(propertyId);
    
    if (!property) {
      throw new Error('Property not found');
    }
    
    // Build similarity criteria
    const similarityCriteria = [
      { 'location.city': property.location.city, weight: 0.4 },
      { type: property.type, weight: 0.2 },
      { price: { $gte: property.price * 0.7, $lte: property.price * 1.3 }, weight: 0.2 },
    ];
    
    if (property.features && property.features.length > 0) {
      similarityCriteria.push({ features: { $in: property.features }, weight: 0.15 });
    }
    
    similarityCriteria.push({ 'specs.area': { $gte: property.specs.area * 0.7, $lte: property.specs.area * 1.3 }, weight: 0.05 });
    
    // Find similar properties
    const similarProperties = await Property.find({
      _id: { $ne: property._id },
      status: 'published',
      'location.city': property.location.city,
    })
      .limit(limit)
      .populate('owner', 'name avatar rating');
    
    return {
      success: true,
      count: similarProperties.length,
      data: similarProperties,
    };
  } catch (error) {
    console.error('Get similar properties error:', error);
    throw error;
  }
};

// ==================== ADVANCED FILTERS ====================

// Get available filter options (for filter sidebar)
const getFilterOptions = async () => {
  try {
    const City = require('../models/City');
    
    // ✅ جلب جميع المدن النشطة من جدول المدن
    const allCities = await City.find({ isActive: true }).select('name nameAr').lean();
    
    const pipeline = [
      { $match: { status: 'published' } },
      {
        $facet: {
          citiesWithProperties: [
            { $group: { _id: '$location.city', count: { $sum: 1 } } },
          ],
          types: [
            { $group: { _id: '$type', count: { $sum: 1 } } },
          ],
          priceRange: [
            {
              $group: {
                _id: null,
                min: { $min: '$price' },
                max: { $max: '$price' },
                avg: { $avg: '$price' },
              },
            },
          ],
          areaRange: [
            {
              $group: {
                _id: null,
                min: { $min: '$specs.area' },
                max: { $max: '$specs.area' },
              },
            },
          ],
          commonFeatures: [
            { $unwind: '$features' },
            { $group: { _id: '$features', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 15 },
          ],
        },
      },
    ];
    
    const result = await Property.aggregate(pipeline);
    const options = result[0];
    
    // ✅ دمج جميع المدن النشطة مع المدن التي لديها عقارات
    const citiesMap = new Map();
    
    // إضافة جميع المدن النشطة مع عدد 0
    allCities.forEach(city => {
      citiesMap.set(city.name, {
        name: city.nameAr || city.name,
        originalName: city.name,
        count: 0
      });
    });
    
    // تحديث العدد للمدن التي لديها عقارات
    if (options.citiesWithProperties) {
      options.citiesWithProperties.forEach(city => {
        const cityName = city._id;
        if (citiesMap.has(cityName)) {
          citiesMap.get(cityName).count = city.count;
        } else {
          // إذا وجدت مدينة في العقارات لكن غير موجودة في جدول المدن
          citiesMap.set(cityName, {
            name: cityName,
            originalName: cityName,
            count: city.count
          });
        }
      });
    }
    
    // تحويل Map إلى مصفوفة وترتيبها حسب العدد
    const cities = Array.from(citiesMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);
    
    return {
      success: true,
      data: {
        cities: cities.map(c => ({ name: c.name, count: c.count })),
        types: options.types.map(t => ({ name: t._id, count: t.count })),
        priceRange: options.priceRange[0] || { min: 0, max: 0, avg: 0 },
        areaRange: options.areaRange[0] || { min: 0, max: 0 },
        features: options.commonFeatures.map(f => ({ name: f._id, count: f.count })),
      },
    };
  } catch (error) {
    console.error('Get filter options error:', error);
    throw error;
  }
};

// ==================== GEOGRAPHIC SEARCH ====================

// Search properties within radius
const searchPropertiesNearby = async (longitude, latitude, radiusKm = 10, filters = {}, pagination = {}) => {
  try {
    const { page = 1, limit = 20 } = pagination;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Build query
    const query = {
      status: 'published',
      'location.coordinates': {
        $geoWithin: {
          $centerSphere: [[longitude, latitude], radiusKm / 6378.1] // Earth radius = 6378.1 km
        }
      }
    };
    
    // Add additional filters
    if (filters.type) query.type = filters.type;
    if (filters.minPrice) query.price = { $gte: parseFloat(filters.minPrice) };
    if (filters.maxPrice) query.price = { ...query.price, $lte: parseFloat(filters.maxPrice) };
    
    const properties = await Property.find(query)
      .skip(skip)
      .limit(limitNum)
      .populate('owner', 'name email phone avatar');
    
    const total = await Property.countDocuments(query);
    
    return {
      success: true,
      count: properties.length,
      total,
      data: properties,
      center: { longitude, latitude },
      radius: radiusKm,
    };
  } catch (error) {
    console.error('Search nearby properties error:', error);
    throw error;
  }
};

module.exports = {
  searchProperties,
  getPropertySuggestions,
  getSimilarProperties,
  getFilterOptions,
  searchPropertiesNearby,
};