/**
 * Service Worker for Offline Support
 * Provides caching strategies and offline functionality
 */

const CACHE_NAME = 'stock2shop-v1';
const OFFLINE_URL = '/offline.html';

// Resources to cache immediately
const STATIC_RESOURCES = [
  '/',
  '/offline.html',
  '/css/app.css',
  '/js/app.js',
  '/js/error-handler.js',
  '/manifest.json'
];

// API endpoints to cache
const API_CACHE_PATTERNS = [
  /\/api\/v1\/products/,
  /\/api\/v1\/customers/,
  /\/api\/v1\/orders/
];

// Install event - cache static resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching static resources');
        return cache.addAll(STATIC_RESOURCES);
      })
      .then(() => {
        // Skip waiting to activate immediately
        return self.skipWaiting();
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        // Take control of all pages immediately
        return self.clients.claim();
      })
  );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Handle different types of requests
  if (request.method === 'GET') {
    if (isStaticResource(url)) {
      // Static resources: Cache First strategy
      event.respondWith(cacheFirst(request));
    } else if (isAPIRequest(url)) {
      // API requests: Network First strategy with cache fallback
      event.respondWith(networkFirst(request));
    } else if (isNavigationRequest(request)) {
      // Navigation requests: Network First with offline fallback
      event.respondWith(handleNavigation(request));
    }
  } else if (request.method === 'POST' || request.method === 'PUT') {
    // Handle offline POST/PUT requests
    event.respondWith(handleOfflineWrite(request));
  }
});

/**
 * Cache First Strategy - for static resources
 */
async function cacheFirst(request) {
  try {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.error('Cache first failed:', error);
    return new Response('Resource not available offline', { status: 503 });
  }
}

/**
 * Network First Strategy - for API requests
 */
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // Cache successful responses
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Network failed, trying cache:', error);
    
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      // Add offline indicator header
      const response = new Response(cachedResponse.body, {
        status: cachedResponse.status,
        statusText: cachedResponse.statusText,
        headers: {
          ...cachedResponse.headers,
          'X-Served-From': 'cache',
          'X-Offline': 'true'
        }
      });
      return response;
    }
    
    return new Response(
      JSON.stringify({
        error: 'This data is not available offline'
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

/**
 * Handle navigation requests
 */
async function handleNavigation(request) {
  try {
    const networkResponse = await fetch(request);
    return networkResponse;
  } catch (error) {
    console.log('Navigation failed, serving offline page');
    
    const cache = await caches.open(CACHE_NAME);
    const offlineResponse = await cache.match(OFFLINE_URL);
    
    return offlineResponse || new Response('Offline', { status: 503 });
  }
}

/**
 * Handle offline write operations
 */
async function handleOfflineWrite(request) {
  try {
    return await fetch(request);
  } catch (error) {
    console.log('Write operation failed, storing for later sync');
    
    // Store the request for later sync
    await storeOfflineRequest(request);
    
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Request stored for sync when online',
        offline: true
      }),
      {
        status: 202,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

/**
 * Store request for later synchronization
 */
async function storeOfflineRequest(request) {
  const requestData = {
    url: request.url,
    method: request.method,
    headers: Object.fromEntries(request.headers.entries()),
    body: await request.text(),
    timestamp: Date.now()
  };

  // Store in IndexedDB for persistence
  return new Promise((resolve, reject) => {
    const dbRequest = indexedDB.open('offline-requests', 1);
    
    dbRequest.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('requests')) {
        db.createObjectStore('requests', { keyPath: 'id', autoIncrement: true });
      }
    };
    
    dbRequest.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['requests'], 'readwrite');
      const store = transaction.objectStore('requests');
      
      const addRequest = store.add(requestData);
      addRequest.onsuccess = () => resolve();
      addRequest.onerror = () => reject(addRequest.error);
    };
    
    dbRequest.onerror = () => reject(dbRequest.error);
  });
}

/**
 * Sync offline requests when online
 */
async function syncOfflineRequests() {
  return new Promise((resolve, reject) => {
    const dbRequest = indexedDB.open('offline-requests', 1);
    
    dbRequest.onsuccess = async (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['requests'], 'readwrite');
      const store = transaction.objectStore('requests');
      
      const getAllRequest = store.getAll();
      
      getAllRequest.onsuccess = async () => {
        const requests = getAllRequest.result;
        
        for (const requestData of requests) {
          try {
            // Recreate and send the request
            const response = await fetch(requestData.url, {
              method: requestData.method,
              headers: requestData.headers,
              body: requestData.body
            });
            
            if (response.ok) {
              // Remove from store if successful
              store.delete(requestData.id);
            }
          } catch (error) {
            console.error('Failed to sync request:', error);
          }
        }
        
        resolve();
      };
      
      getAllRequest.onerror = () => reject(getAllRequest.error);
    };
    
    dbRequest.onerror = () => reject(dbRequest.error);
  });
}

// Listen for sync events
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(syncOfflineRequests());
  }
});

// Listen for online events to trigger sync
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SYNC_OFFLINE_REQUESTS') {
    event.waitUntil(syncOfflineRequests());
  }
});

/**
 * Helper functions
 */
function isStaticResource(url) {
  return (
    url.pathname.startsWith('/css/') ||
    url.pathname.startsWith('/js/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/fonts/') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.woff') ||
    url.pathname.endsWith('.woff2')
  );
}

function isAPIRequest(url) {
  return url.pathname.startsWith('/api/');
}

function isNavigationRequest(request) {
  return request.mode === 'navigate';
}

// Background sync registration
self.addEventListener('online', () => {
  self.registration.sync.register('background-sync');
});