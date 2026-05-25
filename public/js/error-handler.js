/**
 * Client-Side Error Handler
 * Provides comprehensive error handling for the frontend application
 */

class ClientErrorHandler {
  constructor() {
    this.isOnline = navigator.onLine;
    this.retryQueue = [];
    this.errorLog = [];
    this.maxRetryAttempts = 3;
    this.offlineData = new OfflineDataManager();
    
    this.init();
  }

  /**
   * Initialize error handler
   */
  init() {
    // Handle global JavaScript errors
    window.addEventListener('error', (event) => {
      this.handleJavaScriptError(event.error, event.filename, event.lineno, event.colno);
    });

    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.handlePromiseRejection(event.reason);
      event.preventDefault();
    });

    // Handle network status changes
    window.addEventListener('online', () => {
      this.handleOnlineStatusChange(true);
    });

    window.addEventListener('offline', () => {
      this.handleOnlineStatusChange(false);
    });

    // Handle fetch errors globally
    this.interceptFetch();
  }

  /**
   * Handle JavaScript runtime errors
   */
  handleJavaScriptError(error, filename, lineno, colno) {
    const errorInfo = {
      type: 'javascript_error',
      message: error.message,
      filename,
      lineno,
      colno,
      stack: error.stack,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent
    };

    this.logError(errorInfo);
    this.showUserFriendlyError('An unexpected error occurred. Please refresh the page.');
    
    // Send to server if online
    if (this.isOnline) {
      this.sendErrorToServer(errorInfo);
    }
  }

  /**
   * Handle unhandled promise rejections
   */
  handlePromiseRejection(reason) {
    const errorInfo = {
      type: 'promise_rejection',
      message: reason.message || reason.toString(),
      stack: reason.stack,
      timestamp: new Date().toISOString(),
      url: window.location.href
    };

    this.logError(errorInfo);
    this.showUserFriendlyError('A background operation failed. Some features may not work properly.');
    
    if (this.isOnline) {
      this.sendErrorToServer(errorInfo);
    }
  }

  /**
   * Handle network status changes
   */
  handleOnlineStatusChange(isOnline) {
    this.isOnline = isOnline;
    
    if (isOnline) {
      this.showSuccessMessage('Connection restored');
      this.processRetryQueue();
      this.syncOfflineData();
    } else {
      this.showWarningMessage('You are offline. Some features may not be available.');
    }
  }

  /**
   * Intercept fetch requests for global error handling
   */
  interceptFetch() {
    const originalFetch = window.fetch;
    
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args);
        
        if (!response.ok) {
          await this.handleHttpError(response, args[0]);
        }
        
        return response;
      } catch (error) {
        await this.handleNetworkError(error, args[0]);
        throw error;
      }
    };
  }

  /**
   * Handle HTTP errors (4xx, 5xx)
   */
  async handleHttpError(response, url) {
    let errorData;
    
    try {
      errorData = await response.json();
    } catch {
      errorData = { message: response.statusText };
    }

    const errorInfo = {
      type: 'http_error',
      status: response.status,
      statusText: response.statusText,
      url: url,
      message: errorData.message || 'Request failed',
      errorCode: errorData.error?.code,
      timestamp: new Date().toISOString()
    };

    this.logError(errorInfo);

    // Handle specific error types
    switch (response.status) {
      case 400:
        this.handleValidationError(errorData);
        break;
      case 401:
        this.handleAuthenticationError();
        break;
      case 403:
        this.handleAuthorizationError();
        break;
      case 404:
        this.handleNotFoundError(url);
        break;
      case 429:
        this.handleRateLimitError(errorData);
        break;
      case 500:
      case 502:
      case 503:
      case 504:
        this.handleServerError(errorData, url);
        break;
      default:
        this.showUserFriendlyError('An error occurred while processing your request.');
    }
  }

  /**
   * Handle network errors (no response)
   */
  async handleNetworkError(error, url) {
    const errorInfo = {
      type: 'network_error',
      message: error.message,
      url: url,
      timestamp: new Date().toISOString()
    };

    this.logError(errorInfo);

    if (!this.isOnline) {
      this.handleOfflineRequest(url, error);
    } else {
      this.showUserFriendlyError('Network connection failed. Please check your internet connection.');
    }
  }

  /**
   * Handle validation errors
   */
  handleValidationError(errorData) {
    if (errorData.error?.details) {
      // Show field-specific validation errors
      this.showValidationErrors(errorData.error.details);
    } else {
      this.showUserFriendlyError(errorData.error?.message || 'Please check your input and try again.');
    }
  }

  /**
   * Handle authentication errors
   */
  handleAuthenticationError() {
    this.showErrorMessage('Your session has expired. Please log in again.');
    
    // Redirect to login after a delay
    setTimeout(() => {
      window.location.href = '/login';
    }, 2000);
  }

  /**
   * Handle authorization errors
   */
  handleAuthorizationError() {
    this.showErrorMessage('You do not have permission to perform this action.');
  }

  /**
   * Handle not found errors
   */
  handleNotFoundError(url) {
    this.showErrorMessage('The requested resource was not found.');
  }

  /**
   * Handle rate limit errors
   */
  handleRateLimitError(errorData) {
    const retryAfter = errorData.error?.retryAfter || 60;
    this.showWarningMessage(`Too many requests. Please wait ${retryAfter} seconds before trying again.`);
  }

  /**
   * Handle server errors
   */
  handleServerError(errorData, url) {
    const isRetryable = errorData.error?.retryable;
    
    if (isRetryable) {
      this.addToRetryQueue(url);
      this.showWarningMessage('Server error occurred. Retrying automatically...');
    } else {
      this.showErrorMessage('Server error occurred. Please try again later.');
    }
  }

  /**
   * Handle offline requests
   */
  handleOfflineRequest(url, error) {
    // Store for later retry
    this.addToRetryQueue(url);
    
    // Try to serve from cache
    this.offlineData.getCachedResponse(url)
      .then(cachedResponse => {
        if (cachedResponse) {
          this.showInfoMessage('Showing cached data. Some information may be outdated.');
        } else {
          this.showWarningMessage('This feature is not available offline.');
        }
      });
  }

  /**
   * Add request to retry queue
   */
  addToRetryQueue(url) {
    const existingItem = this.retryQueue.find(item => item.url === url);
    
    if (existingItem) {
      existingItem.attempts++;
    } else {
      this.retryQueue.push({
        url,
        attempts: 1,
        timestamp: Date.now()
      });
    }
  }

  /**
   * Process retry queue when connection is restored
   */
  async processRetryQueue() {
    const itemsToRetry = [...this.retryQueue];
    this.retryQueue = [];

    for (const item of itemsToRetry) {
      if (item.attempts <= this.maxRetryAttempts) {
        try {
          await fetch(item.url);
          // Success - remove from queue
        } catch (error) {
          // Still failing - add back to queue
          this.addToRetryQueue(item.url);
        }
      }
    }
  }

  /**
   * Sync offline data when connection is restored
   */
  async syncOfflineData() {
    try {
      await this.offlineData.syncPendingData();
      this.showSuccessMessage('Offline data synchronized successfully.');
    } catch (error) {
      this.showWarningMessage('Failed to synchronize some offline data.');
    }
  }

  /**
   * Show validation errors for specific fields
   */
  showValidationErrors(errors) {
    errors.forEach(error => {
      const field = document.querySelector(`[name="${error.field}"]`);
      if (field) {
        this.showFieldError(field, error.message);
      }
    });
  }

  /**
   * Show error for specific form field
   */
  showFieldError(field, message) {
    // Remove existing error
    const existingError = field.parentNode.querySelector('.error-message');
    if (existingError) {
      existingError.remove();
    }

    // Add new error message
    const errorElement = document.createElement('div');
    errorElement.className = 'error-message';
    errorElement.textContent = message;
    errorElement.style.color = '#dc3545';
    errorElement.style.fontSize = '0.875rem';
    errorElement.style.marginTop = '0.25rem';

    field.parentNode.appendChild(errorElement);
    field.style.borderColor = '#dc3545';

    // Remove error when field is corrected
    field.addEventListener('input', () => {
      errorElement.remove();
      field.style.borderColor = '';
    }, { once: true });
  }

  /**
   * Show user-friendly error messages
   */
  showUserFriendlyError(message) {
    this.showNotification(message, 'error');
  }

  showErrorMessage(message) {
    this.showNotification(message, 'error');
  }

  showWarningMessage(message) {
    this.showNotification(message, 'warning');
  }

  showSuccessMessage(message) {
    this.showNotification(message, 'success');
  }

  showInfoMessage(message) {
    this.showNotification(message, 'info');
  }

  /**
   * Show notification to user
   */
  showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
      <div class="notification-content">
        <span class="notification-message">${message}</span>
        <button class="notification-close">&times;</button>
      </div>
    `;

    // Add styles
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      min-width: 300px;
      max-width: 500px;
      padding: 16px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      transform: translateX(100%);
      transition: transform 0.3s ease-in-out;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;

    // Set colors based on type
    const colors = {
      error: { bg: '#fee', border: '#f56565', text: '#742a2a' },
      warning: { bg: '#fffbeb', border: '#f6ad55', text: '#744210' },
      success: { bg: '#f0fff4', border: '#48bb78', text: '#2f855a' },
      info: { bg: '#ebf8ff', border: '#4299e1', text: '#2c5282' }
    };

    const color = colors[type] || colors.info;
    notification.style.backgroundColor = color.bg;
    notification.style.borderLeft = `4px solid ${color.border}`;
    notification.style.color = color.text;

    // Add to page
    document.body.appendChild(notification);

    // Animate in
    setTimeout(() => {
      notification.style.transform = 'translateX(0)';
    }, 100);

    // Handle close button
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
      this.removeNotification(notification);
    });

    // Auto-remove after delay
    setTimeout(() => {
      this.removeNotification(notification);
    }, type === 'error' ? 8000 : 5000);
  }

  /**
   * Remove notification with animation
   */
  removeNotification(notification) {
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }

  /**
   * Log error for debugging and reporting
   */
  logError(errorInfo) {
    this.errorLog.push(errorInfo);
    
    // Keep only last 50 errors
    if (this.errorLog.length > 50) {
      this.errorLog.shift();
    }

    // Log to console in development
    if (window.location.hostname === 'localhost') {
      console.error('Client Error:', errorInfo);
    }
  }

  /**
   * Send error to server for monitoring
   */
  async sendErrorToServer(errorInfo) {
    try {
      await fetch('/api/v1/client-errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(errorInfo)
      });
    } catch (error) {
      // Silently fail - don't create infinite error loops
      console.warn('Failed to send error to server:', error);
    }
  }

  /**
   * Get error statistics
   */
  getErrorStats() {
    const stats = {
      total: this.errorLog.length,
      byType: {},
      recent: this.errorLog.slice(-10)
    };

    this.errorLog.forEach(error => {
      stats.byType[error.type] = (stats.byType[error.type] || 0) + 1;
    });

    return stats;
  }
}

/**
 * Offline Data Manager
 * Handles caching and offline functionality
 */
class OfflineDataManager {
  constructor() {
    this.cacheName = 'stock2shop-cache-v1';
    this.pendingSync = 'stock2shop-pending-sync';
    this.init();
  }

  async init() {
    // Register service worker if available
    if ('serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('/sw.js');
      } catch (error) {
        console.warn('Service worker registration failed:', error);
      }
    }
  }

  /**
   * Cache response for offline use
   */
  async cacheResponse(url, response) {
    if ('caches' in window) {
      try {
        const cache = await caches.open(this.cacheName);
        await cache.put(url, response.clone());
      } catch (error) {
        console.warn('Failed to cache response:', error);
      }
    }
  }

  /**
   * Get cached response for offline use
   */
  async getCachedResponse(url) {
    if ('caches' in window) {
      try {
        const cache = await caches.open(this.cacheName);
        return await cache.match(url);
      } catch (error) {
        console.warn('Failed to get cached response:', error);
      }
    }
    return null;
  }

  /**
   * Store data for later sync when online
   */
  async storePendingSync(data) {
    if ('indexedDB' in window) {
      try {
        const request = indexedDB.open(this.pendingSync, 1);
        
        request.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains('pending')) {
            db.createObjectStore('pending', { keyPath: 'id', autoIncrement: true });
          }
        };

        return new Promise((resolve, reject) => {
          request.onsuccess = (event) => {
            const db = event.target.result;
            const transaction = db.transaction(['pending'], 'readwrite');
            const store = transaction.objectStore('pending');
            
            const addRequest = store.add({
              data,
              timestamp: Date.now()
            });
            
            addRequest.onsuccess = () => resolve();
            addRequest.onerror = () => reject(addRequest.error);
          };
          
          request.onerror = () => reject(request.error);
        });
      } catch (error) {
        console.warn('Failed to store pending sync data:', error);
      }
    }
  }

  /**
   * Sync pending data when online
   */
  async syncPendingData() {
    if ('indexedDB' in window) {
      try {
        const request = indexedDB.open(this.pendingSync, 1);
        
        return new Promise((resolve, reject) => {
          request.onsuccess = async (event) => {
            const db = event.target.result;
            const transaction = db.transaction(['pending'], 'readonly');
            const store = transaction.objectStore('pending');
            
            const getAllRequest = store.getAll();
            
            getAllRequest.onsuccess = async () => {
              const pendingItems = getAllRequest.result;
              
              for (const item of pendingItems) {
                try {
                  // Attempt to sync each item
                  await this.syncItem(item.data);
                  
                  // Remove from pending if successful
                  await this.removePendingItem(item.id);
                } catch (error) {
                  console.warn('Failed to sync item:', error);
                }
              }
              
              resolve();
            };
            
            getAllRequest.onerror = () => reject(getAllRequest.error);
          };
          
          request.onerror = () => reject(request.error);
        });
      } catch (error) {
        console.warn('Failed to sync pending data:', error);
      }
    }
  }

  /**
   * Sync individual item
   */
  async syncItem(data) {
    const response = await fetch(data.url, {
      method: data.method || 'POST',
      headers: data.headers || { 'Content-Type': 'application/json' },
      body: data.body
    });

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.statusText}`);
    }

    return response;
  }

  /**
   * Remove pending item after successful sync
   */
  async removePendingItem(id) {
    const request = indexedDB.open(this.pendingSync, 1);
    
    return new Promise((resolve, reject) => {
      request.onsuccess = (event) => {
        const db = event.target.result;
        const transaction = db.transaction(['pending'], 'readwrite');
        const store = transaction.objectStore('pending');
        
        const deleteRequest = store.delete(id);
        deleteRequest.onsuccess = () => resolve();
        deleteRequest.onerror = () => reject(deleteRequest.error);
      };
      
      request.onerror = () => reject(request.error);
    });
  }
}

// Initialize global error handler
const errorHandler = new ClientErrorHandler();
window.errorHandler = errorHandler;

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ClientErrorHandler, OfflineDataManager };
}