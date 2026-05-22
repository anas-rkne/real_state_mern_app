// backend/tests/unit/conversation.test.js

const Conversation = require('../../src/models/Conversation');
const Message = require('../../src/models/Message');
const Property = require('../../src/models/Property');
const User = require('../../src/models/User');
const Notification = require('../../src/models/Notification');
const {
  startConversation,
  getMyConversations,
  getConversationById,
  sendMessage,
  closeConversation,
  markMessagesAsRead,
  getUnreadCount,
  deleteMessage,
  pinConversation,
  unpinConversation,
  muteConversation,
  unmuteConversation
} = require('../../src/controllers/conversationController');

// Mock dependencies
jest.mock('../../src/models/Conversation');
jest.mock('../../src/models/Message');
jest.mock('../../src/models/Property');
jest.mock('../../src/models/User');
jest.mock('../../src/models/Notification');

describe('💬 Conversation Controller - Unit Tests', () => {
  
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

  // ==================== 1. اختبار بدء محادثة جديدة ====================
  describe('🚀 startConversation', () => {
    
    beforeEach(() => {
      req.user = { id: 'user-1', name: 'أحمد', email: 'ahmed@example.com' };
      req.body = {
        propertyId: 'property-1',
        recipientId: 'user-2',
        initialMessage: 'مرحباً، أنا مهتم بالعقار'
      };
    });
    
    test('✅ should start new conversation successfully', async () => {
      const mockProperty = {
        _id: 'property-1',
        title: 'عقار ممتاز',
        owner: 'user-2'
      };
      Property.findById.mockResolvedValue(mockProperty);
      
      const mockRecipient = { _id: 'user-2', name: 'محمد' };
      User.findById.mockResolvedValue(mockRecipient);
      
      Conversation.findOne.mockResolvedValue(null);
      
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-1', 'user-2'],
        property: 'property-1',
        status: 'active',
        unreadCount: new Map(),
        save: jest.fn().mockResolvedValue(true),
        updateLastMessage: jest.fn().mockResolvedValue(true),
        metadata: { initiatedBy: 'user-1' }
      };
      Conversation.create.mockResolvedValue(mockConversation);
      
      Message.create.mockResolvedValue({ _id: 'msg-1', content: req.body.initialMessage });
      
      const convFindQuery = Promise.resolve(mockConversation);
      convFindQuery.populate = jest.fn().mockReturnValue(convFindQuery);
      Conversation.findById.mockReturnValue(convFindQuery);
      
      await startConversation(req, res, next);
      
      expect(Conversation.create).toHaveBeenCalled();
      expect(Message.create).toHaveBeenCalled();
      expect(Notification.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Conversation started successfully'
      }));
    });
    
    test('✅ should return existing conversation if found', async () => {
      const existingConv = {
        _id: 'existing-conv',
        participants: ['user-1', 'user-2']
      };
      
      Property.findById.mockResolvedValue({ _id: 'property-1', title: 'عقار' });
      User.findById.mockResolvedValue({ _id: 'user-2' });
      Conversation.findOne.mockResolvedValue(existingConv);
      
      await startConversation(req, res, next);
      
      expect(Conversation.create).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Conversation already exists',
        data: existingConv
      }));
    });
    
    test('❌ should return error if property not found', async () => {
      Property.findById.mockResolvedValue(null);
      
      await startConversation(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Property not found'
      }));
    });
    
    test('❌ should return error if recipient not found', async () => {
      Property.findById.mockResolvedValue({ _id: 'property-1' });
      User.findById.mockResolvedValue(null);
      
      await startConversation(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Recipient not found'
      }));
    });
    
    test('✅ should start conversation without initial message', async () => {
      req.body.initialMessage = null;
      
      Property.findById.mockResolvedValue({ _id: 'property-1', title: 'عقار' });
      User.findById.mockResolvedValue({ _id: 'user-2' });
      Conversation.findOne.mockResolvedValue(null);
      Conversation.create.mockResolvedValue({ _id: 'conv-1', participants: ['user-1', 'user-2'], unreadCount: new Map(), save: jest.fn() });
      
      await startConversation(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  // ==================== 2. اختبار جلب محادثات المستخدم ====================
  describe('📋 getMyConversations', () => {
    
    beforeEach(() => {
      req.user = { id: 'user-1' };
      req.query = { page: '1', limit: '20', status: 'all' };
    });
    
    test('✅ should return user conversations with pagination', async () => {
      const mockConvs = [
        { _id: 'conv-1', participants: ['user-1', 'user-2'], lastMessage: 'مرحباً' },
        { _id: 'conv-2', participants: ['user-1', 'user-3'], lastMessage: 'شكراً' }
      ];
      mockConvs.forEach(c => {
        c.toObject = jest.fn().mockReturnValue(c);
        c.getUnreadCount = jest.fn().mockReturnValue(0);
      });
      
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockConvs)
      };
      Conversation.find.mockReturnValue(mockQuery);
      Conversation.countDocuments.mockResolvedValue(10);
      Message.countDocuments.mockResolvedValue(3);
      
      await getMyConversations(req, res, next);
      
      expect(Conversation.find).toHaveBeenCalledWith({ participants: 'user-1' });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 2,
        total: 10,
        totalUnread: 3
      }));
    });
    
    test('✅ should filter by status', async () => {
      req.query.status = 'active';
      
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      };
      Conversation.find.mockReturnValue(mockQuery);
      Conversation.countDocuments.mockResolvedValue(0);
      Message.countDocuments.mockResolvedValue(0);
      
      await getMyConversations(req, res, next);
      
      expect(Conversation.find).toHaveBeenCalledWith({
        participants: 'user-1',
        status: 'active'
      });
    });
    
    test('✅ should handle empty conversations', async () => {
      const mockQuery = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      };
      Conversation.find.mockReturnValue(mockQuery);
      Conversation.countDocuments.mockResolvedValue(0);
      Message.countDocuments.mockResolvedValue(0);
      
      await getMyConversations(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 0,
        total: 0,
        data: []
      }));
    });
  });

  // ==================== 3. اختبار جلب محادثة محددة ====================
  describe('🔍 getConversationById', () => {
    
    beforeEach(() => {
      req.params = { conversationId: 'conv-1' };
      req.user = { id: 'user-1', role: 'user' };
      req.query = { page: '1', limit: '50' };
    });
    
    test('✅ should return conversation with messages', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: [{ _id: 'user-1' }, { _id: 'user-2' }],
        status: 'active',
        save: jest.fn().mockResolvedValue(true),
        lastReadAt: new Map(),
        unreadCount: new Map(),
      };
      
      const convQuery = Promise.resolve(mockConversation);
      convQuery.populate = jest.fn().mockReturnValue(convQuery);
      Conversation.findById.mockReturnValue(convQuery);
      
      const mockMessages = [
        { _id: 'msg-1', content: 'مرحباً', createdAt: new Date() },
        { _id: 'msg-2', content: 'أهلاً', createdAt: new Date() }
      ];
      
      Message.find.mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockMessages)
      });
      Message.countDocuments.mockResolvedValue(2);
      
      await getConversationById(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockConversation,
        messages: expect.any(Array),
        pagination: expect.any(Object)
      }));
    });
    
    test('❌ should return 404 if conversation not found', async () => {
      const convQuery = Promise.resolve(null);
      convQuery.populate = jest.fn().mockReturnValue(convQuery);
      Conversation.findById.mockReturnValue(convQuery);
      
      await getConversationById(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Conversation not found'
      }));
    });
    
    test('❌ should return 403 if user is not participant', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: [{ _id: 'user-3' }, { _id: 'user-4' }]
      };
      
      const convQuery = Promise.resolve(mockConversation);
      convQuery.populate = jest.fn().mockReturnValue(convQuery);
      Conversation.findById.mockReturnValue(convQuery);
      
      await getConversationById(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized to view this conversation'
      }));
    });
  });

  // ==================== 4. اختبار إرسال رسالة ====================
  describe('📨 sendMessage', () => {
    
    beforeEach(() => {
      req.params = { conversationId: 'conv-1' };
      req.user = { id: 'user-1', name: 'أحمد', avatar: 'avatar.jpg' };
      req.body = {
        content: 'مرحباً، هل العقار ما زال متاحاً؟',
        messageType: 'text'
      };
    });
    
    test('✅ should send message successfully', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-1', 'user-2'],
        status: 'active',
        isParticipant: jest.fn().mockReturnValue(true),
        updateLastMessage: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true),
        unreadCount: new Map()
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      
      const mockMessage = {
        _id: 'msg-1',
        conversation: 'conv-1',
        sender: 'user-1',
        content: 'مرحباً، هل العقار ما زال متاحاً؟',
        populate: jest.fn().mockReturnThis(),
        save: jest.fn().mockResolvedValue(true)
      };
      Message.create.mockResolvedValue(mockMessage);
      
      await sendMessage(req, res, next);
      
      expect(Message.create).toHaveBeenCalled();
      expect(mockConversation.updateLastMessage).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockMessage
      }));
    });
    
    test('❌ should return error if content is empty', async () => {
      req.body.content = '';
      
      await sendMessage(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Message content or attachments are required'
      }));
    });
    
    test('❌ should return error if conversation not found', async () => {
      Conversation.findById.mockResolvedValue(null);
      
      await sendMessage(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Conversation not found'
      }));
    });
    
    test('❌ should return error if user is not participant', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-2', 'user-3'],
        status: 'active',
        isParticipant: jest.fn().mockReturnValue(false)
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      
      await sendMessage(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized to send messages in this conversation'
      }));
    });
    
    test('❌ should return error if conversation is closed', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-1', 'user-2'],
        status: 'closed',
        isParticipant: jest.fn().mockReturnValue(true)
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      
      await sendMessage(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Cannot send messages in closed conversation'
      }));
    });
  });

  // ==================== 5. اختبار إغلاق محادثة ====================
  describe('🔒 closeConversation', () => {
    
    beforeEach(() => {
      req.params = { conversationId: 'conv-1' };
      req.user = { id: 'user-1', name: 'أحمد', role: 'user' };
    });
    
    test('✅ should close conversation successfully', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: [{ _id: 'user-1' }, { _id: 'user-2' }],
        status: 'active',
        save: jest.fn().mockResolvedValue(true),
        closedBy: null,
        closedAt: null
      };
      
      const convQuery = Promise.resolve(mockConversation);
      convQuery.populate = jest.fn().mockReturnValue(convQuery);
      Conversation.findById.mockReturnValue(convQuery);
      Message.create.mockResolvedValue({ _id: 'system-msg' });
      
      await closeConversation(req, res, next);
      
      expect(mockConversation.status).toBe('closed');
      expect(mockConversation.closedBy).toBe('user-1');
      expect(mockConversation.closedAt).toBeDefined();
      expect(Message.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Conversation closed successfully'
      }));
    });
    
    test('❌ should return error if conversation already closed', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: [{ _id: 'user-1' }, { _id: 'user-2' }],
        status: 'closed'
      };
      
      const convQuery = Promise.resolve(mockConversation);
      convQuery.populate = jest.fn().mockReturnValue(convQuery);
      Conversation.findById.mockReturnValue(convQuery);
      
      await closeConversation(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Conversation is already closed'
      }));
    });
    
    test('❌ should return error if user is not participant', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: [{ _id: 'user-2' }, { _id: 'user-3' }],
        status: 'active'
      };
      
      const convQuery = Promise.resolve(mockConversation);
      convQuery.populate = jest.fn().mockReturnValue(convQuery);
      Conversation.findById.mockReturnValue(convQuery);
      
      await closeConversation(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized to close this conversation'
      }));
    });
  });

  // ==================== 6. اختبار تعليم الرسائل كمقروءة ====================
  describe('✓ markMessagesAsRead', () => {
    
    beforeEach(() => {
      req.params = { conversationId: 'conv-1' };
      req.user = { id: 'user-1' };
    });
    
    test('✅ should mark messages as read successfully', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-1', 'user-2'],
        isParticipant: jest.fn().mockReturnValue(true),
        save: jest.fn().mockResolvedValue(true),
        lastReadAt: new Map(),
        unreadCount: new Map()
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      Message.updateMany.mockResolvedValue({ modifiedCount: 5 });
      
      await markMessagesAsRead(req, res, next);
      
      expect(Message.updateMany).toHaveBeenCalled();
      expect(mockConversation.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Messages marked as read',
        count: 5
      }));
    });
    
    test('❌ should return error if user is not participant', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-2', 'user-3'],
        isParticipant: jest.fn().mockReturnValue(false)
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      
      await markMessagesAsRead(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized'
      }));
    });
  });

  // ==================== 7. اختبار تثبيت/كتم المحادثة ====================
  describe('📌 Pin/Unpin Conversation', () => {
    
    beforeEach(() => {
      req.params = { conversationId: 'conv-1' };
      req.user = { id: 'user-1' };
    });
    
    test('✅ should pin conversation', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-1', 'user-2'],
        pinnedBy: [],
        isParticipant: jest.fn().mockReturnValue(true),
        pin: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true)
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      
      await pinConversation(req, res, next);
      
      expect(mockConversation.pin).toHaveBeenCalledWith('user-1');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Conversation pinned'
      }));
    });
    
    test('✅ should unpin conversation', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-1', 'user-2'],
        pinnedBy: ['user-1'],
        isParticipant: jest.fn().mockReturnValue(true),
        unpin: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true)
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      
      await unpinConversation(req, res, next);
      
      expect(mockConversation.unpin).toHaveBeenCalledWith('user-1');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Conversation unpinned'
      }));
    });
    
    test('✅ should mute conversation', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-1', 'user-2'],
        mutedBy: [],
        isParticipant: jest.fn().mockReturnValue(true),
        mute: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true)
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      
      await muteConversation(req, res, next);
      
      expect(mockConversation.mute).toHaveBeenCalledWith('user-1');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Conversation muted'
      }));
    });
    
    test('✅ should unmute conversation', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-1', 'user-2'],
        mutedBy: ['user-1'],
        isParticipant: jest.fn().mockReturnValue(true),
        unmute: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true)
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      
      await unmuteConversation(req, res, next);
      
      expect(mockConversation.unmute).toHaveBeenCalledWith('user-1');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Conversation unmuted'
      }));
    });
    
    test('❌ should return error if user is not participant', async () => {
      const mockConversation = {
        _id: 'conv-1',
        participants: ['user-2', 'user-3'],
        isParticipant: jest.fn().mockReturnValue(false)
      };
      
      Conversation.findById.mockResolvedValue(mockConversation);
      
      await pinConversation(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Not authorized'
      }));
    });
  });
});