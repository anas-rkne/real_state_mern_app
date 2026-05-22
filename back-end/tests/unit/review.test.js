// backend/tests/unit/review.test.js

const Review = require('../../src/models/Review');
const Property = require('../../src/models/Property');
const User = require('../../src/models/User');
const Notification = require('../../src/models/Notification');
const {
  createReview,
  getPropertyReviews,
  getMyReviews,
  getOwnerReviews,
  updateReview,
  deleteReview,
  toggleLikeReview,
  reportReview
} = require('../../src/controllers/reviewController');

// Mock dependencies
jest.mock('../../src/models/Review');
jest.mock('../../src/models/Property');
jest.mock('../../src/models/User');
jest.mock('../../src/models/Notification');

const mongoose = require('mongoose');

beforeAll(() => {
  jest.spyOn(mongoose.Types, 'ObjectId').mockImplementation(id => id || 'id');
});

describe('⭐ Review Controller - Unit Tests', () => {
  
  let req, res, next;
  
  beforeEach(() => {
    req = { body: {}, params: {}, query: {}, user: null };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  // ==================== 1. اختبار إنشاء تقييم ====================
  describe('➕ createReview', () => {
    
    beforeEach(() => {
      req.user = { id: 'user-1', name: 'أحمد' };
      req.body = {
        propertyId: 'property-1',
        rating: 5,
        comment: 'عقار ممتاز جداً'
      };
    });
    
    test('✅ should create review successfully', async () => {
      const mockProperty = {
        _id: 'property-1',
        title: 'عقار ممتاز',
        owner: { _id: 'owner-1', name: 'مالك العقار' },
        rating: 0,
        reviewsCount: 0,
        save: jest.fn().mockResolvedValue(true)
      };
      const propQuery = Promise.resolve(mockProperty);
      propQuery.populate = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      Review.findOne.mockResolvedValue(null);
      
      const mockReview = {
        _id: 'review-1',
        property: 'property-1',
        user: 'user-1',
        rating: 5,
        comment: 'عقار ممتاز جداً',
        save: jest.fn().mockResolvedValue(true),
        populate: jest.fn().mockReturnThis()
      };
      Review.create.mockResolvedValue(mockReview);
      
      const mockAggregate = [
        { _id: null, avgRating: 5, count: 1 }
      ];
      Review.aggregate.mockResolvedValue(mockAggregate);
      
      const findPropQuery = Promise.resolve([{ _id: 'property-1' }]);
      findPropQuery.select = jest.fn().mockReturnValue(findPropQuery);
      Property.find.mockReturnValue(findPropQuery);
      
      await createReview(req, res, next);
      
      expect(Review.create).toHaveBeenCalled();
      expect(Property.findByIdAndUpdate).toHaveBeenCalled();
      expect(Notification.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Review created successfully'
      }));
    });
    
    test('❌ should return error if property not found', async () => {
      const propQuery = Promise.resolve(null);
      propQuery.populate = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      await createReview(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Property not found'
      }));
    });
    
    test('❌ should return error if user tries to review own property', async () => {
      const mockProperty = {
        _id: 'property-1',
        owner: { _id: 'user-1' }
      };
      const propQuery = Promise.resolve(mockProperty);
      propQuery.populate = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      await createReview(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'You cannot review your own property'
      }));
    });
    
    test('❌ should return error if user already reviewed property', async () => {
      const mockProperty = {
        _id: 'property-1',
        owner: { _id: 'owner-1' }
      };
      const propQuery = Promise.resolve(mockProperty);
      propQuery.populate = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      Review.findOne.mockResolvedValue({ _id: 'existing-review' });
      
      await createReview(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'You have already reviewed this property'
      }));
    });
    
    test('❌ should return error if rating is invalid', async () => {
      req.body.rating = 6;
      
      await createReview(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Rating must be between 1 and 5'
      }));
    });
  });

  // ==================== 2. اختبار جلب تقييمات عقار ====================
  describe('📋 getPropertyReviews', () => {
    
    beforeEach(() => {
      req.params = { propertyId: 'property-1' };
      req.query = { page: '1', limit: '10' };
    });
    
    test('✅ should return property reviews with stats', async () => {
      const mockProperty = {
        _id: 'property-1',
        title: 'عقار ممتاز',
        rating: 4.5,
        reviewsCount: 2
      };
      const propQuery = Promise.resolve(mockProperty);
      propQuery.select = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      const mockReviews = [
        { _id: '1', rating: 5, comment: 'ممتاز', user: { name: 'أحمد' } },
        { _id: '2', rating: 4, comment: 'جيد', user: { name: 'محمد' } }
      ];
      
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockReviews)
      };
      Review.find.mockReturnValue(mockQuery);
      Review.countDocuments.mockResolvedValue(2);
      
      const mockDistribution = [
        { _id: 5, count: 1 },
        { _id: 4, count: 1 }
      ];
      Review.aggregate.mockResolvedValue(mockDistribution);
      
      await getPropertyReviews(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          property: expect.objectContaining({
            title: 'عقار ممتاز',
            averageRating: 4.5,
            totalReviews: 2
          }),
          ratingDistribution: { 5: 1, 4: 1, 3: 0, 2: 0, 1: 0 },
          reviews: mockReviews
        })
      }));
    });
    
    test('❌ should return error if property not found', async () => {
      const propQuery = Promise.resolve(null);
      propQuery.select = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      await getPropertyReviews(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Property not found'
      }));
    });
  });

  // ==================== 3. اختبار تحديث تقييم ====================
  describe('✏️ updateReview', () => {
    
    beforeEach(() => {
      req.params = { id: 'review-1' };
      req.user = { id: 'user-1' };
      req.body = { rating: 4, comment: 'تحديث التقييم' };
    });
    
    test('✅ should update review (owner)', async () => {
      const mockReview = {
        _id: 'review-1',
        user: 'user-1',
        rating: 5,
        comment: 'قديم',
        property: 'property-1',
        save: jest.fn().mockResolvedValue(true)
      };
      
      Review.findById.mockResolvedValue(mockReview);
      
      const mockProperty = { _id: 'property-1', owner: 'owner-1' };
      Property.findById.mockResolvedValue(mockProperty);
      
      const mockAggregate = [{ _id: null, avgRating: 4.5, count: 1 }];
      Review.aggregate.mockResolvedValue(mockAggregate);
      
      const findPropQuery = Promise.resolve([{ _id: 'property-1' }]);
      findPropQuery.select = jest.fn().mockReturnValue(findPropQuery);
      Property.find.mockReturnValue(findPropQuery);
      
      await updateReview(req, res, next);
      
      expect(mockReview.rating).toBe(4);
      expect(mockReview.comment).toBe('تحديث التقييم');
      expect(mockReview.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Review updated successfully'
      }));
    });
    
    test('❌ should return error if user is not owner', async () => {
      const mockReview = {
        _id: 'review-1',
        user: 'other-user',
        property: 'property-1'
      };
      
      Review.findById.mockResolvedValue(mockReview);
      
      await updateReview(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized to update this review'
      }));
    });
  });

  // ==================== 4. اختبار حذف تقييم ====================
  describe('🗑️ deleteReview', () => {
    
    beforeEach(() => {
      req.params = { id: 'review-1' };
      req.user = { id: 'user-1' };
    });
    
    test('✅ should delete review (owner)', async () => {
      const mockReview = {
        _id: 'review-1',
        user: 'user-1',
        property: 'property-1',
        deleteOne: jest.fn().mockResolvedValue(true)
      };
      
      Review.findById.mockResolvedValue(mockReview);
      
      const mockProperty = { _id: 'property-1', owner: 'owner-1' };
      Property.findById.mockResolvedValue(mockProperty);
      
      const findPropQuery = Promise.resolve([{ _id: 'property-1' }]);
      findPropQuery.select = jest.fn().mockReturnValue(findPropQuery);
      Property.find.mockReturnValue(findPropQuery);
      
      await deleteReview(req, res, next);
      
      expect(mockReview.deleteOne).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Review deleted successfully'
      }));
    });
  });

  // ==================== 5. اختبار الإعجاب بتقييم ====================
  describe('👍 toggleLikeReview', () => {
    
    beforeEach(() => {
      req.params = { id: 'review-1' };
      req.user = { id: 'user-1' };
    });
    
    test('✅ should like a review', async () => {
      const mockReview = {
        _id: 'review-1',
        likes: [],
        save: jest.fn().mockResolvedValue(true)
      };
      
      Review.findById.mockResolvedValue(mockReview);
      
      await toggleLikeReview(req, res, next);
      
      expect(mockReview.likes).toContain('user-1');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Review liked',
        liked: true,
        likesCount: 1
      }));
    });
    
    test('✅ should unlike a review', async () => {
      const mockReview = {
        _id: 'review-1',
        likes: ['user-1'],
        save: jest.fn().mockResolvedValue(true)
      };
      
      Review.findById.mockResolvedValue(mockReview);
      
      await toggleLikeReview(req, res, next);
      
      expect(mockReview.likes).not.toContain('user-1');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Review unliked',
        liked: false,
        likesCount: 0
      }));
    });
  });
});