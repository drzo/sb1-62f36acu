/**
 * Error Service
 * Manages error storage, retrieval, and analysis
 */

import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger.js';

export class ErrorService {
  constructor() {
    this.errors = new Map(); // In-memory storage for demo
    this.errorStats = new Map();
  }

  /**
   * Store client-side error
   */
  async storeClientError(errorData) {
    const error = {
      id: uuidv4(),
      type: 'client_error',
      severity: this.determineSeverity(errorData),
      message: errorData.message,
      stack: errorData.stack,
      url: errorData.url,
      userAgent: errorData.userAgent,
      ip: errorData.ip,
      timestamp: errorData.timestamp,
      resolved: false,
      metadata: {
        filename: errorData.filename,
        lineno: errorData.lineno,
        colno: errorData.colno,
        type: errorData.type
      }
    };

    this.errors.set(error.id, error);
    this.updateStats(error);
    
    return error;
  }

  /**
   * Store server-side error
   */
  async storeServerError(errorData, req = null) {
    const error = {
      id: uuidv4(),
      type: 'server_error',
      severity: this.determineSeverity(errorData),
      message: errorData.message,
      stack: errorData.stack,
      statusCode: errorData.statusCode,
      errorCode: errorData.errorCode,
      url: req?.originalUrl,
      method: req?.method,
      userAgent: req?.get('User-Agent'),
      ip: req?.ip,
      userId: req?.user?.id,
      timestamp: new Date().toISOString(),
      resolved: false,
      metadata: errorData
    };

    this.errors.set(error.id, error);
    this.updateStats(error);
    
    return error;
  }

  /**
   * Get errors with filtering
   */
  async getErrors(filters = {}) {
    let filteredErrors = Array.from(this.errors.values());

    // Apply filters
    if (filters.type) {
      filteredErrors = filteredErrors.filter(e => e.type === filters.type);
    }

    if (filters.severity) {
      filteredErrors = filteredErrors.filter(e => e.severity === filters.severity);
    }

    if (filters.resolved !== undefined) {
      filteredErrors = filteredErrors.filter(e => e.resolved === filters.resolved);
    }

    if (filters.from) {
      filteredErrors = filteredErrors.filter(e => 
        new Date(e.timestamp) >= filters.from
      );
    }

    if (filters.to) {
      filteredErrors = filteredErrors.filter(e => 
        new Date(e.timestamp) <= filters.to
      );
    }

    // Sort by timestamp (newest first)
    filteredErrors.sort((a, b) => 
      new Date(b.timestamp) - new Date(a.timestamp)
    );

    // Pagination
    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    return {
      errors: filteredErrors.slice(startIndex, endIndex),
      pagination: {
        page,
        limit,
        total: filteredErrors.length,
        pages: Math.ceil(filteredErrors.length / limit)
      }
    };
  }

  /**
   * Get error by ID
   */
  async getErrorById(id) {
    return this.errors.get(id);
  }

  /**
   * Resolve error
   */
  async resolveError(id, resolutionData) {
    const error = this.errors.get(id);
    if (!error) {
      return null;
    }

    error.resolved = true;
    error.resolved_by = resolutionData.resolved_by;
    error.resolution_notes = resolutionData.resolution_notes;
    error.resolved_at = resolutionData.resolved_at;

    this.errors.set(id, error);
    return error;
  }

  /**
   * Get error statistics
   */
  async getErrorStats(period = '24h') {
    const now = new Date();
    const periodMs = this.parsePeriod(period);
    const fromDate = new Date(now.getTime() - periodMs);

    const errors = Array.from(this.errors.values()).filter(e =>
      new Date(e.timestamp) >= fromDate
    );

    const stats = {
      total: errors.length,
      byType: {},
      bySeverity: {},
      byHour: {},
      resolved: errors.filter(e => e.resolved).length,
      unresolved: errors.filter(e => !e.resolved).length,
      topErrors: this.getTopErrors(errors),
      trends: this.calculateTrends(errors, period)
    };

    // Group by type
    errors.forEach(error => {
      stats.byType[error.type] = (stats.byType[error.type] || 0) + 1;
      stats.bySeverity[error.severity] = (stats.bySeverity[error.severity] || 0) + 1;
      
      const hour = new Date(error.timestamp).getHours();
      stats.byHour[hour] = (stats.byHour[hour] || 0) + 1;
    });

    return stats;
  }

