// src/controllers/cityController.js
const City = require('../models/City');
const Property = require('../models/Property');

// ==================== HELPER FUNCTIONS ====================

// @desc    Update city statistics (property count and average price)
// @access  Public (called from property controller)
const updateCityStats = async (cityName) => {
  try {
    if (!cityName) {
      console.warn('No city name provided for stats update');
      return;
    }

    // Find the city by name (case insensitive)
    let city = await City.findOne({ 
      name: { $regex: new RegExp(`^${cityName}$`, 'i') } 
    });

    if (!city) {
      // Try to find by Arabic name
      city = await City.findOne({ 
        nameAr: { $regex: new RegExp(cityName, 'i') } 
      });
    }

    if (!city) {
      console.warn(`City not found for stats update: ${cityName}`);
      return;
    }

    // Get updated statistics
    const stats = await Property.aggregate([
      {
        $match: {
          'location.city': { $regex: new RegExp(`^${city.name}$`, 'i') },
          status: 'published',
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
        },
      },
    ]);

    // Update city with new stats
    if (stats.length > 0) {
      city.propertyCount = stats[0].count;
      city.averagePrice = Math.round(stats[0].avgPrice || 0);
    } else {
      city.propertyCount = 0;
      city.averagePrice = 0;
    }

    await city.save({ validateBeforeSave: false });
    console.log(`✅ City stats updated for ${city.nameAr}: ${city.propertyCount} properties, avg price: ${city.averagePrice}`);
    
    return city;
  } catch (error) {
    console.error('Error updating city stats:', error);
    return null;
  }
};

// ==================== MAIN CONTROLLER FUNCTIONS ====================

