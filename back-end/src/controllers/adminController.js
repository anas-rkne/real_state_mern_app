// src/controllers/adminController.js
const User = require('../models/User');
const Property = require('../models/Property');
const Interest = require('../models/Interest');
const Conversation = require('../models/Conversation');
const Report = require('../models/Report');
const Notification = require('../models/Notification');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// ==================== HELPER FUNCTIONS ====================

// @desc    Get date range for filtering
const getDateRange = (period) => {
  const now = new Date();
  const start = new Date();
  
  switch (period) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      break;
    case 'week':
      start.setDate(now.getDate() - 7);
      break;
    case 'month':
      start.setMonth(now.getMonth() - 1);
      break;
    case 'year':
      start.setFullYear(now.getFullYear() - 1);
      break;
    default:
      start.setDate(now.getDate() - 30); // default 30 days
  }
  
  return { start, end: now };
};

// @desc    Read system logs (async with promises to avoid blocking)
const readLogFiles = async (logLevel = null, startDate = null, endDate = null) => {
  const logsDir = path.join(__dirname, '../../logs');
  
  try {
    await fs.promises.access(logsDir);
  } catch {
    return [];
  }
  
  const logFiles = (await fs.promises.readdir(logsDir)).filter(f => f.endsWith('.log'));
  const logs = [];
  
  for (const file of logFiles) {
    const filePath = path.join(logsDir, file);
    const content = await fs.promises.readFile(filePath, 'utf8');
    const lines = content.split('\n');
    
    for (const line of lines) {
      if (!line.trim()) continue;
      
      const match = line.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)\s+\[(\w+)\]\s+(.*)$/);
      if (match) {
        const [, timestamp, level, message] = match;
        const logDate = new Date(timestamp);
        
        if (logLevel && level !== logLevel) continue;
        if (startDate && logDate < startDate) continue;
        if (endDate && logDate > endDate) continue;
        
        logs.push({ timestamp, level, message, file });
      }
    }
  }
  
  return logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
};

// ==================== DASHBOARD STATS ====================

