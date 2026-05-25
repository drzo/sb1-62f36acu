/**
 * Enhanced Error Handling Middleware
 * Provides comprehensive error processing with user-friendly responses
 */

import { logger } from '../utils/logger.js';
import { AppError } from '../errors/error-types.js';
import { ErrorNotificationService } from '../services/error-notification.service.js';

const errorNotificationService = new ErrorNotificationService();

export class ErrorHandler {
  constructor() {
    this.handleError = this.handleError.bind(this);
    this.handleNotFound = this.handleNotFound.bind(this);
    this.handleUncaughtException = this.handleUncaughtException.bind(this);
    this.handleUnhandledRejection = this.handleUnhandledRejection.bind(this);
  }

  /**
   * Main error handling middleware
   */
  handleError(error, req, res, next) {
    // Ensure error has required properties
    const processedError = this.processError(error);
    
    // Log the error
    this.logError(processedError, req);
    
    // Send notification for critical errors
    if (processedError.statusCode >= 500) {
      this.notifyError(processedError, req);
    }
    
    // Send response
    this.sendErrorResponse(processedError, req, res);
  }

  /**
   * Handle 404 Not Found errors
   */
  handleNotFound(req, res, next) {
    const error = new AppError(
      `Route ${req.method} ${req.originalUrl} not found`,
      404,
      'ROUTE_NOT_FOUND'
    );
    next(error);
  }

  /**
   * Process and normalize errors
   */
  processError(error) {
    // If it's already an AppError, return as-is
    if (error instanceof AppError) {
      return error;
    }

    // Handle specific error types
    if (error.code === 'ECONNREFUSED') {
      return new AppError('Service temporarily unavailable', 503, 'SERVICE_UNAVAILABLE');
    }

    if (error.code === 'ENOTFOUND') {
      return new AppError('External service not found', 502, 'SERVICE_NOT_FOUND');
    }

    if (error.code === 'ETIMEDOUT') {
      return new AppError('Request timeout', 408, 'REQUEST_TIMEOUT');
    }

    // Database errors
    if (error.code === '23505') { // PostgreSQL unique violation
      return new AppError('Resource already exists', 409, 'DUPLICATE_RESOURCE');
    }

    if (error.code === '23503') { // PostgreSQL foreign key violation
      return new AppError('Referenced resource not found', 400, 'INVALID_REFERENCE');
    }

    if (error.code === '23502') { // PostgreSQL not null violation
      return new AppError('Required field missing', 400, 'MISSING_REQUIRED_FIELD');
    }

    // JWT errors
    if (error.name === 'JsonWebTokenError') {
      return new AppError('Invalid authentication token', 401, 'INVALID_TOKEN');
    }

    if (error.name === 'TokenExpiredError') {
      return new AppError('Authentication token expired', 401, 'TOKEN_EXPIRED');
    }

    // Validation errors
    if (error.name === 'ValidationError') {
      return new AppError('Validation failed', 400, 'VALIDATION_ERROR');
    }

    // Default to internal server error
    return new AppError(
      process.env.NODE_ENV === 'production' ? 'Internal server error' : error.message,
      500,
      'INTERNAL_ERROR'
    );
  }

  /**
   * Log error with context
   */
  logError(error, req) {
    const errorInfo = {
      error: {
        name: error.name,
        message: error.message,
        statusCode: error.statusCode,
        errorCode: error.errorCode,
        stack: error.stack
      },
      request: {
        method: req.method,
        url: req.originalUrl,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        userId: req.user?.id,
        body: req.method !== 'GET' ? this.sanitizeBody(req.body) : undefined
      },
      timestamp: new Date().toISOString()
    };

    if (error.statusCode >= 500) {
      logger.error('Server Error', errorInfo);
    } else if (error.statusCode >= 400) {
      logger.warn('Client Error', errorInfo);
    } else {
      logger.info('Error Info', errorInfo);
    }
  }

  /**
   * Send error notification for critical errors
   */
  async notifyError(error, req) {
    try {
      await errorNotificationService.notifyError(error, req);
    } catch (notificationError) {
      logger.error('Failed to send error notification', { 
        originalError: error.message,
        notificationError: notificationError.message 
      });
    }
  }

  /**
   * Send error response to client
   */
  sendErrorResponse(error, req, res) {
    const errorResponse = {
      success: false,
      error: {
        message: error.message,
        code: error.errorCode,
        timestamp: error.timestamp
      }
    };

    // Add additional context for development
    if (process.env.NODE_ENV === 'development') {
      errorResponse.error.stack = error.stack;
      errorResponse.error.details = error;
    }

    // Add field-specific info for validation errors
    if (error.field) {
      errorResponse.error.field = error.field;
    }

    // Add retry information for temporary errors
    if (error.statusCode >= 500 && error.statusCode < 600) {
      errorResponse.error.retryable = true;
      errorResponse.error.retryAfter = this.calculateRetryAfter(error);
    }

    res.status(error.statusCode).json(errorResponse);
  }

  /**
   * Calculate retry delay for temporary errors
   */
  calculateRetryAfter(error) {
    const baseDelay = 1000; // 1 second
    const maxDelay = 60000; // 1 minute
    
    switch (error.errorCode) {
      case 'RATE_LIMIT_ERROR':
        return 60; // 1 minute for rate limits
      case 'SERVICE_UNAVAILABLE':
        return 30; // 30 seconds for service issues
      case 'DATABASE_ERROR':
        return 5; // 5 seconds for database issues
      default:
        return Math.min(baseDelay * Math.random() * 2, maxDelay) / 1000;
    }
  }

  /**
   * Sanitize request body for logging (remove sensitive data)
   */
  sanitizeBody(body) {
    if (!body) return body;

    const sanitized = { ...body };
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'authorization'];
    
    sensitiveFields.forEach(field => {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    });

    return sanitized;
  }

  /**
   * Handle uncaught exceptions
   */
  handleUncaughtException(error) {
    logger.error('Uncaught Exception', {
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      timestamp: new Date().toISOString()
    });

    // Graceful shutdown
    process.exit(1);
  }

  /**
   * Handle unhandled promise rejections
   */
  handleUnhandledRejection(reason, promise) {
    logger.error('Unhandled Promise Rejection', {
      reason: reason.toString(),
      promise: promise.toString(),
      timestamp: new Date().toISOString()
    });

    // Graceful shutdown
    process.exit(1);
  }
}

// Create singleton instance
export const errorHandler = new ErrorHandler();

// Export middleware function
export const handleError = errorHandler.handleError;
export const handleNotFound = errorHandler.handleNotFound;