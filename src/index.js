import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from 'dotenv';
import hpp from 'hpp';
import { router as mainRoutes } from './routes/index.js';
import { logger } from './utils/logger.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { setupSwagger } from './config/swagger.js';
import { generalLimiter } from './middleware/rate-limit.middleware.js';
import { routeLogger } from './middleware/route-logger.middleware.js';
import { errorHandler, handleNotFound } from './middleware/enhanced-error.middleware.js';
import { router as errorRoutes } from './routes/system/error.routes.js';

// Load environment variables
config();

// Ensure logs directory exists
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logsDir = path.join(__dirname, '..', 'logs');

if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const app = express();
const port = process.env.PORT || 3000;

// Security middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://app.stock2shop.com'] 
    : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Security headers
app.use(helmet({
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false
}));

// Prevent parameter pollution
app.use(hpp());

// Logging
app.use(morgan('dev'));

// Request parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Apply rate limiting
app.use(generalLimiter);

// Route logging middleware
app.use(routeLogger);

// Set up Swagger UI
setupSwagger(app);

// API Routes
app.use('/api/v1', mainRoutes);
app.use('/api/v1/system', errorRoutes);

// Legacy route support (redirect to v1)
app.use('/api', (req, res, next) => {
  if (req.path.startsWith('/v1')) {
    next();
  } else {
    res.redirect(301, `/api/v1${req.path}`);
  }
});

// Basic health check route
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// API documentation redirect
app.get('/', (req, res) => {
  res.redirect('/api-docs');
});

// API root endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'Stock2Shop API',
    version: '1.0.0',
    documentation: '/api-docs',
    endpoints: {
      auth: '/api/v1/auth',
      products: '/api/v1/products',
      orders: '/api/v1/orders',
      customers: '/api/v1/customers',
      cart: '/api/v1/cart',
      channels: '/api/v1/channels',
      sources: '/api/v1/sources',
      webhooks: '/api/v1/webhooks',
      integrations: '/api/v1/integrations'
    }
  });
});

app.get('/api/v1', (req, res) => {
  res.json({
    message: 'Stock2Shop API v1',
    version: '1.0.0',
    documentation: '/api-docs',
    available_endpoints: [
      'GET /api/v1/auth/make_oauth2_authorization_link',
      'POST /api/v1/auth/token',
      'GET /api/v1/products',
      'POST /api/v1/products',
      'GET /api/v1/products/{id}',
      'PUT /api/v1/products/{id}',
      'DELETE /api/v1/products/{id}',
      'GET /api/v1/orders',
      'POST /api/v1/orders',
      'GET /api/v1/customers',
      'POST /api/v1/customers',
      'GET /api/v1/cart',
      'POST /api/v1/cart',
      'POST /api/v1/cart/items'
    ]
  });
});

// 404 handler
app.use('*', handleNotFound);

// Error handling
app.use(errorHandler.handleError);

// Start server
app.listen(port, () => {
  logger.info(`Server running on port ${port}`);
  console.log(`Server running on port ${port}`);
  console.log(`API documentation available at http://localhost:${port}/api-docs`);
});

// Handle uncaught exceptions
process.on('uncaughtException', errorHandler.handleUncaughtException);

// Handle unhandled promise rejections
process.on('unhandledRejection', errorHandler.handleUnhandledRejection);