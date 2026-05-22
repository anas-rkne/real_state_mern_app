// src/socket/socketManager.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const Notification = require('../models/Notification');

// Store online users
const onlineUsers = new Map();

// ==================== SOCKET.IO INITIALIZATION ====================

const { Server } = require('socket.io');

const initializeSocket = (server) => {
  
const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:5173', 
      'http://localhost:3000', 
      'http://localhost:5000',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:3000'
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  },
  transports: ['polling', 'websocket'],  // ✅ polling أولاً
});

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }
      
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }
      
      if (!user.isActive) {
        return next(new Error('Authentication error: Account deactivated'));
      }
      
      socket.user = user;
      next();
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        next(new Error('Authentication error: Invalid token'));
      } else if (error.name === 'TokenExpiredError') {
        next(new Error('Authentication error: Token expired'));
      } else {
        next(new Error('Authentication error: ' + error.message));
      }
    }
  });

  io.on('connection', (socket) => {
    handleConnection(socket, io);
      socket.on('join_user', (userId) => {
      socket.join(`user_${userId}`);
      console.log(`User ${userId} joined their room`);
    });
    socket.on('disconnect', () => {
      handleDisconnect(socket, io);
    });
    
    // Event handlers
    socket.on('send_message', (data) => handleSendMessage(socket, io, data));
    socket.on('typing', (data) => handleTyping(socket, io, data));
    socket.on('mark_as_read', (data) => handleMarkAsRead(socket, io, data));
    socket.on('join_conversation', (data) => handleJoinConversation(socket, data));
    socket.on('leave_conversation', (data) => handleLeaveConversation(socket, data));
  });

  return io;
};

// ==================== CONNECTION HANDLER ====================

const handleConnection = async (socket, io) => {
  const userId = socket.user._id.toString();
  
  // Add user to online users map
  onlineUsers.set(userId, socket.id);
  
  // Join user to their personal room
  socket.join(`user_${userId}`);
  
  // Update user's last active
  await socket.user.updateLastActive();
  
  console.log(`🟢 User connected: ${socket.user.name} (${userId})`);
  console.log(`📊 Online users: ${onlineUsers.size}`);
  
  // Broadcast user online status to all connected users (optional)
  io.emit('user_status', {
    userId,
    status: 'online',
    name: socket.user.name,
  });
};

// ==================== DISCONNECT HANDLER ====================

const handleDisconnect = async (socket, io) => {
  const userId = socket.user._id.toString();
  
  // Remove user from online users map
  onlineUsers.delete(userId);
  
  // Update user's last active
  await socket.user.updateLastActive();
  
  console.log(`🔴 User disconnected: ${socket.user.name} (${userId})`);
  console.log(`📊 Online users: ${onlineUsers.size}`);
  
  // Broadcast user offline status
  io.emit('user_status', {
    userId,
    status: 'offline',
    name: socket.user.name,
  });
};

// ==================== MESSAGE HANDLER (Relay Only) ====================

const handleSendMessage = async (socket, io, data) => {
  try {
    const { conversationId, content } = data;

    if (!conversationId || !content) return;

    const isParticipant = await Conversation.exists({
      _id: conversationId,
      participants: socket.user._id,
      status: 'active',
    });

    if (!isParticipant) {
      socket.emit('error', { message: 'Not authorized' });
      return;
    }

    io.to(`conv_${conversationId}`).emit('new_message', {
      conversationId,
      message: {
        sender: {
          id: socket.user._id,
          name: socket.user.name,
          avatar: socket.user.avatar,
        },
        content,
        messageType: 'text',
        createdAt: new Date(),
      },
    });
  } catch (error) {
    console.error('Send message relay error:', error);
  }
};

// ==================== TYPING HANDLER ====================

const handleTyping = (socket, io, data) => {
  const { conversationId, isTyping } = data;
  
  if (!conversationId) return;
  
  // Broadcast to other participants in the conversation room
  socket.to(`conv_${conversationId}`).emit('user_typing', {
    userId: socket.user._id,
    userName: socket.user.name,
    conversationId,
    isTyping,
  });
};

// ==================== MARK AS READ HANDLER ====================

const handleMarkAsRead = async (socket, io, data) => {
  try {
    const { conversationId } = data;
    
    if (!conversationId) return;
    
    const conversation = await Conversation.findById(conversationId);
    
    if (!conversation) return;
    
    // Mark all messages as read
    const result = await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: socket.user._id },
        read: false,
      },
      {
        read: true,
        readAt: new Date(),
      }
    );
    
    // Update conversation's lastReadAt
    conversation.lastReadAt.set(socket.user._id.toString(), new Date());
    conversation.unreadCount.set(socket.user._id.toString(), 0);
    await conversation.save({ validateBeforeSave: false });
    
    // Notify other participants that messages were read
    const otherParticipants = conversation.participants.filter(
      p => p.toString() !== socket.user._id.toString()
    );
    
    for (const participantId of otherParticipants) {
      io.to(`user_${participantId}`).emit('messages_read', {
        conversationId,
        userId: socket.user._id,
        readAt: new Date(),
      });
    }
  } catch (error) {
    console.error('Mark as read error:', error);
  }
};

// ==================== CONVERSATION ROOM HANDLERS ====================

const handleJoinConversation = (socket, data) => {
  const { conversationId } = data;
  
  if (!conversationId) return;
  
  socket.join(`conv_${conversationId}`);
  console.log(`User ${socket.user.name} joined conversation room: conv_${conversationId}`);
};

const handleLeaveConversation = (socket, data) => {
  const { conversationId } = data;
  
  if (!conversationId) return;
  
  socket.leave(`conv_${conversationId}`);
  console.log(`User ${socket.user.name} left conversation room: conv_${conversationId}`);
};

// ==================== HELPER FUNCTIONS FOR CONTROLLERS ====================

// Emit event to a specific user
const emitToUser = (io, userId, event, data) => {
  io.to(`user_${userId}`).emit(event, data);
};

// Emit event to all participants in a conversation
const emitToConversation = (io, conversationId, event, data) => {
  io.to(`conv_${conversationId}`).emit(event, data);
};

// Broadcast event to all connected users (admin only)
const broadcastToAll = (io, event, data) => {
  io.emit(event, data);
};

// Check if user is online
const isUserOnline = (userId) => {
  return onlineUsers.has(userId.toString());
};

// Get online users count
const getOnlineUsersCount = () => {
  return onlineUsers.size;
};

// Get all online user IDs
const getOnlineUserIds = () => {
  return Array.from(onlineUsers.keys());
};



module.exports = {
  initializeSocket,
  emitToUser,
  emitToConversation,
  broadcastToAll,
  isUserOnline,
  getOnlineUsersCount,
  getOnlineUserIds,
};