const CACHE_NAME = 'eshopy-static-v1';

const BLOCKED_PATH_PATTERN =
  /\/(api|auth|login|register|recover|reset|token|refresh|payment|payments|payout|wallet|withdraw|member|admin|agent|transaction|transactions|kyc|chat|addon|package|loan|receipt)\b/i;

const STATIC_EXT_PATTERN = /\.(?:js|css|png|jpg|jpeg|svg|webp|ico|woff|woff2|webmanifest)$/i;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.headers.has('authorization')) return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (BLOCKED_PATH_PATTERN.test(url.pathname)) return;
  if (!STATIC_EXT_PATTERN.test(url.pathname) && !url.pathname.startsWith('/assets/')) return;

  // Network-first for static assets so deployments are never stale
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
