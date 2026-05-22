// server.js
require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const { connectDB, getConnectionStatus } = require('./src/config/database');
const { initializeSocket } = require('./src/socket/socketManager');

// Handle uncaught exceptions (synchronous errors)
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message, err.stack);
  process.exit(1);
});

// Create HTTP server
const httpServer = http.createServer(app);

// Initialize Socket.IO with the socketManager
const io = initializeSocket(httpServer);

// Make io accessible to our routes and controllers
app.set('io', io);
global.io = io; // Make io globally available

// Start server function
const startServer = async () => {
  try {
    // Connect to database
    await connectDB();
    
    // Log connection status
    console.log('📊 Connection status:', getConnectionStatus());
    
    // Get port from environment
    const PORT = process.env.PORT || 5000;
    
    // Start listening
    httpServer.listen(PORT, () => {
      console.log(`🚀 Server running on ${process.env.BASE_URL || `http://localhost:${PORT}`}`);
      console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔌 Socket.IO enabled and ready`);
      console.log(`✨ API Version: 1.0.0`);
    });
  } catch (error) {
    console.error(`❌ Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

// Handle unhandled promise rejections (asynchronous errors)
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message, err.stack);
  // Gracefully close server and exit
  httpServer.close(() => {
    process.exit(1);
  });
});

// Handle SIGTERM signal (from process managers like PM2, Heroku, etc.)
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM RECEIVED. Shutting down gracefully...');
  httpServer.close(() => {
    console.log('💥 Process terminated!');
    process.exit(0);
  });
});

// Start the application
startServer();

// Export for testing purposes
module.exports = { httpServer, io };