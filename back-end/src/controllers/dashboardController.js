// src/controllers/dashboardController.js
const mongoose = require('mongoose');
const Property = require('../models/Property');
const Interest = require('../models/Interest');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const Review = require('../models/Review');
const User = require('../models/User');

// ==================== USER DASHBOARD ====================

// @desc    Get complete dashboard statistics for authenticated user
// @route   GET /api/v1/dashboard/stats
// @access  Private
const getUserDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = req.user;

    // ==================== PROPERTIES STATISTICS ====================
    const propertiesStats = await Property.aggregate([
      { $match: { owner: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalViews: { $sum: '$views' },
          totalInquiries: { $sum: '$totalInquiries' },
        },
      },
    ]);

    const totalProperties = propertiesStats.reduce((sum, p) => sum + p.count, 0);
    const publishedProperties = propertiesStats.find(p => p._id === 'published')?.count || 0;
    const draftProperties = propertiesStats.find(p => p._id === 'draft')?.count || 0;
    const soldProperties = propertiesStats.find(p => p._id === 'sold')?.count || 0;
    const rentedProperties = propertiesStats.find(p => p._id === 'rented')?.count || 0;
    const archivedProperties = propertiesStats.find(p => p._id === 'archived')?.count || 0;
    const negotiationProperties = propertiesStats.find(p => p._id === 'negotiation')?.count || 0;
    const reservedProperties = propertiesStats.find(p => p._id === 'reserved')?.count || 0;

    // Total views and inquiries on user's properties
    const totalPropertyViews = propertiesStats.reduce((sum, p) => sum + (p.totalViews || 0), 0);
    const totalPropertyInquiries = propertiesStats.reduce((sum, p) => sum + (p.totalInquiries || 0), 0);

    // ==================== INTERESTS STATISTICS ====================
    // Interests received on user's properties (as owner)
    const receivedInterests = await Interest.aggregate([
      {
        $lookup: {
          from: 'properties',
          localField: 'property',
          foreignField: '_id',
          as: 'property',
        },
      },
      { $unwind: '$property' },
      { $match: { 'property.owner': new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const totalReceivedInterests = receivedInterests.reduce((sum, i) => sum + i.count, 0);
    const pendingReceivedInterests = receivedInterests.find(i => i._id === 'pending')?.count || 0;
    const acceptedReceivedInterests = receivedInterests.find(i => i._id === 'accepted')?.count || 0;
    const completedReceivedInterests = receivedInterests.find(i => i._id === 'completed')?.count || 0;
    const rejectedReceivedInterests = receivedInterests.find(i => i._id === 'rejected')?.count || 0;

    // Interests sent by user (as seeker)
    const sentInterests = await Interest.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const totalSentInterests = sentInterests.reduce((sum, i) => sum + i.count, 0);
    const pendingSentInterests = sentInterests.find(i => i._id === 'pending')?.count || 0;
    const acceptedSentInterests = sentInterests.find(i => i._id === 'accepted')?.count || 0;
    const completedSentInterests = sentInterests.find(i => i._id === 'completed')?.count || 0;

    // ==================== CONVERSATIONS & MESSAGES ====================
    const conversations = await Conversation.find({
      participants: userId,
      status: 'active',
    });

    const totalActiveConversations = conversations.length;

    let unreadMessagesCount = 0;
    let totalMessagesCount = 0;

    for (const conversation of conversations) {
      const unread = conversation.getUnreadCount(userId);
      unreadMessagesCount += unread;

      const messagesCount = await Message.countDocuments({
        conversation: conversation._id,
      });
      totalMessagesCount += messagesCount;
    }

    // ==================== NOTIFICATIONS ====================
    const unreadNotificationsCount = await Notification.countDocuments({
      user: userId,
      read: false,
      expiresAt: { $gt: new Date() },
    });

    const totalNotificationsCount = await Notification.countDocuments({
      user: userId,
    });

    // Notifications by type
    const notificationsByType = await Notification.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
        },
      },
    ]);

    // ==================== REVIEWS & RATINGS ====================
    const userRating = user.rating || 0;
    const totalReviewsReceived = await Review.countDocuments({
      property: { $in: await Property.find({ owner: userId }).distinct('_id') },
    });

    const reviewsGiven = await Review.countDocuments({ user: userId });

    // ==================== FAVORITES ====================
    const favoritesCount = user.favorites?.length || 0;

    // ==================== RECENT ACTIVITIES ====================
    const recentProperties = await Property.find({ owner: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title price status createdAt views');

    const recentInterestsReceived = await Interest.aggregate([
      {
        $lookup: {
          from: 'properties',
          localField: 'property',
          foreignField: '_id',
          as: 'property',
        },
      },
      { $unwind: '$property' },
      { $match: { 'property.owner': new mongoose.Types.ObjectId(userId) } },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      { $sort: { createdAt: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 1,
          status: 1,
          message: 1,
          createdAt: 1,
          'property.title': 1,
          'property._id': 1,
          'user.name': 1,
          'user.avatar': 1,
        },
      },
    ]);

    const recentNotifications = await Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(5);

    const recentConversations = await Conversation.find({ participants: userId })
      .populate('participants', 'name avatar')
      .populate('property', 'title')
      .sort({ lastMessageAt: -1 })
      .limit(5);

    // ==================== RESPONSE ====================
    res.status(200).json({
      success: true,
      data: {
        // User info
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          role: user.role,
          isVerified: user.isVerified,
          rating: userRating,
          joinDate: user.createdAt,
          propertiesCount: totalProperties,
          favoritesCount,
        },
        
        // Properties stats
        properties: {
          total: totalProperties,
          published: publishedProperties,
          draft: draftProperties,
          sold: soldProperties,
          rented: rentedProperties,
          archived: archivedProperties,
          negotiation: negotiationProperties,
          reserved: reservedProperties,
          totalViews: totalPropertyViews,
          totalInquiries: totalPropertyInquiries,
          byStatus: propertiesStats,
        },
        
        // Interests stats
        interests: {
          received: {
            total: totalReceivedInterests,
            pending: pendingReceivedInterests,
            accepted: acceptedReceivedInterests,
            completed: completedReceivedInterests,
            rejected: rejectedReceivedInterests,
          },
          sent: {
            total: totalSentInterests,
            pending: pendingSentInterests,
            accepted: acceptedSentInterests,
            completed: completedSentInterests,
          },
        },
        
        // Messages & Conversations
        conversations: {
          totalActive: totalActiveConversations,
          unreadMessages: unreadMessagesCount,
          totalMessages: totalMessagesCount,
        },
        
        // Notifications
        notifications: {
          total: totalNotificationsCount,
          unread: unreadNotificationsCount,
          byType: notificationsByType,
        },
        
        // Reviews
        reviews: {
          averageRating: userRating,
          received: totalReviewsReceived,
          given: reviewsGiven,
        },
        
        // Recent activities
        recentActivities: {
          properties: recentProperties,
          interestsReceived: recentInterestsReceived,
          notifications: recentNotifications,
          conversations: recentConversations,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== OWNER DASHBOARD (SPECIFIC FOR PROPERTY OWNERS) ====================

// @desc    Get detailed analytics for property owners
// @route   GET /api/v1/dashboard/owner/analytics
// @access  Private (Owner only)
const getOwnerAnalytics = async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    // Check if user is an owner or broker
    if (req.user.role !== 'owner' && req.user.role !== 'broker' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'This dashboard is only available for property owners and brokers',
      });
    }

    // Get all user properties
    const properties = await Property.find({ owner: userId })
      .select('_id title price status views totalInquiries createdAt');

    const propertyIds = properties.map(p => p._id);

    // Monthly views trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyViews = await Property.aggregate([
      { $match: { owner: new mongoose.Types.ObjectId(userId) } },
      { $unwind: '$viewsHistory' },
      { $match: { 'viewsHistory.date': { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$viewsHistory.date' },
            month: { $month: '$viewsHistory.date' },
          },
          views: { $sum: '$viewsHistory.count' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Top performing properties
    const topProperties = await Property.find({ owner: userId })
      .sort({ views: -1, totalInquiries: -1 })
      .limit(5)
      .select('title price views totalInquiries status');

    // Conversion rate (interests to completed)
    const interests = await Interest.aggregate([
      {
        $lookup: {
          from: 'properties',
          localField: 'property',
          foreignField: '_id',
          as: 'property',
        },
      },
      { $unwind: '$property' },
      { $match: { 'property.owner': new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          accepted: {
            $sum: { $cond: [{ $eq: ['$status', 'accepted'] }, 1, 0] },
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] },
          },
        },
      },
    ]);

    const conversionRate = interests[0]?.total > 0 
      ? ((interests[0]?.completed || 0) / interests[0]?.total) * 100 
      : 0;

    // Average response time to interests (in hours)
    const interestsWithResponse = await Interest.aggregate([
      {
        $lookup: {
          from: 'properties',
          localField: 'property',
          foreignField: '_id',
          as: 'property',
        },
      },
      { $unwind: '$property' },
      { $match: { 'property.owner': new mongoose.Types.ObjectId(userId), respondedAt: { $exists: true } } },
      {
        $project: {
          responseTime: { $divide: [{ $subtract: ['$respondedAt', '$createdAt'] }, 3600000] },
        },
      },
      {
        $group: {
          _id: null,
          avgResponseTime: { $avg: '$responseTime' },
        },
      },
    ]);

    const avgResponseTime = interestsWithResponse[0]?.avgResponseTime || 0;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalProperties: properties.length,
          totalViews: properties.reduce((sum, p) => sum + (p.views || 0), 0),
          totalInquiries: properties.reduce((sum, p) => sum + (p.totalInquiries || 0), 0),
          conversionRate: Math.round(conversionRate * 100) / 100,
          avgResponseTime: Math.round(avgResponseTime * 10) / 10,
        },
        monthlyViews,
        topProperties,
        interestsBreakdown: interests[0] || { total: 0, completed: 0, accepted: 0, rejected: 0 },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== PROPERTY PERFORMANCE ====================

// @desc    Get performance statistics for a specific property
// @route   GET /api/v1/dashboard/property/:propertyId/performance
// @access  Private (Owner only)
const getPropertyPerformance = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    
    const property = await Property.findById(propertyId);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    // Check ownership
    if (property.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this property\'s performance',
      });
    }
    
    // Interests for this property
    const interests = await Interest.find({ property: propertyId })
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });
    
    const interestsStats = {
      total: interests.length,
      pending: interests.filter(i => i.status === 'pending').length,
      accepted: interests.filter(i => i.status === 'accepted').length,
      rejected: interests.filter(i => i.status === 'rejected').length,
      completed: interests.filter(i => i.status === 'completed').length,
      cancelled: interests.filter(i => i.status === 'cancelled').length,
    };
    
    // Conversations about this property
    const conversations = await Conversation.find({ property: propertyId });
    const totalMessages = await Message.countDocuments({
      conversation: { $in: conversations.map(c => c._id) },
    });
    
    // Daily views (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    // Compare with similar properties (average price in same city)
    const similarProperties = await Property.aggregate([
      {
        $match: {
          'location.city': property.location.city,
          status: 'published',
          _id: { $ne: property._id },
        },
      },
      {
        $group: {
          _id: null,
          avgPrice: { $avg: '$price' },
          avgViews: { $avg: '$views' },
          count: { $sum: 1 },
        },
      },
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        property: {
          id: property._id,
          title: property.title,
          price: property.price,
          status: property.status,
          views: property.views,
          totalInquiries: property.totalInquiries,
          createdAt: property.createdAt,
          publishedAt: property.publishedAt,
          expiresAt: property.expiresAt,
        },
        interests: interestsStats,
        conversations: {
          total: conversations.length,
          totalMessages,
        },
        recentInterests: interests.slice(0, 10),
        benchmarks: {
          avgPriceInCity: similarProperties[0]?.avgPrice || 0,
          avgViewsInCity: similarProperties[0]?.avgViews || 0,
          similarPropertiesCount: similarProperties[0]?.count || 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== RECENT ACTIVITIES ====================

// @desc    Get recent activities for user
// @route   GET /api/v1/dashboard/activities
// @access  Private
const getRecentActivities = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { limit = 20 } = req.query;
    const limitNum = parseInt(limit);
    
    // Combine different activities
    const activities = [];
    
    // Property creations
    const properties = await Property.find({ owner: userId })
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .select('title status createdAt');
    
    properties.forEach(prop => {
      activities.push({
        type: 'property_created',
        title: `تم إنشاء عقار: ${prop.title}`,
        status: prop.status,
        date: prop.createdAt,
        propertyId: prop._id,
      });
    });
    
    // Interests received
    const receivedInterests = await Interest.aggregate([
      {
        $lookup: {
          from: 'properties',
          localField: 'property',
          foreignField: '_id',
          as: 'property',
        },
      },
      { $unwind: '$property' },
      { $match: { 'property.owner': new mongoose.Types.ObjectId(userId) } },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      { $sort: { createdAt: -1 } },
      { $limit: limitNum },
    ]);
    
    receivedInterests.forEach(interest => {
      activities.push({
        type: 'interest_received',
        title: `طلب اهتمام جديد من ${interest.user.name}`,
        status: interest.status,
        date: interest.createdAt,
        interestId: interest._id,
        propertyId: interest.property._id,
        propertyTitle: interest.property.title,
      });
    });
    
    // Interests sent
    const sentInterests = await Interest.find({ user: userId })
      .populate('property', 'title')
      .sort({ createdAt: -1 })
      .limit(limitNum);
    
    sentInterests.forEach(interest => {
      activities.push({
        type: 'interest_sent',
        title: `أبديت اهتماماً بعقار: ${interest.property?.title}`,
        status: interest.status,
        date: interest.createdAt,
        interestId: interest._id,
        propertyId: interest.property?._id,
      });
    });
    
    // Notifications
    const notifications = await Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(limitNum);
    
    notifications.forEach(notif => {
      activities.push({
        type: 'notification',
        title: notif.title,
        message: notif.message,
        read: notif.read,
        date: notif.createdAt,
        notificationId: notif._id,
      });
    });
    
    // Sort all activities by date
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    res.status(200).json({
      success: true,
      count: activities.length,
      data: activities.slice(0, limitNum),
    });
  } catch (error) {
    next(error);
  }
};

// ==================== EXPORTS ====================

module.exports = {
  getUserDashboardStats,
  getOwnerAnalytics,
  getPropertyPerformance,
  getRecentActivities,
};