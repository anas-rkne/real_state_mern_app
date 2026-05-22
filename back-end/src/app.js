// src/app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

// Import routes
const authRoutes = require('./routes/authRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const searchRoutes = require('./routes/searchRoutes');
const contactRoutes = require('./routes/contactRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const cityRoutes = require('./routes/cityRoutes');
const interestRoutes = require('./routes/interestRoutes');
const conversationRoutes = require('./routes/conversationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes'); 


const { errorHandler, notFound, catchAsync, AppError } = require('./middleware/errorMiddleware');

// Create Express app
const app = express();


if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    if (req.path.includes('/properties')) {
      console.log('Request to:', req.method, req.path);
    }
    next();
  });
}


const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',')
  : [process.env.FRONTEND_URL || 'http://localhost:3000'];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};

// Global middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Static files

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/properties', propertyRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/favorites', favoriteRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/contact', contactRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/cities', cityRoutes);
app.use('/api/v1/interests', interestRoutes);
app.use('/api/v1/conversations', conversationRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Real Estate API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/v1/auth',
      properties: '/api/v1/properties',
      categories: '/api/v1/categories',
      favorites: '/api/v1/favorites',
      search: '/api/v1/search',
      contact: '/api/v1/contact',
      notifications: '/api/v1/notifications',
      admin: '/api/v1/admin',
      reviews: '/api/v1/reviews',
      cities: '/api/v1/cities',
      interests: '/api/v1/interests',
      conversations: '/api/v1/conversations',
      dashboard: '/api/v1/dashboard',
    },
  });
});

// 404 handler - use notFound middleware
app.use(notFound);

// Global error handling middleware - use errorHandler
app.use(errorHandler);

module.exports = app;