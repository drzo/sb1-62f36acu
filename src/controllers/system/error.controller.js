/**
 * Error Management Controller
 * Handles error reporting, monitoring, and management endpoints
 */

import { logger } from '../../utils/logger.js';
import { ErrorService } from '../../services/error.service.js';

export class ErrorController {
  constructor() {
    this.errorService = new ErrorService();
  }

  /**
   * Report client-side error
   */
  async reportClientError(req, res, next) {
    try {
      const errorData = {
        ...req.body,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        url: req.get('Referer') || req.body.url,
        timestamp: new Date().toISOString()
      };

      // Log the client error
      logger.warn('Client Error Reported', errorData);

      // Store error for analysis
      await this.errorService.storeClientError(errorData);

      res.status(200).json({ 
        success: true, 
        message: 'Error reported successfully' 
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get error list with filtering
   */
  async getErrors(req, res, next) {
    try {
      const {
        type,
        severity,
        resolved,
        from,
        to,
        page = 1,
        limit = 50
      } = req.query;

      const filters = {
        type,
        severity,
        resolved: resolved === 'true',
        from: from ? new Date(from) : undefined,
        to: to ? new Date(to) : undefined,
        page: parseInt(page),
        limit: parseInt(limit)
      };

      const errors = await this.errorService.getErrors(filters);
      res.json(errors);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get error statistics
   */
  async getErrorStats(req, res, next) {
    try {
      const { period = '24h' } = req.query;
      const stats = await this.errorService.getErrorStats(period);
      res.json(stats);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get specific error details
   */
  async getError(req, res, next) {
    try {
      const { id } = req.params;
      const error = await this.errorService.getErrorById(id);
      
      if (!error) {
        return res.status(404).json({ error: 'Error not found' });
      }
      
      res.json(error);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Mark error as resolved
   */
  async resolveError(req, res, next) {
    try {
      const { id } = req.params;
      const { resolution_notes } = req.body;
      
      const updated = await this.errorService.resolveError(id, {
        resolved_by: req.user.id,
        resolution_notes,
        resolved_at: new Date()
      });
      
      if (!updated) {
        return res.status(404).json({ error: 'Error not found' });
      }
      
      res.json({ success: true, message: 'Error marked as resolved' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get system health status
   */
  async getSystemHealth(req, res, next) {
    try {
      const health = await this.errorService.getSystemHealth();
      res.json(health);
    } catch (error) {
      next(error);
    }
  }
}