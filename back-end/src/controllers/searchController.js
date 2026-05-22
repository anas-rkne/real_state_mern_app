// src/controllers/searchController.js
const searchService = require('../services/searchService');
const Property = require('../models/Property');

// ==================== MAIN SEARCH FUNCTIONS ====================

// @desc    Search properties with advanced filters
// @route   GET /api/v1/search/properties
// @access  Public
const searchProperties = async (req, res, next) => {
  try {
    const filters = {
      city: req.query.city,
      area: req.query.area,
      type: req.query.type,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      minArea: req.query.minArea,
      maxArea: req.query.maxArea,
      rooms: req.query.rooms,
      bathrooms: req.query.bathrooms,
      features: req.query.features ? req.query.features.split(',') : undefined,
      featured: req.query.featured,
    };
    
    const pagination = {
      page: req.query.page,
      limit: req.query.limit,
      sortBy: req.query.sortBy,
      searchTerm: req.query.search,
    };
    
    const isAdmin = req.user?.role === 'admin';
    const result = await searchService.searchProperties(filters, pagination, isAdmin);
    
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Get autocomplete suggestions
// @route   GET /api/v1/search/suggestions
// @access  Public
const getSuggestions = async (req, res, next) => {
  try {
    const { q, limit = 10 } = req.query;
    
    if (!q || q.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters',
      });
    }
    
    const result = await searchService.getPropertySuggestions(q, parseInt(limit));
    
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Get similar properties
// @route   GET /api/v1/search/similar/:propertyId
// @access  Public
const getSimilarProperties = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { limit = 6 } = req.query;
    
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }
    
    const result = await searchService.getSimilarProperties(propertyId, parseInt(limit));
    
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Get filter options for search sidebar
// @route   GET /api/v1/search/filters/options
// @access  Public
const getFilterOptions = async (req, res, next) => {
  try {
    const result = await searchService.getFilterOptions();
    
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Search properties within radius (geographic search)
// @route   GET /api/v1/search/nearby
// @access  Public
const searchNearby = async (req, res, next) => {
  try {
    const { lat, lng, radius = 10, type, minPrice, maxPrice, page = 1, limit = 20 } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Please provide lat and lng coordinates',
      });
    }
    
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    const radiusKm = parseFloat(radius);
    
    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinates format',
      });
    }
    
    const filters = { type, minPrice, maxPrice };
    const pagination = { page: parseInt(page), limit: parseInt(limit) };
    
    const result = await searchService.searchPropertiesNearby(
      longitude,
      latitude,
      radiusKm,
      filters,
      pagination
    );
    
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Advanced search with multiple criteria
// @route   POST /api/v1/search/advanced
// @access  Public
const advancedSearch = async (req, res, next) => {
  try {
    const {
      city,
      area,
      type,
      minPrice,
      maxPrice,
      minArea,
      maxArea,
      rooms,
      bathrooms,
      features,
      keywords,
      sortBy = 'date_desc',
      page = 1,
      limit = 20,
    } = req.body;
    
    const filters = {
      city,
      area,
      type,
      minPrice,
      maxPrice,
      minArea,
      maxArea,
      rooms,
      bathrooms,
      features: features ? (Array.isArray(features) ? features : features.split(',')) : undefined,
    };
    
    const pagination = {
      page: parseInt(page),
      limit: parseInt(limit),
      sortBy,
      searchTerm: keywords,
    };
    
    const isAdmin = req.user?.role === 'admin';
    const result = await searchService.searchProperties(filters, pagination, isAdmin);
    
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// @desc    Get search history for authenticated user
// @route   GET /api/v1/search/history
// @access  Private
const getSearchHistory = async (req, res, next) => {
  try {
    // This would typically store search queries in a separate model
    // For now, return empty array
    res.status(200).json({
      success: true,
      data: [],
      message: 'Search history feature coming soon',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Save search query to history
// @route   POST /api/v1/search/history
// @access  Private
const saveSearchHistory = async (req, res, next) => {
  try {
    const { query, filters } = req.body;
    
    // This would typically save to a SearchHistory model
    // For now, return success
    res.status(200).json({
      success: true,
      message: 'Search saved to history',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Clear search history
// @route   DELETE /api/v1/search/history
// @access  Private
const clearSearchHistory = async (req, res, next) => {
  try {
    // This would typically clear the SearchHistory model
    res.status(200).json({
      success: true,
      message: 'Search history cleared',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get popular searches
// @route   GET /api/v1/search/popular
// @access  Public
const getPopularSearches = async (req, res, next) => {
  try {
    // This would typically aggregate popular searches
    const popularSearches = [
      { term: 'شقة', count: 150 },
      { term: 'دمشق', count: 120 },
      { term: 'فيلا', count: 85 },
      { term: 'للبيع', count: 200 },
      { term: 'للإيجار', count: 95 },
    ];
    
    res.status(200).json({
      success: true,
      data: popularSearches,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get price range statistics
// @route   GET /api/v1/search/price-range
// @access  Public
const getPriceRangeStats = async (req, res, next) => {
  try {
    const stats = await Property.aggregate([
      {
        $match: { status: 'published' },
      },
      {
        $group: {
          _id: null,
          minPrice: { $min: '$price' },
          maxPrice: { $max: '$price' },
          avgPrice: { $avg: '$price' },
        },
      },
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        min: stats[0]?.minPrice || 0,
        max: stats[0]?.maxPrice || 0,
        avg: Math.round(stats[0]?.avgPrice || 0),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // Main search functions
  searchProperties,
  getSuggestions,
  getSimilarProperties,
  getFilterOptions,
  searchNearby,
  advancedSearch,
  
  // Search history functions
  getSearchHistory,
  saveSearchHistory,
  clearSearchHistory,
  
  // Utility functions
  getPopularSearches,
  getPriceRangeStats,
};