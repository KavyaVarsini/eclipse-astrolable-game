const CACHE_NAME = 'g1721-astrolabe-v4';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles/main.css',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/logo.png',
  './assets/logo.svg',
  './src/main.js',
  './src/core/audio.js',
  './src/core/constants.js',
  './src/core/input.js',
  './src/core/math.js',
  './src/core/storage.js',
  './src/engine/astrolabe.js',
  './src/engine/game.js',
  './src/engine/optics.js',
  './src/engine/particles.js',
  './src/engine/physics.js',
  './src/engine/shadows.js',
  './src/levels/index.js',
  './src/levels/level1.js',
  './src/levels/level2.js',
  './src/levels/level3.js',
  './src/levels/level4.js',
  './src/render/characterRenderer.js',
  './src/render/opticsRenderer.js',
  './src/render/overlayRenderer.js',
  './src/render/shadowRenderer.js',
  './src/render/skyRenderer.js',
  './src/render/worldRenderer.js',
  './src/ui/briefing.js',
  './src/ui/hud.js',
  './src/ui/menuBg.js',
  './src/ui/minimap.js',
  './src/ui/modals.js',
  './src/ui/pwaInstall.js',
  './src/ui/shareSummary.js',
  './src/ui/touchControls.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first so deployed updates load immediately, with offline cache fallback.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
