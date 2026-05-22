// src/controllers/reviewController.js
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Property = require('../models/Property');
const User = require('../models/User');
const Notification = require('../models/Notification');


// ==================== HELPER FUNCTIONS ====================

// Update property average rating
const updatePropertyRating = async (propertyId) => {
  const result = await Review.aggregate([
    { $match: { property: new mongoose.Types.ObjectId(propertyId) } },
    { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const avgRating = result[0]?.avgRating || 0;
  const reviewsCount = result[0]?.count || 0;

  await Property.findByIdAndUpdate(propertyId, {
    rating: Math.round(avgRating * 10) / 10,
    reviewsCount: reviewsCount,
  });

  return { avgRating, reviewsCount };
};

// Update user average rating (for property owners)
const updateUserRating = async (userId) => {
  // Get all properties owned by this user
  const properties = await Property.find({ owner: userId }).select('_id');
  const propertyIds = properties.map(p => p._id);

  if (propertyIds.length === 0) return { avgRating: 0, reviewsCount: 0 };

  // Get all reviews for these properties
  const result = await Review.aggregate([
    { $match: { property: { $in: propertyIds } } },
    { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const avgRating = result[0]?.avgRating || 0;
  const reviewsCount = result[0]?.count || 0;

  await User.findByIdAndUpdate(userId, {
    rating: Math.round(avgRating * 10) / 10,
  });

  return { avgRating, reviewsCount };
};

// ==================== CRUD OPERATIONS ====================

// @desc    Create a new review
// @route   POST /api/v1/reviews
// @access  Private
const createReview = async (req, res, next) => {
  try {
    const { propertyId, rating, comment } = req.body;

    // Validation
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5',
      });
    }

    // Check if property exists
    const property = await Property.findById(propertyId).populate('owner', 'name email');
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    // Check if user is trying to review their own property
    if (property.owner._id.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot review your own property',
      });
    }

    // Check if user already reviewed this property
    const existingReview = await Review.findOne({
      property: propertyId,
      user: req.user.id,
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this property',
      });
    }

    // Create review
    const review = await Review.create({
      property: propertyId,
      user: req.user.id,
      userName: req.user.name,
      rating: parseInt(rating),
      comment: comment || '',
    });

    // Update property rating
    await updatePropertyRating(propertyId);

    // Update owner rating
    await updateUserRating(property.owner._id);

    // Send notification to property owner
    await Notification.create({
      user: property.owner._id,
      title: 'تقييم جديد على عقارك',
      message: `${req.user.name} قام بتقييم عقارك "${property.title}" بـ ${rating} نجوم`,
      type: 'review',
      priority: 'medium',
      metadata: {
        propertyId: property._id,
        reviewId: review._id,
        rating: rating,
      },
      actionUrl: `/properties/${property._id}/reviews`,
    });

    // Populate user info for response
    await review.populate('user', 'name email avatar');

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all reviews for a property
// @route   GET /api/v1/reviews/property/:propertyId
// @access  Public
const getPropertyReviews = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { page = 1, limit = 10, sort = '-createdAt', rating } = req.query;

    // Check if property exists
    const property = await Property.findById(propertyId).select('title rating reviewsCount');
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    // Build query
    const query = { property: propertyId };
    if (rating) {
      query.rating = parseInt(rating);
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const reviews = await Review.find(query)
      .populate('user', 'name email avatar')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);

    const total = await Review.countDocuments(query);
    const totalPages = Math.ceil(total / limitNum);

    // Calculate rating distribution
    const ratingDistribution = await Review.aggregate([
      { $match: { property: new mongoose.Types.ObjectId(propertyId) } },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    ratingDistribution.forEach(item => {
      distribution[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      data: {
        property: {
          id: property._id,
          title: property.title,
          averageRating: property.rating,
          totalReviews: property.reviewsCount || 0,
        },
        ratingDistribution: distribution,
        reviews,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalReviews: total,
          hasNext: pageNum < totalPages,
          hasPrev: pageNum > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all reviews by current user
// @route   GET /api/v1/reviews/my-reviews
// @access  Private
const getMyReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const reviews = await Review.find({ user: req.user.id })
      .populate('property', 'title price location.city images thumbnail status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Review.countDocuments({ user: req.user.id });
    const totalPages = Math.ceil(total / limitNum);

    // Calculate user's average rating given
    const avgRatingGiven = await Review.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
      { $group: { _id: null, avg: { $avg: '$rating' } } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        reviews,
        stats: {
          total: total,
          averageRatingGiven: avgRatingGiven[0]?.avg || 0,
        },
        pagination: {
          currentPage: pageNum,
          totalPages,
          hasNext: pageNum < totalPages,
          hasPrev: pageNum > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews about user's properties (as owner)
// @route   GET /api/v1/reviews/owner-reviews
// @access  Private
const getOwnerReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    // Get all properties owned by user
    const properties = await Property.find({ owner: req.user.id }).select('_id');
    const propertyIds = properties.map(p => p._id);

    if (propertyIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          reviews: [],
          stats: { total: 0, averageRating: 0 },
          pagination: { currentPage: 1, totalPages: 0, hasNext: false, hasPrev: false },
        },
      });
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const reviews = await Review.find({ property: { $in: propertyIds } })
      .populate('user', 'name email avatar')
      .populate('property', 'title location.city')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Review.countDocuments({ property: { $in: propertyIds } });
    const totalPages = Math.ceil(total / limitNum);

    // Calculate statistics
    const stats = await Review.aggregate([
      { $match: { property: { $in: propertyIds } } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          total: { $sum: 1 },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        reviews,
        stats: stats[0] || { averageRating: 0, total: 0 },
        pagination: {
          currentPage: pageNum,
          totalPages,
          hasNext: pageNum < totalPages,
          hasPrev: pageNum > 1,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a review
// @route   PUT /api/v1/reviews/:id
// @access  Private (Owner only)
const updateReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    // Check if user is the review owner or admin
    if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this review',
      });
    }

    // Update fields
    if (rating && rating !== review.rating) {
      review.rating = parseInt(rating);
    }
    if (comment !== undefined) {
      review.comment = comment;
    }

    await review.save();

    // Update property rating
    await updatePropertyRating(review.property);

    // Update owner rating
    const property = await Property.findById(review.property);
    if (property) {
      await updateUserRating(property.owner);
    }

    res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: review,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a review
// @route   DELETE /api/v1/reviews/:id
// @access  Private (Owner or Admin)
const deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    // Check if user is the review owner or admin
    if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this review',
      });
    }

    const propertyId = review.property;
    await review.deleteOne();

    // Update property rating
    await updatePropertyRating(propertyId);

    // Update owner rating
    const property = await Property.findById(propertyId);
    if (property) {
      await updateUserRating(property.owner);
    }

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get review statistics for a property
// @route   GET /api/v1/reviews/property/:propertyId/stats
// @access  Public
const getReviewStats = async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    const stats = await Review.aggregate([
      { $match: { property: new mongoose.Types.ObjectId(propertyId) } },
      {
        $facet: {
          average: [
            {
              $group: {
                _id: null,
                avgRating: { $avg: '$rating' },
                total: { $sum: 1 },
              },
            },
          ],
          distribution: [
            {
              $group: {
                _id: '$rating',
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: -1 } },
          ],
        },
      },
    ]);

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    stats[0]?.distribution.forEach(item => {
      distribution[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      data: {
        averageRating: stats[0]?.average[0]?.avgRating || 0,
        totalReviews: stats[0]?.average[0]?.total || 0,
        ratingDistribution: distribution,
      },
    });
  } catch (error) {
    next(error);
  }
};
// @desc    Like/Unlike a review
// @route   POST /api/v1/reviews/:id/like
// @access  Private
const toggleLikeReview = async (req, res, next) => {
  try {
    const { id } = req.params;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    const userId = req.user.id;
    const likeIndex = review.likes.indexOf(userId);

    if (likeIndex === -1) {
      // Like the review
      review.likes.push(userId);
      await review.save();
      return res.status(200).json({
        success: true,
        message: 'Review liked',
        liked: true,
        likesCount: review.likes.length,
      });
    } else {
      // Unlike the review
      review.likes.splice(likeIndex, 1);
      await review.save();
      return res.status(200).json({
        success: true,
        message: 'Review unliked',
        liked: false,
        likesCount: review.likes.length,
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Report a review
// @route   POST /api/v1/reviews/:id/report
// @access  Private
const reportReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason, description } = req.body;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    const Report = require('../models/Report');
    const report = await Report.create({
      reporter: req.user.id,
      targetType: 'review',
      targetId: id,
      reason: reason || 'Inappropriate review content',
      description: description || '',
      category: 'inappropriate_content',
    });

    res.status(201).json({
      success: true,
      message: 'Review reported successfully',
      data: { reportId: report._id },
    });
  } catch (error) {
    next(error);
  }
};
module.exports = {
  createReview,
  getPropertyReviews,
  getMyReviews,
  getOwnerReviews,
  updateReview,
  deleteReview,
  getReviewStats,
  toggleLikeReview,
  reportReview,
};