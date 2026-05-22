// backend/tests/unit/interest.test.js

const Interest = require('../../src/models/Interest');
const Property = require('../../src/models/Property');
const Conversation = require('../../src/models/Conversation');
const Notification = require('../../src/models/Notification');
const {
  createInterest,
  getMyInterests,
  getPropertyInterests,
  updateInterestStatus,
  getInterestById
} = require('../../src/controllers/interestController');

// Mock dependencies
jest.mock('../../src/models/Interest');
jest.mock('../../src/models/Property');
jest.mock('../../src/models/Conversation');
jest.mock('../../src/models/Notification');

describe('💌 Interest Controller - Unit Tests', () => {
  
  let req, res, next;
  
  beforeEach(() => {
    req = { body: {}, params: {}, query: {}, user: null, app: { get: jest.fn() } };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  // ==================== 1. اختبار إنشاء طلب اهتمام ====================
  describe('➕ createInterest', () => {
    
    beforeEach(() => {
      req.user = { id: 'user-1', name: 'أحمد', phone: '0999123456', email: 'ahmed@example.com' };
      req.body = {
        propertyId: 'property-1',
        message: 'أنا مهتم جداً بهذا العقار',
        proposedPrice: '450000000'
      };
    });
    
    test('✅ should create interest request successfully', async () => {
      const mockProperty = {
        _id: 'property-1',
        title: 'عقار ممتاز',
        status: 'published',
        owner: { _id: 'owner-1', name: 'مالك العقار' },
      };
      const propQuery = Promise.resolve(mockProperty);
      propQuery.populate = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      Interest.findOne.mockResolvedValue(null);
      
      const mockInterest = {
        _id: 'interest-1',
        property: 'property-1',
        user: 'user-1',
        status: 'pending',
        save: jest.fn().mockResolvedValue(true)
      };
      Interest.create.mockResolvedValue(mockInterest);
      
      const mockConversation = { _id: 'conv-1' };
      Conversation.create.mockResolvedValue(mockConversation);
      
      await createInterest(req, res, next);
      
      expect(Interest.create).toHaveBeenCalled();
      expect(Conversation.create).toHaveBeenCalled();
      expect(Notification.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockInterest,
        conversationId: 'conv-1'
      }));
    });
    
    test('❌ should return error if property not found', async () => {
      const propQuery = Promise.resolve(null);
      propQuery.populate = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      await createInterest(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Property not found'
      }));
    });
    
    test('❌ should return error if property is not published', async () => {
      const mockProperty = {
        _id: 'property-1',
        status: 'draft',
        owner: { _id: 'owner-1' }
      };
      const propQuery = Promise.resolve(mockProperty);
      propQuery.populate = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      await createInterest(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Cannot express interest in property with status: draft. Only published properties are available.'
      }));
    });
    
    test('❌ should return error if user is property owner', async () => {
      req.user = { id: 'owner-1' };
      
      const mockProperty = {
        _id: 'property-1',
        status: 'published',
        owner: { _id: 'owner-1' }
      };
      const propQuery = Promise.resolve(mockProperty);
      propQuery.populate = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      await createInterest(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'You cannot express interest in your own property'
      }));
    });
    
    test('❌ should return error if duplicate interest exists', async () => {
      const mockProperty = {
        _id: 'property-1',
        status: 'published',
        owner: { _id: 'owner-1' }
      };
      const propQuery = Promise.resolve(mockProperty);
      propQuery.populate = jest.fn().mockReturnValue(propQuery);
      Property.findById.mockReturnValue(propQuery);
      
      Interest.findOne.mockResolvedValue({ _id: 'existing-interest', status: 'pending' });
      
      await createInterest(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'You already have a pending or accepted interest for this property'
      }));
    });
  });

  // ==================== 2. اختبار قبول طلب اهتمام ====================
  describe('✅ updateInterestStatus - Accept', () => {
    
    beforeEach(() => {
      req.params = { interestId: 'interest-1' };
      req.user = { id: 'owner-1', role: 'user' };
      req.body = { newStatus: 'accepted', responseMessage: 'مرحباً، يسعدنا التواصل معك' };
    });
    
    test('✅ should accept interest request successfully', async () => {
      const mockInterest = {
        _id: 'interest-1',
        property: { _id: 'property-1', owner: 'owner-1', status: 'published', type: 'sale', save: jest.fn().mockResolvedValue(true) },
        user: { _id: 'user-1', name: 'أحمد' },
        status: 'pending',
        accept: jest.fn().mockResolvedValue(true)
      };
      
      const interestQuery = Promise.resolve(mockInterest);
      interestQuery.populate = jest.fn().mockReturnValue(interestQuery);
      Interest.findById.mockReturnValue(interestQuery);
      
      const mockProperty = { _id: 'property-1', status: 'published', save: jest.fn().mockResolvedValue(true) };
      Property.findById.mockResolvedValue(mockProperty);
      
      await updateInterestStatus(req, res, next);
      
      expect(mockInterest.accept).toHaveBeenCalledWith(req.body.responseMessage);
      expect(mockInterest.property.status).toBe('negotiation');
      expect(Notification.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Interest accepted successfully'
      }));
    });
    
    test('❌ should return error if user is not property owner', async () => {
      req.user = { id: 'other-user' };
      
      const mockInterest = {
        _id: 'interest-1',
        property: { _id: 'property-1', owner: 'owner-1' },
        user: { _id: 'user-1' },
        status: 'pending'
      };
      
      const interestQuery = Promise.resolve(mockInterest);
      interestQuery.populate = jest.fn().mockReturnValue(interestQuery);
      Interest.findById.mockReturnValue(interestQuery);
      
      await updateInterestStatus(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Only the property owner can update this status'
      }));
    });
  });

  // ==================== 3. اختبار رفض طلب اهتمام ====================
  describe('❌ updateInterestStatus - Reject', () => {
    
    beforeEach(() => {
      req.params = { interestId: 'interest-1' };
      req.user = { id: 'owner-1', role: 'user' };
      req.body = { newStatus: 'rejected', responseMessage: 'عذراً، العقار غير متاح' };
    });
    
    test('✅ should reject interest request successfully', async () => {
      const mockInterest = {
        _id: 'interest-1',
        property: { _id: 'property-1', owner: 'owner-1' },
        user: { _id: 'user-1' },
        status: 'pending',
        reject: jest.fn().mockResolvedValue(true)
      };
      
      const interestQuery = Promise.resolve(mockInterest);
      interestQuery.populate = jest.fn().mockReturnValue(interestQuery);
      Interest.findById.mockReturnValue(interestQuery);
      
      await updateInterestStatus(req, res, next);
      
      expect(mockInterest.reject).toHaveBeenCalledWith(req.body.responseMessage);
      expect(Notification.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Interest rejected successfully'
      }));
    });
  });

  // ==================== 4. اختبار إكمال طلب اهتمام ====================
  describe('🏁 updateInterestStatus - Complete', () => {
    
    beforeEach(() => {
      req.params = { interestId: 'interest-1' };
      req.user = { id: 'owner-1', role: 'user' };
      req.body = { newStatus: 'completed', responseMessage: 'تمت الصفقة بنجاح' };
    });
    
    test('✅ should complete interest request and update property status', async () => {
      const mockInterest = {
        _id: 'interest-1',
        property: { _id: 'property-1', owner: 'owner-1', status: 'accepted', type: 'sale', save: jest.fn().mockResolvedValue(true) },
        user: { _id: 'user-1' },
        status: 'accepted',
        complete: jest.fn().mockResolvedValue(true)
      };
      
      const interestQuery = Promise.resolve(mockInterest);
      interestQuery.populate = jest.fn().mockReturnValue(interestQuery);
      Interest.findById.mockReturnValue(interestQuery);
      
      const mockProperty = { _id: 'property-1', status: 'accepted', type: 'sale', save: jest.fn().mockResolvedValue(true) };
      Property.findById.mockResolvedValue(mockProperty);
      
      Interest.updateMany.mockResolvedValue({ modifiedCount: 2 });
      
      const findOtherQuery = Promise.resolve([]);
      findOtherQuery.populate = jest.fn().mockReturnValue(findOtherQuery);
      Interest.find.mockReturnValue(findOtherQuery);
      
      await updateInterestStatus(req, res, next);
      
      expect(mockInterest.complete).toHaveBeenCalledWith(req.body.responseMessage);
      expect(mockInterest.property.status).toBe('sold');
      expect(Interest.updateMany).toHaveBeenCalled();
      expect(Notification.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });
  });

  // ==================== 5. اختبار إلغاء طلب اهتمام ====================
  describe('🚫 updateInterestStatus - Cancel', () => {
    
    beforeEach(() => {
      req.params = { interestId: 'interest-1' };
      req.user = { id: 'user-1', role: 'user' };
      req.body = { newStatus: 'cancelled', responseMessage: 'غير مهتم حالياً' };
    });
    
    test('✅ should cancel interest request (requester)', async () => {
      const mockInterest = {
        _id: 'interest-1',
        property: { _id: 'property-1', owner: 'owner-1' },
        user: { _id: 'user-1' },
        status: 'pending',
        cancel: jest.fn().mockResolvedValue(true)
      };
      
      const interestQuery = Promise.resolve(mockInterest);
      interestQuery.populate = jest.fn().mockReturnValue(interestQuery);
      Interest.findById.mockReturnValue(interestQuery);
      
      await updateInterestStatus(req, res, next);
      
      expect(mockInterest.cancel).toHaveBeenCalledWith(req.body.responseMessage);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Interest cancelled successfully'
      }));
    });
  });
});