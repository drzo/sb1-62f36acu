/**
 * Network Error Handler and Retry Logic
 * Handles network failures, timeouts, and implements intelligent retry strategies
 */

import { NetworkError, TimeoutError, ExternalServiceError } from '../errors/error-types.js';
import { logger } from './logger.js';

export class NetworkHandler {
  constructor(options = {}) {
    this.defaultTimeout = options.timeout || 30000; // 30 seconds
    this.maxRetries = options.maxRetries || 3;
    this.retryDelay = options.retryDelay || 1000; // 1 second
    this.backoffMultiplier = options.backoffMultiplier || 2;
    this.circuitBreaker = new CircuitBreaker(options.circuitBreaker);
  }

  /**
   * Make HTTP request with retry logic and error handling
   */
  async makeRequest(url, options = {}) {
    const requestOptions = {
      timeout: options.timeout || this.defaultTimeout,
      retries: options.retries || this.maxRetries,
      ...options
    };

    // Check circuit breaker
    if (this.circuitBreaker.isOpen(url)) {
      throw new ExternalServiceError(
        url,
        'Service circuit breaker is open',
        503
      );
    }

    let lastError;
    let attempt = 0;

    while (attempt <= requestOptions.retries) {
      try {
        const result = await this.executeRequest(url, requestOptions, attempt);
        
        // Record success for circuit breaker
        this.circuitBreaker.recordSuccess(url);
        
        return result;
      } catch (error) {
        lastError = error;
        attempt++;

        // Record failure for circuit breaker
        this.circuitBreaker.recordFailure(url);

        // Don't retry on certain errors
        if (!this.shouldRetry(error, attempt, requestOptions.retries)) {
          break;
        }

        // Calculate delay for next retry
        const delay = this.calculateRetryDelay(attempt, requestOptions);
        
        logger.warn(`Request failed, retrying in ${delay}ms`, {
          url,
          attempt,
          error: error.message,
          maxRetries: requestOptions.retries
        });

        await this.sleep(delay);
      }
    }

    // All retries exhausted, throw the last error
    throw this.processNetworkError(lastError, url);
  }

  /**
   * Execute single HTTP request
   */
  async executeRequest(url, options, attempt) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'User-Agent': 'Stock2Shop-API/1.0',
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          ...options.headers
        }
      });

      clearTimeout(timeoutId);

      // Handle HTTP error status codes
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Parse response based on content type
      const contentType = response.headers.get('content-type');
      let data;

      if (contentType?.includes('application/json')) {
        data = await response.json();
      } else if (contentType?.includes('text/')) {
        data = await response.text();
      } else {
        data = await response.arrayBuffer();
      }

      return {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        data
      };

    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new TimeoutError('Request', options.timeout);
      }

      throw error;
    }
  }

  /**
   * Determine if request should be retried
   */
  shouldRetry(error, attempt, maxRetries) {
    if (attempt >= maxRetries) {
      return false;
    }

    // Don't retry client errors (4xx)
    if (error.message.includes('HTTP 4')) {
      return false;
    }

    // Don't retry authentication errors
    if (error.message.includes('401') || error.message.includes('403')) {
      return false;
    }

    // Retry on network errors, timeouts, and server errors
    return (
      error instanceof NetworkError ||
      error instanceof TimeoutError ||
      error.code === 'ECONNREFUSED' ||
      error.code === 'ENOTFOUND' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ECONNRESET' ||
      error.message.includes('HTTP 5') ||
      error.message.includes('timeout')
    );
  }

  /**
   * Calculate delay for next retry (exponential backoff with jitter)
   */
  calculateRetryDelay(attempt, options) {
    const baseDelay = options.retryDelay || this.retryDelay;
    const multiplier = options.backoffMultiplier || this.backoffMultiplier;
    
    // Exponential backoff
    let delay = baseDelay * Math.pow(multiplier, attempt - 1);
    
    // Add jitter to prevent thundering herd
    const jitter = delay * 0.1 * Math.random();
    delay += jitter;
    
    // Cap the maximum delay
    const maxDelay = options.maxRetryDelay || 30000; // 30 seconds
    return Math.min(delay, maxDelay);
  }

  /**
   * Process and categorize network errors
   */
  processNetworkError(error, url) {
    if (error instanceof NetworkError || 
        error instanceof TimeoutError || 
        error instanceof ExternalServiceError) {
      return error;
    }

    // Network connection errors
    if (error.code === 'ECONNREFUSED') {
      return new NetworkError(`Connection refused to ${url}`);
    }

    if (error.code === 'ENOTFOUND') {
      return new NetworkError(`Host not found: ${url}`);
    }

    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNRESET') {
      return new TimeoutError(`Network timeout for ${url}`);
    }

    // HTTP errors
    if (error.message.includes('HTTP')) {
      const statusMatch = error.message.match(/HTTP (\d+)/);
      const statusCode = statusMatch ? parseInt(statusMatch[1]) : 500;
      
      return new ExternalServiceError(
        url,
        error.message,
        statusCode
      );
    }

    // Generic network error
    return new NetworkError(`Network request failed: ${error.message}`);
  }

  /**
   * Sleep utility for delays
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Circuit Breaker Pattern Implementation
 */