  /**
   * Get system health status
   */
  async getSystemHealth() {
    const now = new Date();
    const lastHour = new Date(now.getTime() - 60 * 60 * 1000);
    
    const recentErrors = Array.from(this.errors.values()).filter(e =>
      new Date(e.timestamp) >= lastHour
    );

    const criticalErrors = recentErrors.filter(e => e.severity === 'critical');
    const highErrors = recentErrors.filter(e => e.severity === 'high');

    let status = 'healthy';
    let message = 'All systems operational';

    if (criticalErrors.length > 0) {
      status = 'critical';
      message = `${criticalErrors.length} critical errors in the last hour`;
    } else if (highErrors.length > 5) {
      status = 'degraded';
      message = `${highErrors.length} high-severity errors in the last hour`;
    } else if (recentErrors.length > 20) {
      status = 'warning';
      message = `High error rate: ${recentErrors.length} errors in the last hour`;
    }

    return {
      status,
      message,
      timestamp: now.toISOString(),
      metrics: {
        errorsLastHour: recentErrors.length,
        criticalErrors: criticalErrors.length,
        highErrors: highErrors.length,
        errorRate: recentErrors.length / 60 // per minute
      }
    };
  }

  /**
   * Determine error severity
   */
  determineSeverity(errorData) {
    // Critical errors
    if (errorData.message?.includes('database') ||
        errorData.message?.includes('payment') ||
        errorData.statusCode >= 500) {
      return 'critical';
    }

    // High severity
    if (errorData.statusCode >= 400 ||
        errorData.type === 'network_error' ||
        errorData.message?.includes('auth')) {
      return 'high';
    }

    // Medium severity
    if (errorData.type === 'validation_error' ||
        errorData.statusCode >= 300) {
      return 'medium';
    }

    // Low severity
    return 'low';
  }

  /**
   * Update error statistics
   */
  updateStats(error) {
    const date = new Date(error.timestamp).toDateString();
    
    if (!this.errorStats.has(date)) {
      this.errorStats.set(date, {
        total: 0,
        byType: {},
        bySeverity: {}
      });
    }

    const stats = this.errorStats.get(date);
    stats.total++;
    stats.byType[error.type] = (stats.byType[error.type] || 0) + 1;
    stats.bySeverity[error.severity] = (stats.bySeverity[error.severity] || 0) + 1;
  }

  /**
   * Get top error messages
   */
  getTopErrors(errors, limit = 5) {
    const errorCounts = {};
    
    errors.forEach(error => {
      const key = error.message;
      errorCounts[key] = (errorCounts[key] || 0) + 1;
    });

    return Object.entries(errorCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, limit)
      .map(([message, count]) => ({ message, count }));
  }

  /**
   * Calculate error trends
   */
  calculateTrends(errors, period) {
    const intervals = this.getTimeIntervals(period);
    const trends = {};

    intervals.forEach(interval => {
      const intervalErrors = errors.filter(error => {
        const errorTime = new Date(error.timestamp);
        return errorTime >= interval.start && errorTime < interval.end;
      });

      trends[interval.label] = intervalErrors.length;
    });

    return trends;
  }

  /**
   * Parse time period string
   */
  parsePeriod(period) {
    const match = period.match(/^(\d+)([hdwm])$/);
    if (!match) return 24 * 60 * 60 * 1000; // Default 24 hours

    const value = parseInt(match[1]);
    const unit = match[2];

    switch (unit) {
      case 'h': return value * 60 * 60 * 1000;
      case 'd': return value * 24 * 60 * 60 * 1000;
      case 'w': return value * 7 * 24 * 60 * 60 * 1000;
      case 'm': return value * 30 * 24 * 60 * 60 * 1000;
      default: return 24 * 60 * 60 * 1000;
    }
  }

  /**
   * Get time intervals for trend calculation
   */
  getTimeIntervals(period) {
    const now = new Date();
    const intervals = [];
    
    if (period.endsWith('h')) {
      // Hourly intervals
      const hours = parseInt(period);
      for (let i = hours - 1; i >= 0; i--) {
        const start = new Date(now.getTime() - (i + 1) * 60 * 60 * 1000);
        const end = new Date(now.getTime() - i * 60 * 60 * 1000);
        intervals.push({
          start,
          end,
          label: start.getHours() + ':00'
        });
      }
    } else if (period.endsWith('d')) {
      // Daily intervals
      const days = parseInt(period);
      for (let i = days - 1; i >= 0; i--) {
        const start = new Date(now.getTime() - (i + 1) * 24 * 60 * 60 * 1000);
        const end = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        intervals.push({
          start,
          end,
          label: start.toLocaleDateString()
        });
      }
    }

    return intervals;
  }
}