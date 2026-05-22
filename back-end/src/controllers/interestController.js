// src/controllers/interestController.js
const Interest = require('../models/Interest');
const Property = require('../models/Property');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const Notification = require('../models/Notification');

// ==================== HELPER FUNCTIONS ====================

// @desc    Check if duplicate interest exists
// @access  Private
const checkDuplicateInterest = async (propertyId, userId) => {
  try {
    const existingInterest = await Interest.findOne({
      property: propertyId,
      user: userId,
      status: { $in: ['pending', 'accepted'] },
    });
    return !!existingInterest;
  } catch (error) {
    console.error('Error checking duplicate interest:', error);
    return false;
  }
};

// @desc    Create conversation for interest
// @access  Private
const createConversationForInterest = async (interest, property, owner, user) => {
  const conversation = await Conversation.create({
    participants: [owner._id, user._id],
    property: property._id,
    interest: interest._id,
    metadata: {
      subject: `طلب اهتمام: ${property.title}`,
      initiatedBy: user._id,
    },
  });
  return conversation;
};

// @desc    Send notification to property owner
// @access  Private
const sendInterestNotification = async (property, user, interest) => {
  await Notification.create({
    user: property.owner,
    title: 'طلب اهتمام جديد',
    message: `${user.name} أبدى اهتمامه بعقارك: ${property.title}`,
    type: 'interest',
    priority: 'high',
    metadata: {
      propertyId: property._id,
      interestId: interest._id,
      userId: user._id,
    },
    actionUrl: `/properties/${property._id}/interests`,
  });
};

// @desc    Update property status based on interest action
// @access  Private
const updatePropertyStatusForInterest = async (property, newStatus, io) => {
  const oldStatus = property.status;
  property.status = newStatus;
  
  if (newStatus === 'negotiation') {
    property.negotiationStartedAt = new Date();
  } else if (newStatus === 'sold' || newStatus === 'rented') {
    property.expiresAt = new Date();
    property.completedAt = new Date();
  }
  
  await property.save();
  
  // Emit socket event
  if (io) {
    io.to(`property_${property._id}`).emit('property_status_changed', {
      propertyId: property._id,
      oldStatus,
      newStatus,
    });
  }
};

// ==================== MAIN CONTROLLER FUNCTIONS ====================

