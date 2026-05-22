// src/config/database.js
const mongoose = require('mongoose');

// Connection options - تحسين حسب البيئة
const getConnectionOptions = () => {
  const baseOptions = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    family: 4,
  };

  // إزالة الخيارات القديمة غير الضرورية في mongoose 6+، مع التوافق مع الإصدارات الأقدم
  if (mongoose.version.startsWith('5.')) {
    baseOptions.useNewUrlParser = true;
    baseOptions.useUnifiedTopology = true;
  }

  // autoIndex يُفعَّل فقط في بيئة التطوير
  baseOptions.autoIndex = process.env.NODE_ENV !== 'production';

  return baseOptions;
};

// رفع المستمعات لمرة واحدة فقط عند تحميل الملف (وليس داخل connectDB)
let eventHandlersAttached = false;
const attachConnectionEventHandlers = () => {
  if (eventHandlersAttached) return;
  eventHandlersAttached = true;

  // When successfully connected
  mongoose.connection.on('connected', () => {
    console.log(`✅ MongoDB connected successfully to database: ${mongoose.connection.name}`);
    console.log(`📊 Connection host: ${mongoose.connection.host}`);
    console.log(`🔢 Connection port: ${mongoose.connection.port}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`❌ MongoDB connection error: ${err.message}`);
    console.error('Please check your MongoDB connection string and ensure MongoDB is running');
    
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️ MongoDB disconnected! Attempting to reconnect...');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('🔄 MongoDB reconnected successfully');
  });

  mongoose.connection.on('open', () => {
    console.log('🔓 MongoDB connection is open and ready');
  });

  mongoose.connection.on('disconnecting', () => {
    console.log('🔌 MongoDB is disconnecting...');
  });
};

// معالجات إنهاء التطبيق - تضاف مرة واحدة فقط
let terminationHandlersAttached = false;
const attachTerminationHandlers = (gracefulShutdown) => {
  if (terminationHandlersAttached) return;
  terminationHandlersAttached = true;

  process.once('SIGUSR2', async () => {
    await gracefulShutdown('Nodemon restart', () => {
      process.kill(process.pid, 'SIGUSR2');
    });
  });

  process.on('SIGINT', async () => {
    await gracefulShutdown('App termination (SIGINT)', () => {
      process.exit(0);
    });
  });

  process.on('SIGTERM', async () => {
    await gracefulShutdown('App termination (SIGTERM)', () => {
      process.exit(0);
    });
  });
};

// Graceful shutdown handler
const gracefulShutdown = async (msg, callback) => {
  console.log(`⚠️ ${msg}. Closing MongoDB connection...`);
  try {
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed through app termination');
    callback();
  } catch (err) {
    console.error(`❌ Error closing MongoDB connection: ${err.message}`);
    callback();
  }
};

// Main connect function
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI;
    if (!mongoURI) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    // إضافة مستمعي الأحداث لمرة واحدة
    attachConnectionEventHandlers();

    // إضافة معالجات إنهاء التطبيق مع تمرير gracefulShutdown
    attachTerminationHandlers(gracefulShutdown);

    console.log('🔄 Connecting to MongoDB...');
    const connection = await mongoose.connect(mongoURI, getConnectionOptions());
    
    const dbInfo = {
      host: connection.connection.host,
      port: connection.connection.port,
      name: connection.connection.name,
      models: Object.keys(connection.models),
    };
    
    console.log(`📦 MongoDB connected to: ${dbInfo.name} on ${dbInfo.host}:${dbInfo.port}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    
    return connection;
  } catch (error) {
    console.error(`❌ Failed to connect to MongoDB: ${error.message}`);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.error('💡 MongoDB connection refused. Please check:');
      console.error('   1. Is MongoDB installed and running?');
      console.error('   2. Is the connection string correct?');
      console.error('   3. Is MongoDB listening on the correct port?');
      console.error('   To start MongoDB:');
      console.error('   - Linux: sudo systemctl start mongod');
      console.error('   - Mac: brew services start mongodb-community');
      console.error('   - Windows: net start MongoDB');
    } else if (error.message.includes('Authentication failed')) {
      console.error('💡 MongoDB authentication failed. Please check:');
      console.error('   1. Username and password in connection string');
      console.error('   2. User exists in the database');
      console.error('   3. Database name is correct');
    } else if (error.message.includes('ENOTFOUND')) {
      console.error('💡 MongoDB host not found. Please check:');
      console.error('   1. Connection string hostname is correct');
      console.error('   2. DNS resolution is working');
    }
    
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
    
    throw error;
  }
};

// Check connection status - معالجة الحالة المنفصلة بشكل صحيح
const getConnectionStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
    99: 'uninitialized',
  };
  
  const state = mongoose.connection.readyState;
  const isConnected = state === 1;
  
  return {
    state: states[state] || 'unknown',
    readyState: state,
    host: isConnected ? mongoose.connection.host : null,
    name: isConnected ? mongoose.connection.name : null,
    models: isConnected ? Object.keys(mongoose.models) : [],
  };
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    console.log('✅ MongoDB disconnected successfully');
  } catch (error) {
    console.error(`❌ Error disconnecting from MongoDB: ${error.message}`);
    throw error;
  }
};

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionStatus,
};