// @desc    Get dashboard statistics
// @route   GET /api/v1/admin/stats
// @access  Private (Admin only)
const getDashboardStats = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - 7);
    
    // User stats
    const totalUsers = await User.countDocuments();
    const newUsersThisMonth = await User.countDocuments({
      createdAt: { $gte: startOfMonth },
    });
    const activeUsers = await User.countDocuments({ isActive: true });
    
    // Property stats
    const totalProperties = await Property.countDocuments();
    const publishedProperties = await Property.countDocuments({ status: 'published' });
    const draftProperties = await Property.countDocuments({ status: 'draft' });
    const soldProperties = await Property.countDocuments({ status: 'sold' });
    const rentedProperties = await Property.countDocuments({ status: 'rented' });
    const archivedProperties = await Property.countDocuments({ status: 'archived' });
    
    // Property by type
    const propertiesForSale = await Property.countDocuments({ type: 'sale' });
    const propertiesForRent = await Property.countDocuments({ type: 'rent' });
    
    // Interest stats
    const totalInterests = await Interest.countDocuments();
    const pendingInterests = await Interest.countDocuments({ status: 'pending' });
    const acceptedInterests = await Interest.countDocuments({ status: 'accepted' });
    const completedInterests = await Interest.countDocuments({ status: 'completed' });
    
    // Conversation stats
    const totalConversations = await Conversation.countDocuments();
    const activeConversations = await Conversation.countDocuments({ status: 'active' });
    const closedConversations = await Conversation.countDocuments({ status: 'closed' });
    
    // Report stats
    const totalReports = await Report.countDocuments();
    const pendingReports = await Report.countDocuments({ status: 'pending' });
    const resolvedReports = await Report.countDocuments({ status: 'resolved' });
    
    // Revenue stats (if applicable)
    const featuredProperties = await Property.countDocuments({ isFeatured: true });
    
    // Views stats
    const totalViews = await Property.aggregate([
      { $group: { _id: null, total: { $sum: '$views' } } },
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          newThisMonth: newUsersThisMonth,
          active: activeUsers,
        },
        properties: {
          total: totalProperties,
          published: publishedProperties,
          draft: draftProperties,
          sold: soldProperties,
          rented: rentedProperties,
          archived: archivedProperties,
          forSale: propertiesForSale,
          forRent: propertiesForRent,
        },
        interests: {
          total: totalInterests,
          pending: pendingInterests,
          accepted: acceptedInterests,
          completed: completedInterests,
        },
        conversations: {
          total: totalConversations,
          active: activeConversations,
          closed: closedConversations,
        },
        reports: {
          total: totalReports,
          pending: pendingReports,
          resolved: resolvedReports,
        },
        featured: featuredProperties,
        totalViews: totalViews[0]?.total || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== USER MANAGEMENT ====================

// @desc    Get all users
// @route   GET /api/v1/admin/users
// @access  Private (Admin only)
const getAllUsers = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      role,
      isVerified,
      isActive,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    const query = {};
    
    if (role) query.role = role;
    if (isVerified !== undefined) query.isVerified = isVerified === 'true';
    if (isActive !== undefined) query.isActive = isActive === 'true';
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
      ];
    }
    
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const users = await User.find(query)
      .select('-password')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await User.countDocuments(query);
    const totalPages = Math.ceil(total / limitNum);
    
    res.status(200).json({
      success: true,
      count: users.length,
      total,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user by ID with details
// @route   GET /api/v1/admin/users/:id
// @access  Private (Admin only)
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('favorites', 'title price location.city images status');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    // Get user's properties
    const properties = await Property.find({ owner: user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    
    // Get user's interests
    const interests = await Interest.find({ user: user._id })
      .populate('property', 'title price location.city')
      .sort({ createdAt: -1 })
      .limit(20);
    
    // Get user's conversations
    const conversations = await Conversation.find({ participants: user._id })
      .populate('property', 'title')
      .sort({ lastMessageAt: -1 })
      .limit(10);
    
    res.status(200).json({
      success: true,
      data: {
        ...user.toObject(),
        properties,
        interests,
        conversations,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user (admin only)
// @route   PUT /api/v1/admin/users/:id
// @access  Private (Admin only)
const updateUser = async (req, res, next) => {
  try {
    const { role, isVerified, isActive, name, phone } = req.body;
    
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    // Update allowed fields
    if (role) user.role = role;
    if (isVerified !== undefined) user.isVerified = isVerified;
    if (isActive !== undefined) user.isActive = isActive;
    if (name) user.name = name;
    if (phone) user.phone = phone;
    
    await user.save();
    
    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete user (soft delete)
// @route   DELETE /api/v1/admin/users/:id
// @access  Private (Admin only)
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }
    
    // Soft delete: deactivate user
    user.isActive = false;
    user.deactivatedAt = new Date();
    await user.save();
    
    // Reassign user's properties (set owner to null or admin)
    await Property.updateMany(
      { owner: user._id },
      { status: 'archived' }
    );
    
    res.status(200).json({
      success: true,
      message: 'User deactivated successfully',
    });
  } catch (error) {
    next(error);
  }
};

// ==================== PROPERTY MANAGEMENT ====================

// @desc    Get all properties (admin view)
// @route   GET /api/v1/admin/properties
// @access  Private (Admin only)
const getAllProperties = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      type,
      city,
      ownerId,
      isFeatured,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    const query = {};
    
    if (status) query.status = status;
    if (type) query.type = type;
    if (city) query['location.city'] = { $regex: city, $options: 'i' };
    if (ownerId) query.owner = ownerId;
    if (isFeatured !== undefined) query.isFeatured = isFeatured === 'true';
    
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const properties = await Property.find(query)
      .populate('owner', 'name email phone')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await Property.countDocuments(query);
    const totalPages = Math.ceil(total / limitNum);
    
    res.status(200).json({
      success: true,
      count: properties.length,
      total,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
      data: properties,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve property (set to published)
// @route   PUT /api/v1/admin/properties/:id/approve
// @access  Private (Admin only)
const approveProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    property.status = 'published';
    property.publishedAt = new Date();
    
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30);
    property.expiresAt = expiryDate;
    
    await property.save();
    
    // Notify owner
    await Notification.create({
      user: property.owner,
      title: 'تم الموافقة على عقارك',
      message: `عقارك "${property.title}" تمت الموافقة عليه ونشره بنجاح`,
      type: 'property_status',
      priority: 'high',
      metadata: { propertyId: property._id },
      actionUrl: `/properties/${property._id}`,
    });
    
    res.status(200).json({
      success: true,
      message: 'Property approved and published',
      data: property,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reject property
// @route   PUT /api/v1/admin/properties/:id/reject
// @access  Private (Admin only)
const rejectProperty = async (req, res, next) => {
  try {
    const { reason } = req.body;
    
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    property.status = 'rejected';
    await property.save();
    
    // Notify owner with reason
    await Notification.create({
      user: property.owner,
      title: 'تم رفع عقارك',
      message: reason 
        ? `عقارك "${property.title}" تم رفضه. السبب: ${reason}`
        : `عقارك "${property.title}" تم رفضه. يرجى مراجعة البيانات والمحاولة مرة أخرى`,
      type: 'property_status',
      priority: 'high',
      metadata: { propertyId: property._id, reason },
      actionUrl: `/properties/${property._id}/edit`,
    });
    
    res.status(200).json({
      success: true,
      message: 'Property rejected',
      data: property,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Feature property (mark as featured)
// @route   PUT /api/v1/admin/properties/:id/feature
// @access  Private (Admin only)
const featureProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    property.isFeatured = !property.isFeatured;
    await property.save();
    
    if (property.isFeatured) {
      await Notification.create({
        user: property.owner,
        title: 'عقارك أصبح مميزاً',
        message: `عقارك "${property.title}" تم اختياره كعقار مميز`,
        type: 'promotion',
        priority: 'medium',
        metadata: { propertyId: property._id },
        actionUrl: `/properties/${property._id}`,
      });
    }
    
    res.status(200).json({
      success: true,
      message: property.isFeatured ? 'Property featured' : 'Property unfeatured',
      data: property,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete property (admin force delete)
// @route   DELETE /api/v1/admin/properties/:id
// @access  Private (Admin only)
const deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    res.status(200).json({
      success: true,
      message: 'Property permanently deleted',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get system settings
// @route   GET /api/v1/admin/settings
// @access  Private (Admin only)
const getSettings = async (req, res, next) => {
  try {
    // Settings should be stored in a Settings model in production
    const Settings = require('../models/Setting');
    let settings = await Settings.findOne();
    
    if (!settings) {
      settings = await Settings.create({
        siteName: 'منصة عقارات سوريا',
        siteDescription: 'المنصة الأولى للعقارات في سوريا',
        contactEmail: 'support@syria-realestate.com',
        maintenanceMode: false,
      });
    }
    
    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update system settings
// @route   PUT /api/v1/admin/settings
// @access  Private (Admin only)
const updateSettings = async (req, res, next) => {
  try {
    const Settings = require('../models/Setting');
    // Only allow specific fields to be updated
    const allowedFields = [
      'siteName', 'siteDescription', 'contactEmail', 'contactPhone',
      'address', 'maintenanceMode', 'commissionRate', 'currency',
    ];
    
    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }
    
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }
    
    Object.assign(settings, updateData);
    await settings.save();
    
    res.status(200).json({
      success: true,
      message: 'Settings updated successfully',
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== REPORT MANAGEMENT ====================

// @desc    Get all reports
// @route   GET /api/v1/admin/reports
// @access  Private (Admin only)
const getReports = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      targetType,
      priority,
      category,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    const query = {};
    if (status) query.status = status;
    if (targetType) query.targetType = targetType;
    if (priority) query.priority = priority;
    if (category) query.category = category;
    
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const reports = await Report.find(query)
      .populate('reporter', 'name email')
      .populate('resolvedBy', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);
    
    const total = await Report.countDocuments(query);
    const totalPages = Math.ceil(total / limitNum);
    
    res.status(200).json({
      success: true,
      count: reports.length,
      total,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
      data: reports,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Resolve a report
// @route   PUT /api/v1/admin/reports/:id/resolve
// @access  Private (Admin only)
const resolveReport = async (req, res, next) => {
  try {
    const { resolution, action, actionDetails } = req.body;
    const report = await Report.findById(req.params.id);
    
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found',
      });
    }
    
    if (report.status === 'resolved' || report.status === 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'Report already resolved',
      });
    }
    
    // Execute action based on resolution
    if (action === 'warn') {
      // Send warning to target
      await Notification.create({
        user: report.targetId,
        title: 'تحذير من المنصة',
        message: `تم استلام بلاغ عن محتوى خاص بك. الرجاء مراجعة سياسات المنصة. ${actionDetails || ''}`,
        type: 'system',
        priority: 'high',
      });
    } else if (action === 'delete') {
      // Handle content deletion based on targetType
      if (report.targetType === 'property') {
        await Property.findByIdAndUpdate(report.targetId, { status: 'archived' });
      }
      // Add more target types as needed
    }
    
    // Resolve the report
    if (resolution === 'accept') {
      await report.resolve(req.user.id, actionDetails, action, actionDetails);
    } else {
      await report.reject(req.user.id, actionDetails);
    }
    
    res.status(200).json({
      success: true,
      message: 'Report resolved successfully',
      data: report,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== SYSTEM LOGS ====================

// @desc    Get system logs
// @route   GET /api/v1/admin/logs
// @access  Private (Admin only)
const getSystemLogs = async (req, res, next) => {
  try {
    const { level, startDate, endDate, limit = 100 } = req.query;
    
    let start = null;
    let end = null;
    
    if (startDate) start = new Date(startDate);
    if (endDate) end = new Date(endDate);
    
    const logs = await readLogFiles(level, start, end);
    
    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs.slice(0, parseInt(limit)),
    });
  } catch (error) {
    next(error);
  }
};

// ==================== ACTIVITY STATS ====================

// @desc    Get activity statistics
// @route   GET /api/v1/admin/activity
// @access  Private (Admin only)
const getActivityStats = async (req, res, next) => {
  try {
    const { period = 'week' } = req.query;
    const { start, end } = getDateRange(period);
    
    // Daily visits (based on lastActive)
    const dailyActiveUsers = await User.aggregate([
      {
        $match: {
          lastActive: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$lastActive' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    
    // Most viewed properties
    const mostViewedProperties = await Property.find()
      .sort({ views: -1 })
      .limit(10)
      .populate('owner', 'name')
      .select('title views location.city status');
    
    // Most active users (based on loginCount or propertiesCount)
    const mostActiveUsers = await User.find()
      .sort({ loginCount: -1, propertiesCount: -1 })
      .limit(10)
      .select('name email loginCount propertiesCount role');
    
    // New properties by day
    const newProperties = await Property.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    
    // New interests by day
    const newInterests = await Interest.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        period,
        dailyActiveUsers,
        newProperties,
        newInterests,
        mostViewedProperties,
        mostActiveUsers,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== SYSTEM MAINTENANCE ====================

// @desc    Get system health status
// @route   GET /api/v1/admin/health
// @access  Private (Admin only)
const getSystemHealth = async (req, res, next) => {
  try {
    const dbState = mongoose.connection.readyState;
    const dbStatus = ['disconnected', 'connected', 'connecting', 'disconnecting'][dbState];
    
    const now = new Date();
    const uptime = process.uptime();
    
    // Count recent errors (last 24 hours)
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const logs = await readLogFiles('ERROR', oneDayAgo);
    
    res.status(200).json({
      success: true,
      data: {
        status: 'healthy',
        timestamp: now,
        uptime: {
          seconds: Math.floor(uptime),
          formatted: `${Math.floor(uptime / 86400)}d ${Math.floor((uptime % 86400) / 3600)}h ${Math.floor((uptime % 3600) / 60)}m`,
        },
        database: {
          status: dbStatus,
          name: mongoose.connection.name,
          host: mongoose.connection.host,
        },
        errors24h: logs.length,
        memory: process.memoryUsage(),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // Dashboard
  getDashboardStats,
  getActivityStats,
    getSystemHealth,
    
    // User management
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    
    // Property management
    getAllProperties,
    approveProperty,
    rejectProperty,
    featureProperty,
    deleteProperty,
    
    // Settings
    getSettings,
    updateSettings,
    
    // Report management
  getReports,
  resolveReport,
  
  // System logs
  getSystemLogs,
};