class CircuitBreaker {
  constructor(options = {}) {
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 60000; // 1 minute
    this.monitoringPeriod = options.monitoringPeriod || 10000; // 10 seconds
    
    this.services = new Map();
  }

  /**
   * Check if circuit breaker is open for a service
   */
  isOpen(serviceUrl) {
    const service = this.getService(serviceUrl);
    
    if (service.state === 'open') {
      // Check if reset timeout has passed
      if (Date.now() - service.lastFailureTime > this.resetTimeout) {
        service.state = 'half-open';
        service.consecutiveFailures = 0;
        logger.info(`Circuit breaker half-open for ${serviceUrl}`);
      }
      return service.state === 'open';
    }
    
    return false;
  }

  /**
   * Record successful request
   */
  recordSuccess(serviceUrl) {
    const service = this.getService(serviceUrl);
    service.consecutiveFailures = 0;
    service.state = 'closed';
    service.lastSuccessTime = Date.now();
  }

  /**
   * Record failed request
   */
  recordFailure(serviceUrl) {
    const service = this.getService(serviceUrl);
    service.consecutiveFailures++;
    service.lastFailureTime = Date.now();
    
    if (service.consecutiveFailures >= this.failureThreshold) {
      service.state = 'open';
      logger.warn(`Circuit breaker opened for ${serviceUrl}`, {
        failures: service.consecutiveFailures,
        threshold: this.failureThreshold
      });
    }
  }

  /**
   * Get or create service record
   */
  getService(serviceUrl) {
    if (!this.services.has(serviceUrl)) {
      this.services.set(serviceUrl, {
        state: 'closed',
        consecutiveFailures: 0,
        lastFailureTime: null,
        lastSuccessTime: null
      });
    }
    
    return this.services.get(serviceUrl);
  }

  /**
   * Get circuit breaker status for all services
   */
  getStatus() {
    const status = {};
    
    for (const [url, service] of this.services) {
      status[url] = {
        state: service.state,
        consecutiveFailures: service.consecutiveFailures,
        lastFailureTime: service.lastFailureTime,
        lastSuccessTime: service.lastSuccessTime
      };
    }
    
    return status;
  }
}

// Create singleton instance
export const networkHandler = new NetworkHandler({
  timeout: 30000,
  maxRetries: 3,
  retryDelay: 1000,
  backoffMultiplier: 2,
  circuitBreaker: {
    failureThreshold: 5,
    resetTimeout: 60000,
    monitoringPeriod: 10000
  }
});

/**
 * Convenience wrapper for common HTTP methods
 */
export class HttpClient {
  static async get(url, options = {}) {
    return networkHandler.makeRequest(url, {
      method: 'GET',
      ...options
    });
  }

  static async post(url, data, options = {}) {
    return networkHandler.makeRequest(url, {
      method: 'POST',
      body: JSON.stringify(data),
      ...options
    });
  }

  static async put(url, data, options = {}) {
    return networkHandler.makeRequest(url, {
      method: 'PUT',
      body: JSON.stringify(data),
      ...options
    });
  }

  static async delete(url, options = {}) {
    return networkHandler.makeRequest(url, {
      method: 'DELETE',
      ...options
    });
  }
}