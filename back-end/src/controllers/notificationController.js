// src/controllers/notificationController.js
const Notification = require('../models/Notification');
const User = require('../models/User');

// ==================== HELPER FUNCTIONS ====================

// @desc    Create a single notification and emit via WebSocket
// @access  Public (used by other controllers)
const createNotification = async (userId, title, message, type = 'system', metadata = {}, priority = 'low', actionUrl = null) => {
  try {
    const notification = await Notification.create({
      user: userId,
      title,
      message,
      type,
      priority,
      metadata,
      actionUrl,
    });
    
    // Get io instance from app (will be set in server.js)
    const io = global.io;
    
    // Emit socket event if user is connected
    if (io) {
      io.to(`user_${userId}`).emit('new_notification', {
        id: notification._id,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        priority: notification.priority,
        createdAt: notification.createdAt,
        actionUrl: notification.actionUrl,
      });
    }
    
    console.log(`Notification created for user ${userId}: ${title}`);
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};

// @desc    Send bulk notifications to multiple users
// @access  Private (Admin only)
const sendBulkNotification = async (userIds, title, message, type = 'system', metadata = {}, priority = 'low', actionUrl = null) => {
  try {
    const notifications = [];
    
    for (const userId of userIds) {
      const notification = await Notification.create({
        user: userId,
        title,
        message,
        type,
        priority,
        metadata,
        actionUrl,
      });
      notifications.push(notification);
      
      // Emit socket event for each user
      const io = global.io;
      if (io) {
        io.to(`user_${userId}`).emit('new_notification', {
          id: notification._id,
          title: notification.title,
          message: notification.message,
          type: notification.type,
          priority: notification.priority,
          createdAt: notification.createdAt,
          actionUrl: notification.actionUrl,
        });
      }
    }
    
    console.log(`Bulk notification sent to ${notifications.length} users`);
    return { success: true, count: notifications.length, notifications };
  } catch (error) {
    console.error('Error sending bulk notification:', error);
    return { success: false, count: 0, error: error.message };
  }
};

// @desc    Send notification to all users (admin only)
// @access  Private (Admin only)
const sendNotificationToAll = async (title, message, type = 'system', priority = 'low', actionUrl = null) => {
  try {
    const users = await User.find({ isActive: true }).select('_id');
    const userIds = users.map(u => u._id);
    
    return await sendBulkNotification(userIds, title, message, type, {}, priority, actionUrl);
  } catch (error) {
    console.error('Error sending notification to all:', error);
    return { success: false, count: 0, error: error.message };
  }
};

// @desc    Send notification to users by role
// @access  Private (Admin only)
const sendNotificationByRole = async (role, title, message, type = 'system', priority = 'low', actionUrl = null) => {
  try {
    const users = await User.find({ role, isActive: true }).select('_id');
    const userIds = users.map(u => u._id);
    
    return await sendBulkNotification(userIds, title, message, type, {}, priority, actionUrl);
  } catch (error) {
    console.error('Error sending notification by role:', error);
    return { success: false, count: 0, error: error.message };
  }
};

// ==================== MAIN CONTROLLER FUNCTIONS ====================

// @desc    Get current user's notifications
// @route   GET /api/v1/notifications
// @access  Private
const getMyNotifications = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      read = null, 
      type = null,
      priority = null,
      includeExpired = false 
    } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    const query = { user: req.user.id };
    
    if (read !== null) {
      query.read = read === 'true';
    }
    
    if (type) {
      query.type = type;
    }
    
    if (priority) {
      query.priority = priority;
    }
    
    if (!includeExpired) {
      query.$or = [
        { expiresAt: { $gt: new Date() } },
        { expiresAt: { $exists: false } },
      ];
    }
    
    const notifications = await Notification.find(query)
      .sort({ priority: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({
      user: req.user.id,
      read: false,
      $or: [
        { expiresAt: { $gt: new Date() } },
        { expiresAt: { $exists: false } },
      ],
    });
    
    const totalPages = Math.ceil(total / limitNum);
    
    res.status(200).json({
      success: true,
      count: notifications.length,
      total,
      unreadCount,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
        limit: limitNum,
      },
      data: notifications,
    });
  } catch (error) {
    next(error);}
};

// @desc    Get unread notifications count
// @route   GET /api/v1/notifications/unread/count
// @access  Private
const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      user: req.user.id,
      read: false,
      $or: [
        { expiresAt: { $gt: new Date() } },
        { expiresAt: { $exists: false } },
      ],
    });
    
    res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    next(error);}
};

// @desc    Mark a single notification as read
// @route   PUT /api/v1/notifications/:notificationId/read
// @access  Private
const markAsRead = async (req, res, next) => {
  try {
    const { notificationId } = req.params;
    
    const notification = await Notification.findById(notificationId);
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }
    
    // Check if notification belongs to user or user is admin
    const isOwner = notification.user.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to mark this notification as read',
      });
    }
    
    await notification.markAsRead();
    
    res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    next(error);}
};

