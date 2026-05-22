// src/controllers/favoriteController.js
const User = require('../models/User');
const Property = require('../models/Property');
const Notification = require('../models/Notification');

// ==================== HELPER FUNCTIONS ====================

// Send notification to property owner when someone favorites their property
const sendFavoriteNotification = async (property, user) => {
  try {
    await Notification.create({
      user: property.owner,
      title: 'تمت الإضافة إلى المفضلة',
      message: `${user.name} أضاف "${property.title}" إلى قائمة المفضلة`,
      type: 'interest',
      priority: 'low',
      metadata: {
        propertyId: property._id,
        userId: user._id,
      },
      actionUrl: `/properties/${property._id}`,
    });
  } catch (error) {
    console.error('Error sending favorite notification:', error);
  }
};

// ==================== FAVORITE OPERATIONS ====================

// @desc    Add property to favorites
// @route   POST /api/v1/favorites/:propertyId
// @access  Private
const addToFavorites = async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    // Check if property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    // Check if user is trying to favorite their own property
    if (property.owner.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot add your own property to favorites',
      });
    }

    // Check if already in favorites
    if (req.user.isFavorite(propertyId)) {
      return res.status(400).json({
        success: false,
        message: 'Property already in favorites',
      });
    }

    // Add to favorites
    req.user.favorites.push(propertyId);
    await req.user.save();

    // Also add to property's favoritedBy array (for analytics)
    if (!property.favoritedBy.includes(req.user.id)) {
      property.favoritedBy.push(req.user.id);
      await property.save();
    }

    // Send notification to property owner (optional, can be disabled)
    // await sendFavoriteNotification(property, req.user);

    res.status(200).json({
      success: true,
      message: 'Property added to favorites successfully',
      data: {
        propertyId,
        favoritesCount: req.user.favorites.length,
      },
    });
  } catch (error) {
    next(error);}
};

// @desc    Remove property from favorites
// @route   DELETE /api/v1/favorites/:propertyId
// @access  Private
// src/controllers/favoriteController.js

// src/controllers/favoriteController.js
// ط·آ§ط·آ³ط·ع¾ط·آ¨ط·آ¯ط¸â€‍ ط·آ¯ط·آ§ط¸â€‍ط·آ© removeFromFavorites ط·آ¨ط·آ§ط¸â€‍ط¸ئ’ط·آ§ط¸â€¦ط¸â€‍ ط·آ¨ط¸â€،ط·آ°ط·آ§:

const removeFromFavorites = async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    // Check if property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    // ط·ع¾ط·آ­ط¸â€ڑط¸â€ڑ ط¸â€¦ط¸â€¦ط·آ§ ط·آ¥ط·آ°ط·آ§ ط¸ئ’ط·آ§ط¸â€  ط·آ§ط¸â€‍ط·آ¹ط¸â€ڑط·آ§ط·آ± ط¸â€¦ط¸ث†ط·آ¬ط¸ث†ط·آ¯ط·آ§ط¸â€¹ ط¸ظ¾ط¸ظ¹ ط·آ§ط¸â€‍ط¸â€¦ط¸ظ¾ط·آ¶ط¸â€‍ط·آ©
    const isFavorite = req.user.favorites.some(id => id.toString() === propertyId);
    
    if (!isFavorite) {
      return res.status(400).json({
        success: false,
        message: 'Property not in favorites',
      });
    }

    // Remove from favorites
    req.user.favorites = req.user.favorites.filter(
      id => id.toString() !== propertyId
    );
    await req.user.save();

    // Remove from property's favoritedBy array
    if (property.favoritedBy) {
      property.favoritedBy = property.favoritedBy.filter(
        id => id.toString() !== req.user.id
      );
      await property.save();
    }

    res.status(200).json({
      success: true,
      message: 'Property removed from favorites successfully',
      data: {
        propertyId,
        favoritesCount: req.user.favorites.length,
      },
    });
  } catch (error) {
    next(error);}
};
// @desc    Get user's favorite properties
// @route   GET /api/v1/favorites
// @access  Private
const getFavorites = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Get user with populated favorites
    const user = await User.findById(req.user.id)
      .populate({
        path: 'favorites',
        populate: {
          path: 'owner',
          select: 'name email phone avatar rating',
        },
        options: {
          sort: { createdAt: -1 },
          skip: skip,
          limit: limitNum,
        },
      })
      .select('favorites');

    const total = await User.findById(req.user.id).select('favorites');
    const totalFavorites = total?.favorites?.length || 0;
    const totalPages = Math.ceil(totalFavorites / limitNum);

    // Add isFavorite flag to each property
    const favorites = user?.favorites || [];
    const favoritesWithFlag = favorites.map(property => ({
      ...property.toObject(),
      isFavorite: true,
    }));

    res.status(200).json({
      success: true,
      count: favoritesWithFlag.length,
      total: totalFavorites,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
      data: favoritesWithFlag,
    });
  } catch (error) {
    next(error);}
};

// @desc    Check if property is in user's favorites
// @route   GET /api/v1/favorites/check/:propertyId
// @access  Private
const checkFavorite = async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    const isFavorite = req.user.favorites.includes(propertyId);

    res.status(200).json({
      success: true,
      data: {
        propertyId,
        isFavorite,
      },
    });
  } catch (error) {
    next(error);}
};

// @desc    Get favorite property IDs only (for bulk checking)
// @route   GET /api/v1/favorites/ids
// @access  Private
const getFavoriteIds = async (req, res, next) => {
  try {
    const favoriteIds = req.user.favorites || [];

    res.status(200).json({
      success: true,
      count: favoriteIds.length,
      data: favoriteIds,
    });
  } catch (error) {
    next(error);}
};

// @desc    Clear all favorites
// @route   DELETE /api/v1/favorites/clear-all
// @access  Private
const clearAllFavorites = async (req, res, next) => {
  try {
    // Remove user from all properties' favoritedBy arrays
    await Property.updateMany(
      { favoritedBy: req.user.id },
      { $pull: { favoritedBy: req.user.id } }
    );

    // Clear user's favorites array
    req.user.favorites = [];
    await req.user.save();

    res.status(200).json({
      success: true,
      message: 'All favorites cleared successfully',
    });
  } catch (error) {
    next(error);}
};

module.exports = {
  addToFavorites,
  removeFromFavorites,
  getFavorites,
  checkFavorite,
  getFavoriteIds,
  clearAllFavorites,
};