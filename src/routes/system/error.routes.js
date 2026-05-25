/**
 * Error Management Routes
 * Provides endpoints for error reporting and monitoring
 */

import { Router } from 'express';
import { ErrorController } from '../../controllers/system/error.controller.js';
import { authenticate } from '../../middleware/auth.middleware.js';

const router = Router();
const controller = new ErrorController();

// Client error reporting (no auth required)
router.post('/client-errors', controller.reportClientError.bind(controller));

// Error monitoring (requires authentication)
router.get('/errors', authenticate, controller.getErrors.bind(controller));
router.get('/errors/stats', authenticate, controller.getErrorStats.bind(controller));
router.get('/errors/:id', authenticate, controller.getError.bind(controller));
router.put('/errors/:id/resolve', authenticate, controller.resolveError.bind(controller));

// Health check for error handling system
router.get('/health', controller.getSystemHealth.bind(controller));

export { router };