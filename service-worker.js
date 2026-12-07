const CACHE_NAME = 'dnd-combatsheet-v6.9.3-cache-v114';
const ASSETS = [
  './dist/assets/app-core-B0_r4yT4.css',
  './dist/assets/app-core-CFdWB_ni.js',
  './dist/assets/BaseDialogs-CSX-YbYS.js',
  './dist/assets/data-registry-Bj-DNzoz.js',
  './dist/assets/icon-192-BiJXAwPn.png',
  './dist/assets/react-vendor-B7Y6DWK4.js',
  './dist/assets/spells-ca-Bq0PoxXV.json',
  './dist/assets/spells-cs-C9x94uSq.json',
  './dist/assets/spells-phb-DlBRavJV.json',
  './dist/assets/spells-phb2-DEgYqvu4.json',
  './dist/assets/state-core-q72UTbJH.js',
  './dist/assets/supabase-vendor-Bgbv4dxz.js',
  './dist/assets/vendor-BdF5DPra.js',
  './dist/data/spells-ca.json',
  './dist/data/spells-cs.json',
  './dist/data/spells-phb.json',
  './dist/data/spells-phb2.json',
  './dist/icon-192.png',
  './dist/icon-512.png',
  './dist/index.html',
  './dist/manifest.json'
];


// Install event - caching assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('Caching all modular assets for offline capability');
      return cache.addAll(ASSETS).catch(err => {
        console.warn('Asset caching warning:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate event - cleaning old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key !== CACHE_NAME) {
            console.log('Removing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event - Network-First (Network falling back to cache)
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  // Never intercept external database or auth APIs (e.g. Supabase, WebSockets)
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin && !url.hostname.includes('googleapis.com') && !url.hostname.includes('gstatic.com')) {
    return;
  }

  event.respondWith(
    fetch(event.request).then(networkResponse => {
      // If network response is valid and successful, cache it and return
      if (networkResponse && networkResponse.status === 200 && (networkResponse.type === 'basic' || networkResponse.url.includes('googleapis.com') || networkResponse.url.includes('gstatic.com'))) {
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, responseToCache);
        });
      }
      return networkResponse;
    }).catch(() => {
      // If network fails (e.g. offline), fall back to cache
      return caches.match(event.request).then(cachedResponse => {
        if (cachedResponse) {
          return cachedResponse;
        }
        console.log('Fetch failed and no cache found, offline mode active.');
        return new Response('Offline and resource not cached', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({ 'Content-Type': 'text/plain; charset=utf-8' })
        });
      });
    })
  );
});
