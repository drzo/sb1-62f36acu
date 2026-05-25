/**
 * Error Notification Service
 * Handles sending notifications for critical errors via various channels
 */

import { logger } from '../utils/logger.js';

export class ErrorNotificationService {
  constructor() {
    this.notificationChannels = [];
    this.rateLimiter = new Map(); // Simple rate limiting
    this.initializeChannels();
  }

  /**
   * Initialize notification channels
   */
  initializeChannels() {
    // Email notifications
    if (process.env.ERROR_EMAIL_ENABLED === 'true') {
      this.notificationChannels.push(new EmailNotificationChannel());
    }

    // Slack notifications
    if (process.env.ERROR_SLACK_WEBHOOK) {
      this.notificationChannels.push(new SlackNotificationChannel());
    }

    // SMS notifications for critical errors
    if (process.env.ERROR_SMS_ENABLED === 'true') {
      this.notificationChannels.push(new SMSNotificationChannel());
    }

    // Custom webhook notifications
    if (process.env.ERROR_WEBHOOK_URL) {
      this.notificationChannels.push(new WebhookNotificationChannel());
    }
  }

  /**
   * Send error notification through all configured channels
   */
  async notifyError(error, req) {
    // Check rate limiting
    if (this.isRateLimited(error)) {
      return;
    }

    // Determine severity
    const severity = this.determineSeverity(error);
    
    // Only notify for medium and high severity errors
    if (severity === 'low') {
      return;
    }

    const notification = this.buildNotification(error, req, severity);

    // Send notifications
    const promises = this.notificationChannels.map(async (channel) => {
      try {
        if (channel.shouldNotify(severity)) {
          await channel.send(notification);
        }
      } catch (channelError) {
        logger.error(`Failed to send notification via ${channel.name}`, {
          error: channelError.message,
          originalError: error.message
        });
      }
    });

    await Promise.allSettled(promises);
    
    // Update rate limiter
    this.updateRateLimit(error);
  }

  /**
   * Determine error severity
   */
  determineSeverity(error) {
    if (error.statusCode >= 500) {
      // Check for critical patterns
      if (error.errorCode === 'DATABASE_ERROR' || 
          error.errorCode === 'EXTERNAL_SERVICE_ERROR' ||
          error.message.includes('ECONNREFUSED')) {
        return 'high';
      }
      return 'medium';
    }

    if (error.statusCode === 429) { // Rate limiting
      return 'medium';
    }

    if (error.statusCode >= 400) {
      return 'low';
    }

    return 'low';
  }

  /**
   * Build notification payload
   */
  buildNotification(error, req, severity) {
    return {
      severity,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'unknown',
      service: 'Stock2Shop API',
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
        userId: req.user?.id
      },
      context: {
        nodeVersion: process.version,
        memory: process.memoryUsage(),
        uptime: process.uptime()
      }
    };
  }

  /**
   * Check if error notification is rate limited
   */
  isRateLimited(error) {
    const key = `${error.name}:${error.errorCode}`;
    const now = Date.now();
    const limit = this.rateLimiter.get(key);

    if (limit && (now - limit.lastSent) < limit.interval) {
      return true;
    }

    return false;
  }

  /**
   * Update rate limit tracking
   */
  updateRateLimit(error) {
    const key = `${error.name}:${error.errorCode}`;
    const interval = this.getRateLimitInterval(error);

    this.rateLimiter.set(key, {
      lastSent: Date.now(),
      interval
    });
  }

  /**
   * Get rate limit interval based on error type
   */
  getRateLimitInterval(error) {
    switch (error.errorCode) {
      case 'DATABASE_ERROR':
        return 5 * 60 * 1000; // 5 minutes
      case 'EXTERNAL_SERVICE_ERROR':
        return 10 * 60 * 1000; // 10 minutes
      case 'RATE_LIMIT_ERROR':
        return 30 * 60 * 1000; // 30 minutes
      default:
        return 15 * 60 * 1000; // 15 minutes
    }
  }
}

/**
 * Base notification channel
 */
class NotificationChannel {
  constructor(name) {
    this.name = name;
  }

  shouldNotify(severity) {
    return true; // Override in subclasses
  }

  async send(notification) {
    throw new Error('send() method must be implemented');
  }
}

/**
 * Email notification channel
 */
class EmailNotificationChannel extends NotificationChannel {
  constructor() {
    super('email');
  }

  shouldNotify(severity) {
    return severity === 'high' || severity === 'medium';
  }

  async send(notification) {
    // This would integrate with your email service (SendGrid, AWS SES, etc.)
    logger.info('Email notification sent', {
      to: process.env.ERROR_EMAIL_RECIPIENTS,
      subject: `[${notification.severity.toUpperCase()}] ${notification.service} Error`,
      error: notification.error.message
    });
  }
}

/**
 * Slack notification channel
 */
class SlackNotificationChannel extends NotificationChannel {
  constructor() {
    super('slack');
  }

  shouldNotify(severity) {
    return severity === 'high';
  }

  async send(notification) {
    const webhook = process.env.ERROR_SLACK_WEBHOOK;
    
    const payload = {
      text: `🚨 ${notification.service} Error`,
      attachments: [{
        color: this.getSeverityColor(notification.severity),
        fields: [
          {
            title: 'Error',
            value: notification.error.message,
            short: false
          },
          {
            title: 'Endpoint',
            value: `${notification.request.method} ${notification.request.url}`,
            short: true
          },
          {
            title: 'Environment',
            value: notification.environment,
            short: true
          }
        ],
        ts: Math.floor(Date.now() / 1000)
      }]
    };

    // This would make an HTTP request to Slack webhook
    logger.info('Slack notification sent', { webhook, severity: notification.severity });
  }

  getSeverityColor(severity) {
    switch (severity) {
      case 'high': return 'danger';
      case 'medium': return 'warning';
      default: return 'good';
    }
  }
}

/**
 * SMS notification channel for critical errors
 */
class SMSNotificationChannel extends NotificationChannel {
  constructor() {
    super('sms');
  }

  shouldNotify(severity) {
    return severity === 'high';
  }

  async send(notification) {
    // This would integrate with SMS service (Twilio, AWS SNS, etc.)
    logger.info('SMS notification sent', {
      message: `CRITICAL: ${notification.service} - ${notification.error.message}`,
      severity: notification.severity
    });
  }
}

/**
 * Custom webhook notification channel
 */
class WebhookNotificationChannel extends NotificationChannel {
  constructor() {
    super('webhook');
  }

  shouldNotify(severity) {
    return severity === 'high' || severity === 'medium';
  }

  async send(notification) {
    // This would make an HTTP POST to your custom webhook
    logger.info('Webhook notification sent', {
      url: process.env.ERROR_WEBHOOK_URL,
      severity: notification.severity
    });
  }
}