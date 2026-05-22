const Contact = require('../../src/models/Contact');
const User = require('../../src/models/User');
const { sendEmail } = require('../../src/services/emailService');
const {
  submitContactForm,
  getContactMessages,
  getContactMessageById,
  replyToContactMessage,
  updateContactStatus,
  deleteContactMessage
} = require('../../src/controllers/contactController');

jest.mock('../../src/models/Contact');
jest.mock('../../src/models/User');
jest.mock('../../src/services/emailService');

describe('📧 Contact Controller - Unit Tests', () => {
  let req, res, next;

  beforeEach(() => {
    req = { body: {}, params: {}, query: {}, user: { id: 'admin-1', role: 'admin' } };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('📝 submitContactForm', () => {
    test('✅ should submit contact form successfully', async () => {
      req.body = {
        name: 'أحمد',
        email: 'ahmed@example.com',
        subject: 'استفسار',
        message: 'أود الاستفسار عن عقار'
      };

      const mockContact = {
        _id: 'contact-1',
        name: 'أحمد',
        email: 'ahmed@example.com',
        subject: 'استفسار',
        message: 'أود الاستفسار عن عقار',
        status: 'pending'
      };

      Contact.create.mockResolvedValue(mockContact);
      User.find.mockResolvedValue([{ email: 'admin@example.com' }]);
      sendEmail.mockResolvedValue(true);

      await submitContactForm(req, res, next);

      expect(Contact.create).toHaveBeenCalledWith(expect.objectContaining({
        name: 'أحمد',
        email: 'ahmed@example.com',
        subject: 'استفسار',
        message: 'أود الاستفسار عن عقار'
      }));
      expect(sendEmail).toHaveBeenCalledTimes(2); // 1 admin + 1 auto-reply
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: expect.objectContaining({ id: 'contact-1', status: 'pending' })
      }));
    });

    test('✅ should submit contact form as authenticated user', async () => {
      req.user = { id: 'user-1', role: 'user' };
      req.body = {
        name: 'أحمد',
        email: 'ahmed@example.com',
        subject: 'استفسار',
        message: 'أود الاستفسار',
        propertyId: 'prop-1'
      };

      const mockContact = {
        _id: 'contact-2',
        name: 'أحمد',
        email: 'ahmed@example.com',
        userId: 'user-1',
        propertyId: 'prop-1',
        status: 'pending'
      };

      Contact.create.mockResolvedValue(mockContact);
      User.find.mockResolvedValue([]);
      sendEmail.mockResolvedValue(true);

      await submitContactForm(req, res, next);

      expect(Contact.create).toHaveBeenCalledWith(expect.objectContaining({
        userId: 'user-1',
        propertyId: 'prop-1'
      }));
      expect(res.status).toHaveBeenCalledWith(201);
    });

    test('❌ should return 400 if required fields missing', async () => {
      req.body = { name: 'أحمد' };

      await submitContactForm(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Please provide name, email, subject, and message'
      }));
    });

    test('❌ should handle database errors gracefully', async () => {
      req.body = {
        name: 'أحمد',
        email: 'ahmed@example.com',
        subject: 'استفسار',
        message: 'رسالة'
      };

      const error = new Error('Database error');
      Contact.create.mockRejectedValue(error);

      await submitContactForm(req, res, next);

      expect(next).toHaveBeenCalledWith(error);
    });
  });

  describe('📋 getContactMessages', () => {
    test('✅ should return contact messages with pagination', async () => {
      req.query = { page: '1', limit: '20' };

      const mockMessages = [
        { _id: '1', name: 'أحمد', subject: 'استفسار', status: 'pending', isRead: false, createdAt: new Date() },
        { _id: '2', name: 'سامر', subject: 'شكوى', status: 'replied', isRead: true, createdAt: new Date() }
      ];

      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockMessages)
      };
      Contact.find.mockReturnValue(mockQuery);
      Contact.countDocuments.mockResolvedValue(10);
      Contact.aggregate.mockResolvedValue([
        { _id: 'pending', count: 5 },
        { _id: 'replied', count: 3 },
        { _id: 'resolved', count: 2 }
      ]);

      await getContactMessages(req, res, next);

      expect(Contact.find).toHaveBeenCalledWith({});
      expect(Contact.aggregate).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 2,
        total: 10,
        pagination: expect.objectContaining({
          currentPage: 1
        })
      }));
    });

    test('✅ should filter by status and isRead', async () => {
      req.query = { status: 'pending', isRead: 'false' };

      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      };
      Contact.find.mockReturnValue(mockQuery);
      Contact.countDocuments.mockResolvedValue(5);
      Contact.aggregate.mockResolvedValue([]);

      await getContactMessages(req, res, next);

      expect(Contact.find).toHaveBeenCalledWith({ status: 'pending', isRead: false });
    });

    test('✅ should handle empty messages', async () => {
      req.query = {};

      const mockQuery = {
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      };
      Contact.find.mockReturnValue(mockQuery);
      Contact.countDocuments.mockResolvedValue(0);
      Contact.aggregate.mockResolvedValue([]);

      await getContactMessages(req, res, next);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        count: 0,
        total: 0
      }));
    });

    test('❌ should handle database errors gracefully', async () => {
      const error = new Error('Database error');
      Contact.find.mockImplementation(() => { throw error; });

      await getContactMessages(req, res, next);

      expect(next).toHaveBeenCalledWith(error);
    });
  });

  describe('🔍 getContactMessageById', () => {
    test('✅ should return message and mark as read', async () => {
      req.params = { id: 'contact-1' };

      const mockMessage = {
        _id: 'contact-1',
        name: 'أحمد',
        subject: 'استفسار',
        message: 'رسالة',
        isRead: false,
        readAt: null,
        save: jest.fn().mockResolvedValue(true)
      };

      Contact.findById.mockResolvedValue(mockMessage);

      await getContactMessageById(req, res, next);

      expect(mockMessage.isRead).toBe(true);
      expect(mockMessage.readAt).toBeDefined();
      expect(mockMessage.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        data: mockMessage
      }));
    });

    test('❌ should return 404 if message not found', async () => {
      req.params = { id: 'non-existent' };
      Contact.findById.mockResolvedValue(null);

      await getContactMessageById(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Message not found'
      }));
    });
  });

  describe('📨 replyToContactMessage', () => {
    test('✅ should reply to contact message successfully', async () => {
      req.params = { id: 'contact-1' };
      req.body = { replyMessage: 'شكراً لتواصلك، سنقوم بالرد قريباً' };

      const mockContact = {
        _id: 'contact-1',
        name: 'أحمد',
        email: 'ahmed@example.com',
        subject: 'استفسار',
        message: 'رسالة',
        status: 'pending',
        replyMessage: null,
        repliedBy: null,
        repliedAt: null,
        save: jest.fn().mockResolvedValue(true)
      };

      Contact.findById.mockResolvedValue(mockContact);
      sendEmail.mockResolvedValue(true);

      await replyToContactMessage(req, res, next);

      expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({
        to: 'ahmed@example.com',
        subject: expect.stringContaining('رد على استفسارك')
      }));
      expect(mockContact.status).toBe('replied');
      expect(mockContact.replyMessage).toBe('شكراً لتواصلك، سنقوم بالرد قريباً');
      expect(mockContact.repliedBy).toBe('admin-1');
      expect(mockContact.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Reply sent successfully'
      }));
    });

    test('❌ should return 400 if reply message is empty', async () => {
      req.params = { id: 'contact-1' };
      req.body = { replyMessage: '' };

      await replyToContactMessage(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Reply message is required'
      }));
    });

    test('❌ should return 404 if contact not found', async () => {
      req.params = { id: 'non-existent' };
      req.body = { replyMessage: 'رد تجريبي' };
      Contact.findById.mockResolvedValue(null);

      await replyToContactMessage(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('🔒 updateContactStatus', () => {
    test('✅ should update status successfully', async () => {
      req.params = { id: 'contact-1' };
      req.body = { status: 'resolved' };

      const mockContact = {
        _id: 'contact-1',
        status: 'pending',
        save: jest.fn().mockResolvedValue(true)
      };

      Contact.findById.mockResolvedValue(mockContact);

      await updateContactStatus(req, res, next);

      expect(mockContact.status).toBe('resolved');
      expect(mockContact.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Status updated successfully'
      }));
    });

    test('❌ should return 400 for invalid status', async () => {
      req.params = { id: 'contact-1' };
      req.body = { status: 'invalid-status' };

      await updateContactStatus(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: false,
        message: 'Invalid status'
      }));
    });

    test('❌ should return 404 if contact not found', async () => {
      req.params = { id: 'non-existent' };
      req.body = { status: 'resolved' };
      Contact.findById.mockResolvedValue(null);

      await updateContactStatus(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('🗑️ deleteContactMessage', () => {
    test('✅ should delete contact message successfully', async () => {
      req.params = { id: 'contact-1' };

      const mockContact = {
        _id: 'contact-1',
        deleteOne: jest.fn().mockResolvedValue(true)
      };

      Contact.findById.mockResolvedValue(mockContact);

      await deleteContactMessage(req, res, next);

      expect(mockContact.deleteOne).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        success: true,
        message: 'Message deleted successfully'
      }));
    });

    test('❌ should return 404 if contact not found', async () => {
      req.params = { id: 'non-existent' };
      Contact.findById.mockResolvedValue(null);

      await deleteContactMessage(req, res, next);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });
});