// @desc    Create new interest request
// @route   POST /api/v1/interests
// @access  Private
const createInterest = async (req, res, next) => {
  try {
    const { propertyId, message, proposedPrice, preferredVisitDate } = req.body;
    const io = req.app.get('io');
    
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }
    
    // Check if property exists and is published
    const property = await Property.findById(propertyId).populate('owner', 'name email phone');
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    // Check if property is published
    if (property.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: `Cannot express interest in property with status: ${property.status}. Only published properties are available.`,
      });
    }
    
    // Check if user is not the owner
    if (property.owner._id.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot express interest in your own property',
      });
    }
    
    // Check for duplicate interest
    const isDuplicate = await checkDuplicateInterest(propertyId, req.user.id);
    if (isDuplicate) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending or accepted interest for this property',
      });
    }
    
    // Create interest
    const interest = await Interest.create({
      property: propertyId,
      user: req.user.id,
      message: message || '',
      proposedPrice: proposedPrice || null,
      preferredVisitDate: preferredVisitDate || null,
      contactPhone: req.body.contactPhone || req.user.phone,
      contactEmail: req.body.contactEmail || req.user.email,
      status: 'pending',
    });
    
    // Create conversation for this interest
    const conversation = await createConversationForInterest(
      interest,
      property,
      property.owner,
      req.user
    );
    
    // Send notification to property owner
    await sendInterestNotification(property, req.user, interest);
    
    // Emit socket event for real-time notification
    if (io) {
      io.to(`user_${property.owner._id}`).emit('new_interest', {
        interestId: interest._id,
        propertyId: property._id,
        propertyTitle: property.title,
        userName: req.user.name,
      });
    }
    
    res.status(201).json({
      success: true,
      data: interest,
      conversationId: conversation ? conversation._id : null,
      message: 'Interest request sent successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's interests
// @route   GET /api/v1/interests/my-interests
// @access  Private
const getMyInterests = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const filter = { user: req.user.id };
    if (status) {
      filter.status = status;
    }
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    const interests = await Interest.find(filter)
      .populate('property', 'title price type location.city images thumbnail status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    const total = await Interest.countDocuments(filter);
    const totalPages = Math.ceil(total / limitNum);
    
    res.status(200).json({
      success: true,
      count: interests.length,
      total,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
      data: interests,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all interests for a property (owner only)
// @route   GET /api/v1/interests/property/:propertyId
// @access  Private (Owner or Admin)
const getPropertyInterests = async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { status, page = 1, limit = 20 } = req.query;
    
    // Check if property exists
    const property = await Property.findById(propertyId);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    // Check if user is the owner or admin
    const isOwner = property.owner.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view interests for this property',
      });
    }
    
    const filter = { property: propertyId };
    if (status) {
      filter.status = status;
    }
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    const interests = await Interest.find(filter)
      .populate('user', 'name email phone avatar rating')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    const total = await Interest.countDocuments(filter);
    const stats = await Interest.getStatsForOwner(req.user.id);
    
    res.status(200).json({
      success: true,
      count: interests.length,
      total,
      stats: {
        pending: stats.pending || 0,
        accepted: stats.accepted || 0,
        rejected: stats.rejected || 0,
        completed: stats.completed || 0,
      },
      data: interests,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update interest status
// @route   PUT /api/v1/interests/:interestId/status
// @access  Private (Owner or User who created)
const updateInterestStatus = async (req, res, next) => {
  try {
    const { interestId } = req.params;
    const { newStatus, responseMessage } = req.body;
    const io = req.app.get('io');
    
    if (!newStatus) {
      return res.status(400).json({
        success: false,
        message: 'New status is required',
      });
    }
    
    const interest = await Interest.findById(interestId)
      .populate('property', 'title type owner status price')
      .populate('user', 'name email');
    
    if (!interest) {
      return res.status(404).json({
        success: false,
        message: 'Interest not found',
      });
    }
    
    const property = interest.property;
    const isPropertyOwner = property.owner.toString() === req.user.id;
    const isRequester = interest.user._id.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    // Validate permissions based on new status
    if (newStatus === 'cancelled') {
      // Only requester or admin can cancel
      if (!isRequester && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Only the requester can cancel their interest',
        });
      }
    } else if (newStatus === 'accepted' || newStatus === 'rejected' || newStatus === 'completed') {
      // Only property owner or admin can accept/reject/complete
      if (!isPropertyOwner && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Only the property owner can update this status',
        });
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid status transition',
      });
    }
    
    // Validate status transition
    const currentStatus = interest.status;
    const validTransitions = {
      'pending': ['accepted', 'rejected', 'cancelled'],
      'accepted': ['completed', 'cancelled'],
    };
    
    if (!validTransitions[currentStatus] || !validTransitions[currentStatus].includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${currentStatus} to ${newStatus}`,
      });
    }
    
    const oldStatus = currentStatus;
    
    // Handle different status updates
    if (newStatus === 'accepted') {
      await interest.accept(responseMessage);
      
      // Update property status to negotiation
      if (property.status === 'published') {
        await updatePropertyStatusForInterest(property, 'negotiation', io);
      }
      
      // Send notification to requester
      await Notification.create({
        user: interest.user._id,
        title: 'تم قبول طلب اهتمامك',
        message: `تم قبول طلب اهتمامك بعقار: ${property.title}`,
        type: 'interest',
        priority: 'high',
        metadata: {
          propertyId: property._id,
          interestId: interest._id,
        },
        actionUrl: `/conversations?interest=${interest._id}`,
      });
      
      // Emit socket event
      if (io) {
        io.to(`user_${interest.user._id}`).emit('interest_accepted', {
          interestId: interest._id,
          propertyId: property._id,
          propertyTitle: property.title,
        });
      }
      
    } else if (newStatus === 'rejected') {
      await interest.reject(responseMessage);
      
      // Send notification to requester
      await Notification.create({
        user: interest.user._id,
        title: 'تم رفض طلب اهتمامك',
        message: responseMessage || `تم رفض طلب اهتمامك بعقار: ${property.title}`,
        type: 'interest',
        priority: 'medium',
        metadata: {
          propertyId: property._id,
          interestId: interest._id,
        },
      });
      
    } else if (newStatus === 'cancelled') {
      await interest.cancel(responseMessage);
      
      // Notify property owner if cancelled by requester
      if (isRequester) {
        await Notification.create({
          user: property.owner,
          title: 'تم إلغاء طلب اهتمام',
          message: `${interest.user.name} ألغى طلب اهتمامه بعقار: ${property.title}`,
          type: 'interest',
          priority: 'low',
          metadata: {
            propertyId: property._id,
            interestId: interest._id,
          },
        });
      }
      
    } else if (newStatus === 'completed') {
      await interest.complete(responseMessage);
      
      // Update property status based on type
      const newPropertyStatus = property.type === 'sale' ? 'sold' : 'rented';
      await updatePropertyStatusForInterest(property, newPropertyStatus, io);
      
      // Close all other interests
      await Interest.updateMany(
        {
          property: property._id,
          _id: { $ne: interest._id },
          status: { $in: ['pending', 'accepted'] },
        },
        { status: 'cancelled' }
      );
      
      // Send notifications
      await Notification.create({
        user: interest.user._id,
        title: `تم إتمام الصفقة بنجاح`,
        message: `تم إتمام صفقة ${property.type === 'sale' ? 'شراء' : 'إيجار'} العقار: ${property.title}`,
        type: 'interest',
        priority: 'high',
        metadata: {
          propertyId: property._id,
          interestId: interest._id,
        },
      });
      
      // Notify other interested users
      const otherInterests = await Interest.find({
        property: property._id,
        _id: { $ne: interest._id },
        status: 'cancelled',
      }).populate('user', 'name');
      
      for (const other of otherInterests) {
        await Notification.create({
          user: other.user._id,
          title: 'تم إتمام صفقة العقار',
          message: `تم إتمام صفقة العقار الذي أبديت اهتمامك به: ${property.title}`,
          type: 'interest',
          priority: 'medium',
          metadata: {
            propertyId: property._id,
          },
        });
      }
    }
    
    // Get updated interest
    const updatedInterest = await Interest.findById(interestId)
      .populate('property', 'title price type location.city status')
      .populate('user', 'name email phone avatar');
    
    res.status(200).json({
      success: true,
      message: `Interest ${newStatus} successfully`,
      data: updatedInterest,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get interest by ID
// @route   GET /api/v1/interests/:interestId
// @access  Private (Owner, Requester, or Admin)
const getInterestById = async (req, res, next) => {
  try {
    const { interestId } = req.params;
    
    const interest = await Interest.findById(interestId)
      .populate('property', 'title description price type location images thumbnail status owner')
      .populate('user', 'name email phone avatar rating')
      .populate('property.owner', 'name email phone avatar');
    
    if (!interest) {
      return res.status(404).json({
        success: false,
        message: 'Interest not found',
      });
    }
    
    // Check authorization
    const isPropertyOwner = interest.property.owner._id.toString() === req.user.id;
    const isRequester = interest.user._id.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    if (!isPropertyOwner && !isRequester && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this interest',
      });
    }
    
    // Mark as viewed if owner is viewing
    if (isPropertyOwner && !interest.ownerViewed) {
      await interest.markAsViewed();
    }
    
    res.status(200).json({
      success: true,
      data: interest,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get interest statistics for property owner
// @route   GET /api/v1/interests/stats
// @access  Private (Owner or Admin)
const getInterestStats = async (req, res, next) => {
  try {
    const stats = await Interest.getStatsForOwner(req.user.id);
    
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};
const getMyInterestsStats = async (req, res, next) => {
  try {
    const stats = await Interest.aggregate([
      { $match: { user: req.user.id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    
    const result = { total: 0, pending: 0, accepted: 0, rejected: 0, completed: 0, cancelled: 0 };
    stats.forEach(stat => { result[stat._id] = stat.count; result.total += stat.count; });
    
    res.status(200).json({ success: true, data: result });
  } catch (error) { next(error); }
};

module.exports = {
  createInterest,
  getMyInterests,
  getPropertyInterests,
  updateInterestStatus,
  getInterestById,
  getInterestStats,
  checkDuplicateInterest,
  getMyInterestsStats
};