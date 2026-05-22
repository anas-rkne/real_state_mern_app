
const Property = require('../models/Property');
const Interest = require('../models/Interest');
const Conversation = require('../models/Conversation');

// ==================== HELPER FUNCTIONS ====================

// @desc    Validate status transition
// @access  Private
const isValidTransition = (currentStatus, newStatus, hasPendingInterest = false) => {
  const transitions = {
    'draft': ['published', 'archived'],
    'published': ['negotiation', 'archived'],
    'negotiation': ['reserved', 'published', 'archived'],
    'reserved': ['sold', 'rented', 'negotiation', 'archived'],
    'sold': [],
    'rented': [],
    'archived': ['draft', 'published'],
  };

  // Check if transition is allowed
  if (!transitions[currentStatus] || !transitions[currentStatus].includes(newStatus)) {
    return false;
  }

  // Special validation: published → negotiation requires a pending interest
  if (currentStatus === 'published' && newStatus === 'negotiation' && !hasPendingInterest) {
    return false;
  }

  return true;
};

// @desc    Check if property has pending interests
// @access  Private
const hasPendingInterests = async (propertyId) => {
  const count = await Interest.countDocuments({
    property: propertyId,
    status: 'pending',
  });
  return count > 0;
};

// ==================== GUARDS ====================

// @desc    Check if user can edit property
// @access  Private
const canEditProperty = async (req, res, next) => {
  try {
    const propertyId = req.params.id || req.params.propertyId;
    
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }
    
    const property = await Property.findById(propertyId);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    // Check ownership or admin
    const isOwner = property.owner.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to edit this property',
      });
    }
    
    // Check property status for editing
    if (property.status === 'sold' || property.status === 'rented') {
      return res.status(403).json({
        success: false,
        message: `Cannot edit a ${property.status} property`,
      });
    }
    
    // For negotiation or reserved status, allow limited editing only
    if (property.status === 'negotiation' || property.status === 'reserved') {
      req.limitedEdit = true;
      req.allowedFields = ['price', 'description', 'contactPhone', 'contactEmail'];
    } else {
      req.limitedEdit = false;
    }
    
    // Attach property to request
    req.property = property;
    next();
  } catch (error) {
    next(error);
  }
};

// @desc    Check if user can create interest for property
// @access  Private
const canCreateInterest = async (req, res, next) => {
  try {
    const propertyId = req.body.propertyId;
    
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }
    
    const property = await Property.findById(propertyId);
    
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
    if (property.owner.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot express interest in your own property',
      });
    }
    
    // Check for duplicate interest
    const existingInterest = await Interest.findOne({
      property: propertyId,
      user: req.user.id,
      status: { $in: ['pending', 'accepted'] },
    });
    
    if (existingInterest) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending or accepted interest for this property',
      });
    }
    
    // Attach property to request
    req.property = property;
    next();
  } catch (error) {
    next(error);
  }
};

// @desc    Check if user can change property status
// @access  Private
const canChangeStatus = async (req, res, next) => {
  try {
    const propertyId = req.params.id;
    const { newStatus } = req.body;
    
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }
    
    if (!newStatus) {
      return res.status(400).json({
        success: false,
        message: 'New status is required',
      });
    }
    
    const property = await Property.findById(propertyId);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    // Check ownership or admin
    const isOwner = property.owner.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to change property status',
      });
    }
    
    // Check if property has pending interests for negotiation transition
    let hasPendingInterest = false;
    if (property.status === 'published' && newStatus === 'negotiation') {
      hasPendingInterest = await hasPendingInterests(propertyId);
      if (!hasPendingInterest) {
        return res.status(400).json({
          success: false,
          message: 'Cannot change to negotiation status without a pending interest request',
        });
      }
    }
    
    // Validate transition
    const isValid = isValidTransition(property.status, newStatus, hasPendingInterest);
    
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${property.status} to ${newStatus}`,
        allowedTransitions: {
          draft: ['published', 'archived'],
          published: ['negotiation', 'archived'],
          negotiation: ['reserved', 'published', 'archived'],
          reserved: ['sold', 'rented', 'negotiation', 'archived'],
          sold: [],
          rented: [],
          archived: ['draft', 'published'],
        },
      });
    }
    
    // Attach property to request
    req.property = property;
    req.hasPendingInterest = hasPendingInterest;
    next();
  } catch (error) {
    next(error);
  }
};

// @desc    Check if user can manage conversation
// @access  Private



const canManageConversation = async (req, res, next) => {
  try {
    const conversationId = req.params.conversationId || req.params.id;
    
    if (!conversationId) {
      return res.status(400).json({
        success: false,
        message: 'Conversation ID is required',
      });
    }
    
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found',
      });
    }
    
    // Convert IDs to strings for comparison
    const userId = req.user.id.toString();
    const participantIds = conversation.participants.map(p => p.toString());
    const isParticipant = participantIds.includes(userId);
    const isAdmin = req.user.role === 'admin';
    
    if (!isParticipant && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this conversation',
      });
    }
    
    // For write operations, check if conversation is active
    const writeMethods = ['POST', 'PUT', 'DELETE'];
    if (writeMethods.includes(req.method) && conversation.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: `Cannot perform this action on a ${conversation.status} conversation`,
      });
    }
    
    req.conversation = conversation;
    next();
  } catch (error) {
    next(error);
  }
};

// @desc    Check if user can delete property (soft delete)
// @access  Private
const canDeleteProperty = async (req, res, next) => {
  try {
    const propertyId = req.params.id;
    
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }
    
    const property = await Property.findById(propertyId);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    // Check ownership or admin
    const isOwner = property.owner.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this property',
      });
    }
    
    // Check if property is already archived
    if (property.status === 'archived') {
      return res.status(400).json({
        success: false,
        message: 'Property is already archived',
      });
    }
    
    // Attach property to request
    req.property = property;
    next();
  } catch (error) {
    next(error);
  }
};

// @desc    Check if user can view property (with optional auth)
// @access  Public (with optional restrictions)
const canViewProperty = async (req, res, next) => {
  try {
    const propertyId = req.params.id;
    
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required',
      });
    }
    
    const property = await Property.findById(propertyId);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    // If property is published, anyone can view
    if (property.status === 'published') {
      req.property = property;
      return next();
    }
    
    // For non-published properties, only owner or admin can view
    const isOwner = req.user && property.owner.toString() === req.user.id;
    const isAdmin = req.user && req.user.role === 'admin';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this property',
      });
    }
    
    // Attach property to request
    req.property = property;
    next();
  } catch (error) {
    next(error);
  }
};

// @desc    Check if user can update interest status
// @access  Private
const canUpdateInterest = async (req, res, next) => {
  try {
    const interestId = req.params.interestId || req.params.id;
    const { newStatus } = req.body;
    
    if (!interestId) {
      return res.status(400).json({
        success: false,
        message: 'Interest ID is required',
      });
    }
    
    const interest = await Interest.findById(interestId).populate('property', 'owner');
    
    if (!interest) {
      return res.status(404).json({
        success: false,
        message: 'Interest not found',
      });
    }
    
    const isPropertyOwner = interest.property.owner.toString() === req.user.id;
    const isRequester = interest.user.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    
    // Check permissions based on new status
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
    }
    
    // Attach interest to request
    req.interest = interest;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  canEditProperty,
  canCreateInterest,
  canChangeStatus,
  canManageConversation,
  canDeleteProperty,
  canViewProperty,
  canUpdateInterest,
  isValidTransition, // Export for use in controllers
};