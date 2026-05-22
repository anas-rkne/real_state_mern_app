// src/controllers/contactController.js
const Contact = require('../models/Contact');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { sendEmail } = require('../services/emailService');

// ==================== CONTACT OPERATIONS ====================

// @desc    Submit contact form
// @route   POST /api/v1/contact
// @access  Public
const submitContactForm = async (req, res, next) => {
  try {
    const { name, email, phone, subject, message, propertyId } = req.body;

    // Validation
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, subject, and message',
      });
    }

    // Create contact message
    const contact = await Contact.create({
      name,
      email,
      phone: phone || '',
      subject,
      message,
      propertyId: propertyId || null,
      userId: req.user?.id || null,
      status: 'pending',
    });

    // Send email notification to admin
    const adminUsers = await User.find({ role: 'admin', isActive: true });
    
    for (const admin of adminUsers) {
      await sendEmail({
        to: admin.email,
        subject: `رسالة جديدة من نموذج الاتصال: ${subject}`,
        html: `
          <h2>رسالة جديدة من ${name}</h2>
          <p><strong>البريد الإلكتروني:</strong> ${email}</p>
          <p><strong>رقم الهاتف:</strong> ${phone || 'غير متوفر'}</p>
          <p><strong>الموضوع:</strong> ${subject}</p>
          <p><strong>الرسالة:</strong></p>
          <p>${message}</p>
          ${propertyId ? `<p><strong>رقم العقار:</strong> ${propertyId}</p>` : ''}
        `,
        text: `رسالة جديدة من ${name}\n\nالبريد الإلكتروني: ${email}\nرقم الهاتف: ${phone || 'غير متوفر'}\nالموضوع: ${subject}\n\nالرسالة:\n${message}`,
      });
    }

    // Send auto-reply to user
    await sendEmail({
      to: email,
      subject: 'شكراً لتواصلك مع عقارات سوريا',
      html: `
        <h2>مرحباً ${name}،</h2>
        <p>شكراً لتواصلك مع فريق عقارات سوريا. لقد استلمنا رسالتك وسنقوم بالرد عليك في أقرب وقت ممكن.</p>
        <p>تفاصيل رسالتك:</p>
        <p><strong>الموضوع:</strong> ${subject}</p>
        <p><strong>الرسالة:</strong> ${message}</p>
        <br/>
        <p>مع الشكر،</p>
        <p>فريق عقارات سوريا</p>
      `,
      text: `مرحباً ${name},\n\nشكراً لتواصلك مع فريق عقارات سوريا. لقد استلمنا رسالتك وسنقوم بالرد عليك في أقرب وقت ممكن.\n\nتفاصيل رسالتك:\nالموضوع: ${subject}\nالرسالة: ${message}\n\nمع الشكر،\nفريق عقارات سوريا`,
    });

    res.status(201).json({
      success: true,
      message: 'Your message has been sent successfully. We will get back to you soon.',
      data: {
        id: contact._id,
        status: contact.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all contact messages (admin only)
// @route   GET /api/v1/contact
// @access  Private (Admin only)
const getContactMessages = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, isRead } = req.query;

    const query = {};
    if (status) query.status = status;
    if (isRead !== undefined) query.isRead = isRead === 'true';

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const messages = await Contact.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Contact.countDocuments(query);
    const totalPages = Math.ceil(total / limitNum);

    // Get statistics
    const stats = await Contact.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const unreadCount = await Contact.countDocuments({ isRead: false });

    res.status(200).json({
      success: true,
      count: messages.length,
      total,
      unreadCount,
      stats,
      pagination: {
        currentPage: pageNum,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
      data: messages,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single contact message
// @route   GET /api/v1/contact/:id
// @access  Private (Admin only)
const getContactMessageById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const message = await Contact.findById(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
      });
    }

    // Mark as read if not already
    if (!message.isRead) {
      message.isRead = true;
      message.readAt = new Date();
      await message.save();
    }

    res.status(200).json({
      success: true,
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reply to contact message
// @route   POST /api/v1/contact/:id/reply
// @access  Private (Admin only)
const replyToContactMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { replyMessage } = req.body;

    if (!replyMessage) {
      return res.status(400).json({
        success: false,
        message: 'Reply message is required',
      });
    }

    const contact = await Contact.findById(id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
      });
    }

    // Send email reply
    await sendEmail({
      to: contact.email,
      subject: `رد على استفسارك: ${contact.subject}`,
      html: `
        <h2>مرحباً ${contact.name}،</h2>
        <p>هذا رد على استفسارك بخصوص: ${contact.subject}</p>
        <div style="background-color: #f0f0f0; padding: 15px; border-radius: 5px; margin: 15px 0;">
          <p><strong>رد فريق الدعم:</strong></p>
          <p>${replyMessage}</p>
        </div>
        <p>للاستفسارات الإضافية، لا تتردد في التواصل معنا مرة أخرى.</p>
        <br/>
        <p>مع الشكر،</p>
        <p>فريق عقارات سوريا</p>
      `,
      text: `مرحباً ${contact.name},\n\nهذا رد على استفسارك بخصوص: ${contact.subject}\n\nرد فريق الدعم:\n${replyMessage}\n\nللاستفسارات الإضافية، لا تتردد في التواصل معنا مرة أخرى.\n\nمع الشكر،\nفريق عقارات سوريا`,
    });

    // Update contact status
    contact.status = 'replied';
    contact.replyMessage = replyMessage;
    contact.repliedBy = req.user.id;
    contact.repliedAt = new Date();
    await contact.save();

    res.status(200).json({
      success: true,
      message: 'Reply sent successfully',
      data: contact,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update contact message status
// @route   PUT /api/v1/contact/:id/status
// @access  Private (Admin only)
const updateContactStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'processing', 'replied', 'resolved', 'spam'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status',
      });
    }

    const contact = await Contact.findById(id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
      });
    }

    contact.status = status;
    await contact.save();

    res.status(200).json({
      success: true,
      message: 'Status updated successfully',
      data: contact,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete contact message
// @route   DELETE /api/v1/contact/:id
// @access  Private (Admin only)
const deleteContactMessage = async (req, res, next) => {
  try {
    const { id } = req.params;

    const contact = await Contact.findById(id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
      });
    }

    await contact.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Message deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitContactForm,
  getContactMessages,
  getContactMessageById,
  replyToContactMessage,
  updateContactStatus,
  deleteContactMessage,
};