// @desc    Mark all notifications as read for current user
// @route   PUT /api/v1/notifications/read-all
// @access  Private
const markAllAsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      {
        user: req.user.id,
        read: false,
      },
      {
        read: true,
        readAt: new Date(),
      }
    );
    
    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      count: result.modifiedCount,
    });
  } catch (error) {
    next(error);}
};

// @desc    Delete a single notification
// @route   DELETE /api/v1/notifications/:notificationId
// @access  Private
const deleteNotification = async (req, res, next) => {
  try {
    const { notificationId } = req.params;
    
    const notification = await Notification.findById(notificationId);
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }
    
    // Check if notification belongs to user or user is admin
    const isOwner = notification.user.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this notification',
      });
    }
    
    await notification.deleteOne();
    
    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    next(error);}
};

// @desc    Delete all read notifications for current user
// @route   DELETE /api/v1/notifications/read-all
// @access  Private
const deleteAllRead = async (req, res, next) => {
  try {
    const result = await Notification.deleteMany({
      user: req.user.id,
      read: true,
    });
    
    res.status(200).json({
      success: true,
      message: 'All read notifications deleted successfully',
      count: result.deletedCount,
    });
  } catch (error) {
    next(error);}
};

// @desc    Delete all notifications for current user
// @route   DELETE /api/v1/notifications/all
// @access  Private
const deleteAllNotifications = async (req, res, next) => {
  try {
    const result = await Notification.deleteMany({
      user: req.user.id,
    });
    
    res.status(200).json({
      success: true,
      message: 'All notifications deleted successfully',
      count: result.deletedCount,
    });
  } catch (error) {
    next(error);}
};

// @desc    Dismiss a notification (soft delete)
// @route   PUT /api/v1/notifications/:notificationId/dismiss
// @access  Private
const dismissNotification = async (req, res, next) => {
  try {
    const { notificationId } = req.params;
    
    const notification = await Notification.findById(notificationId);
    
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }
    
    // Check if notification belongs to user
    if (notification.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to dismiss this notification',
      });
    }
    
    await notification.dismiss();
    
    res.status(200).json({
      success: true,
      message: 'Notification dismissed',
      data: notification,
    });
  } catch (error) {
    next(error);}
};

// @desc    Get notification statistics for current user
// @route   GET /api/v1/notifications/stats
// @access  Private
const getNotificationStats = async (req, res, next) => {
  try {
    const stats = await Notification.getStats(req.user.id);
    
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);}
};

// ==================== ADMIN FUNCTIONS ====================

// @desc    Send bulk notification (admin only)
// @route   POST /api/v1/notifications/bulk
// @access  Private (Admin only)
const adminSendBulkNotification = async (req, res, next) => {
  try {
    const { userIds, title, message, type, priority, actionUrl } = req.body;
    
    if (!userIds || !userIds.length || !title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide userIds array, title, and message',
      });
    }
    
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admin can send bulk notifications',
      });
    }
    
    const result = await sendBulkNotification(userIds, title, message, type, {}, priority, actionUrl);
    
    res.status(200).json({
      success: result.success,
      message: result.success ? 'Bulk notifications sent successfully' : 'Error sending bulk notifications',
      count: result.count,
    });
  } catch (error) {
    next(error);}
};

// @desc    Send notification to all users (admin only)
// @route   POST /api/v1/notifications/send-to-all
// @access  Private (Admin only)
const adminSendToAll = async (req, res, next) => {
  try {
    const { title, message, type, priority, actionUrl } = req.body;
    
    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title and message',
      });
    }
    
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admin can send notifications to all users',
      });
    }
    
    const result = await sendNotificationToAll(title, message, type, priority, actionUrl);
    
    res.status(200).json({
      success: result.success,
      message: result.success ? 'Notifications sent to all users' : 'Error sending notifications',
      count: result.count,
    });
  } catch (error) {
    next(error);}
};

// @desc    Send notification by role (admin only)
// @route   POST /api/v1/notifications/send-by-role
// @access  Private (Admin only)
const adminSendByRole = async (req, res, next) => {
  try {
    const { role, title, message, type, priority, actionUrl } = req.body;
    
    if (!role || !title || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide role, title, and message',
      });
    }
    
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admin can send notifications by role',
      });
    }
    
    const result = await sendNotificationByRole(role, title, message, type, priority, actionUrl);
    
    res.status(200).json({
      success: result.success,
      message: result.success ? `Notifications sent to ${role} users` : 'Error sending notifications',
      count: result.count,
    });
  } catch (error) {
    next(error);}
};

module.exports = {
  // User functions
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllRead,
  deleteAllNotifications,
  dismissNotification,
  getNotificationStats,
  
  // Helper functions (exported for use in other controllers)
  createNotification,
  sendBulkNotification,
  sendNotificationToAll,
  sendNotificationByRole,
  
  // Admin functions
  adminSendBulkNotification,
  adminSendToAll,
  adminSendByRole,
};