// @desc    Get all cities (active only)
// @route   GET /api/v1/cities
// @access  Public
const getCities = async (req, res, next) => {
  try {
    const { 
      search, 
      region,
      featured,
      page = 1, 
      limit = 50,
      sortBy = 'nameAr',
      sortOrder = 'asc'
    } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Build query
    const query = { isActive: true };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { nameAr: { $regex: search, $options: 'i' } },
        { region: { $regex: search, $options: 'i' } },
      ];
    }
    
    if (region) {
      query.region = { $regex: region, $options: 'i' };
    }
    
    if (featured === 'true') {
      query.featured = true;
    }
    
    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const cities = await City.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .select('name nameAr region areas propertyCount averagePrice image featured');
    
    const total = await City.countDocuments(query);
    const totalPages = Math.ceil(total / limitNum);
    
    res.status(200).json({
      success: true,
      count: cities.length,
      total,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
        limit: limitNum,
      },
      data: cities,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get city by ID
// @route   GET /api/v1/cities/:id
// @access  Public
const getCityById = async (req, res, next) => {
  try {
    const city = await City.findById(req.params.id);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }
    
    // Increment view count
    await city.incrementViews();
    
    // Get additional statistics
    const propertyStats = await city.getPropertyStatsByType();
    const popularAreas = await city.getPopularAreas(5);
    const priceRange = await city.getPriceRange();
    
    const cityData = city.toObject();
    cityData.propertyStats = propertyStats;
    cityData.popularAreas = popularAreas;
    cityData.priceRange = priceRange;
    
    res.status(200).json({
      success: true,
      data: cityData,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get city areas (districts/neighborhoods)
// @route   GET /api/v1/cities/:id/areas
// @access  Public
const getCityAreas = async (req, res, next) => {
  try {
    const city = await City.findById(req.params.id).select('name nameAr areas');
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }
    
    // Get property count per area
    const areasWithCount = await Property.aggregate([
      {
        $match: {
          'location.city': city.name,
          status: 'published',
        },
      },
      {
        $group: {
          _id: '$location.area',
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
        },
      },
    ]);
    
    const areas = city.areas.map(area => {
      const stats = areasWithCount.find(a => a._id === area);
      return {
        name: area,
        propertyCount: stats?.count || 0,
        averagePrice: stats?.avgPrice ? Math.round(stats.avgPrice) : 0,
      };
    });
    
    res.status(200).json({
      success: true,
      city: {
        id: city._id,
        name: city.name,
        nameAr: city.nameAr,
      },
      totalAreas: areas.length,
      data: areas,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get city statistics
// @route   GET /api/v1/cities/:id/stats
// @access  Public
const getCityStats = async (req, res, next) => {
  try {
    const city = await City.findById(req.params.id);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }
    
    // Get property statistics by type
    const propertyStats = await city.getPropertyStatsByType();
    
    // Get popular areas
    const popularAreas = await city.getPopularAreas(10);
    
    // Get price range
    const priceRange = await city.getPriceRange();
    
    // Get monthly trends (last 12 months)
    const monthlyTrends = [];
    const months = Array.from(city.monthlyStats.keys()).sort();
    for (const month of months.slice(-12)) {
      monthlyTrends.push({
        month,
        ...city.monthlyStats.get(month),
      });
    }
    
    res.status(200).json({
      success: true,
      data: {
        city: {
          id: city._id,
          name: city.name,
          nameAr: city.nameAr,
          region: city.region,
          propertyCount: city.propertyCount,
          averagePrice: city.averagePrice,
          totalViews: city.totalViews,
        },
        propertyStats,
        popularAreas,
        priceRange,
        monthlyTrends,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get nearby cities based on coordinates
// @route   GET /api/v1/cities/nearby
// @access  Public
const getNearbyCities = async (req, res, next) => {
  try {
    const { lat, lng, radius = 50 } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Please provide lat and lng coordinates',
      });
    }
    
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radiusKm = parseFloat(radius);
    
    const cities = await City.findWithinRadius(longitude, latitude, radiusKm);
    
    // Add distance to each city
    const citiesWithDistance = cities.map(city => {
      const cityObj = city.toObject();
      if (city.coordinates && city.coordinates.length === 2) {
        const R = 6371; // Earth's radius in km
        const dLat = (city.coordinates[1] - latitude) * Math.PI / 180;
        const dLon = (city.coordinates[0] - longitude) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(latitude * Math.PI / 180) * Math.cos(city.coordinates[1] * Math.PI / 180) *
                  Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        cityObj.distance = Math.round(R * c);
      }
      return cityObj;
    });
    
    res.status(200).json({
      success: true,
      count: citiesWithDistance.length,
      radius: radiusKm,
      data: citiesWithDistance.sort((a, b) => (a.distance || 999) - (b.distance || 999)),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get top cities by property count
// @route   GET /api/v1/cities/top
// @access  Public
const getTopCities = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    
    const cities = await City.getTopCities(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: cities.length,
      data: cities,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get featured cities
// @route   GET /api/v1/cities/featured
// @access  Public
const getFeaturedCities = async (req, res, next) => {
  try {
    const { limit = 6 } = req.query;
    
    const cities = await City.getFeaturedCities(parseInt(limit));
    
    res.status(200).json({
      success: true,
      count: cities.length,
      data: cities,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== ADMIN FUNCTIONS ====================

// @desc    Create new city (admin only)
// @route   POST /api/v1/cities
// @access  Private (Admin only)
const createCity = async (req, res, next) => {
  try {
    const {
      name,
      nameAr,
      region,
      areas,
      coordinates,
      description,
      population,
      postalCode,
      featured,
      sortOrder,
    } = req.body;
    
    // Check if city already exists
    const existingCity = await City.findOne({ 
      $or: [{ name: name.toLowerCase() }, { nameAr }] 
    });
    
    if (existingCity) {
      return res.status(400).json({
        success: false,
        message: 'City already exists with this name',
      });
    }
    
    const city = await City.create({
      name,
      nameAr,
      region,
      areas: areas || [],
      coordinates: coordinates || null,
      description,
      population,
      postalCode,
      featured: featured || false,
      sortOrder: sortOrder || 0,
      isActive: true,
    });
    
    res.status(201).json({
      success: true,
      message: 'City created successfully',
      data: city,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update city (admin only)
// @route   PUT /api/v1/cities/:id
// @access  Private (Admin only)
const updateCity = async (req, res, next) => {
  try {
    const city = await City.findById(req.params.id);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }
    
    // Allowed fields to update
    const allowedFields = [
      'name', 'nameAr', 'region', 'areas', 'coordinates', 'description',
      'population', 'postalCode', 'timezone', 'image', 'featured', 'sortOrder', 'isActive',
    ];
    
    const updateData = {};
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });
    
    const updatedCity = await City.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    
    res.status(200).json({
      success: true,
      message: 'City updated successfully',
      data: updatedCity,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete city (soft delete - admin only)
// @route   DELETE /api/v1/cities/:id
// @access  Private (Admin only)
const deleteCity = async (req, res, next) => {
  try {
    const city = await City.findById(req.params.id);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }
    
    // Soft delete: set isActive to false
    city.isActive = false;
    await city.save();
    
    res.status(200).json({
      success: true,
      message: 'City deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add area to city (admin only)
// @route   POST /api/v1/cities/:id/areas
// @access  Private (Admin only)
const addCityArea = async (req, res, next) => {
  try {
    const { areaName } = req.body;
    
    if (!areaName) {
      return res.status(400).json({
        success: false,
        message: 'Area name is required',
      });
    }
    
    const city = await City.findById(req.params.id);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }
    
    const added = await city.addArea(areaName);
    
    res.status(200).json({
      success: true,
      message: added ? 'Area added successfully' : 'Area already exists',
      data: city,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove area from city (admin only)
// @route   DELETE /api/v1/cities/:id/areas/:areaName
// @access  Private (Admin only)
const removeCityArea = async (req, res, next) => {
  try {
    const { id, areaName } = req.params;
    
    const city = await City.findById(id);
    
    if (!city) {
      return res.status(404).json({
        success: false,
        message: 'City not found',
      });
    }
    
    const removed = await city.removeArea(areaName);
    
    res.status(200).json({
      success: true,
      message: removed ? 'Area removed successfully' : 'Area not found',
      data: city,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh all cities statistics (admin only)
// @route   POST /api/v1/cities/refresh-stats
// @access  Private (Admin only)
const refreshAllCitiesStats = async (req, res, next) => {
  try {
    const results = await City.updateAllCitiesStats();
    
    res.status(200).json({
      success: true,
      message: 'All cities statistics refreshed',
      results,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Search cities by name
// @route   GET /api/v1/cities/search/:query
// @access  Public
const searchCities = async (req, res, next) => {
  try {
    const { query } = req.params;
    const { limit = 10 } = req.query;
    
    if (!query || query.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters',
      });
    }
    
    const cities = await City.find({
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { nameAr: { $regex: query, $options: 'i' } },
        { region: { $regex: query, $options: 'i' } },
      ],
      isActive: true,
    })
      .limit(parseInt(limit))
      .select('name nameAr region areas propertyCount averagePrice image');
    
    res.status(200).json({
      success: true,
      count: cities.length,
      data: cities,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // Public functions
  getCities,
  getCityById,
  getCityAreas,
  getCityStats,
  getNearbyCities,
  getTopCities,
  getFeaturedCities,
    searchCities,
  
  // Helper functions
  updateCityStats,
  
  // Admin functions
  createCity,
  updateCity,
  deleteCity,
  addCityArea,
  removeCityArea,
  refreshAllCitiesStats,
};