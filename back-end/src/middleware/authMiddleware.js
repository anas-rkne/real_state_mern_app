// src/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// @desc    Protect routes - verify JWT token
// @access  Private
const protect = async (req, res, next) => {
  try {
    let token;
    
    // Check for token in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    // Check if token exists
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, no token',
      });
    }
    
    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user from token (without password)
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User not found',
        });
      }
      
      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Your account has been deactivated. Please contact support.',
        });
      }
      
      // Attach user to request object
      req.user = user;
      next();
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token',
        });
      }
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token expired',
        });
      }
      throw error;
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Restrict access to specific roles
// @access  Private
const restrictTo = (...roles) => {
  return (req, res, next) => {
    // Check if user exists
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized',
      });
    }
    
    // Check if user role is allowed
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `You do not have permission. Required role: ${roles.join(', ')}`,
      });
    }
    
    next();
  };
};

// @desc    Optional authentication - doesn't require token
// @access  Public (with optional user data)
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    
    // Check for token in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    // If no token, continue without user
    if (!token) {
      req.user = null;
      return next();
    }
    
    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user from token (without password)
      const user = await User.findById(decoded.id).select('-password');
      
      if (user && user.isActive) {
        req.user = user;
      } else {
        req.user = null;
      }
    } catch (error) {
      // Token is invalid, but we don't return error for optional auth
      req.user = null;
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

// @desc    Check ownership of a resource
// @access  Private
const checkOwnership = (getResourceId, modelName) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Not authorized',
        });
      }
      
      // Admin can access any resource
      if (req.user.role === 'admin') {
        return next();
      }
      
      // Get resource ID from request
      const resourceId = typeof getResourceId === 'function' 
        ? getResourceId(req) 
        : req.params.id;
      
      if (!resourceId) {
        return res.status(400).json({
          success: false,
          message: 'Resource ID not found',
        });
      }
      
      // Get the model dynamically
      const Model = require(`../models/${modelName}`);
      const resource = await Model.findById(resourceId);
      
      if (!resource) {
        return res.status(404).json({
          success: false,
          message: 'Resource not found',
        });
      }
      
      // Check if user owns the resource
      if (resource.owner && resource.owner.toString() === req.user.id) {
        return next();
      }
      
      // Check for userId field (for User model)
      if (resource.userId && resource.userId.toString() === req.user.id) {
        return next();
      }
      
      // Check for user field
      if (resource.user && resource.user.toString() === req.user.id) {
        return next();
      }
      
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource',
      });
    } catch (error) {
      next(error);
  }
  };
};

// @desc    Check if user owns a property
// @access  Private
const isPropertyOwner = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized',
      });
    }
    
    // Admin can access any property
    if (req.user.role === 'admin') {
      return next();
    }
    
    const Property = require('../models/Property');
    const property = await Property.findById(req.params.id || req.params.propertyId);
    
    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }
    
    if (property.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You do not own this property',
      });
    }
    
    next();
  } catch (error) {
    next(error);
  }
};

// @desc    Rate limiting middleware (optional)
// @access  All
const rateLimiter = (windowMs = 15 * 60 * 1000, max = 100) => {
  const requests = new Map();
  
  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    if (!requests.has(ip)) {
      requests.set(ip, []);
    }
    
    const timestamps = requests.get(ip).filter(t => now - t < windowMs);
    timestamps.push(now);
    requests.set(ip, timestamps);
    
    if (timestamps.length > max) {
      return res.status(429).json({
        success: false,
        message: `Too many requests, please try again later. Limit: ${max} requests per ${windowMs / 1000 / 60} minutes.`,
      });
    }
    
    next();
  };
};

module.exports = {
  protect,
  restrictTo,
  optionalAuth,
  checkOwnership,
  isPropertyOwner,
  rateLimiter,
};