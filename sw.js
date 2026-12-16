/* ==========================================================================
   Service Worker — 100 % offline PWA pro „Klidná slova a abeceda v2.0“
   - CORE_CACHE: kompletní aplikace (HTML, CSS, JS, autorské SVG, ikony)
   - TTS_CACHE: trvalá cache pro lib/tts/ a použitý hlas (kasandra/jirka.onnx)
     → při 1. spuštění na Wi-Fi se uloží do paměti tabletu a přežije režim
       letadlo i budoucí aktualizace aplikace bez nového stahování 60 MB!
   ========================================================================== */

'use strict';

const CACHE_VERSION = 'klidna-v2-e5-19';
const CORE_CACHE = `${CACHE_VERSION}-core`;
const MEDIA_CACHE = `${CACHE_VERSION}-media`;
const TTS_CACHE = 'klidna-v2-tts-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/theme-haven-pas.css',
  './css/base.css',
  './css/modules.css',
  './css/print.css',
  './js/lang/cs.js',
  './js/data/data-slova.js',
  './js/data/data-abeceda.js',
  './js/data/data-tahy.js',
  './js/data/data-balicky.js',
  './js/data/data-aac.js',
  './js/data/data-cas.js',
  './js/data/data-barvy-tvary.js',
  './js/data/data-pruvodce.js',
  './js/data/data-hlasy.js',
  './js/core/i18n.js',
  './js/core/storage.js',
  './js/core/ui-icons.js',
  './js/core/media-store.js',
  './js/core/card-studio.js',
  './js/core/drag-helper.js',
  './js/core/star-goal.js',
  './js/core/rail-canvas.js',
  './js/core/reward-celebration.js',
  './js/core/attention-nudge.js',
  './js/core/mission-plan.js',
  './js/core/audio-engine.js',
  './js/core/audio-worker.js',
  './js/core/module-drawer.js',
  './js/core/router.js',
  './js/modules/home.js',
  './js/modules/syllable-magnet.js',
  './js/modules/sentences.js',
  './js/modules/tracing.js',
  './js/modules/math.js',
  './js/modules/words-aac.js',
  './js/modules/calendar.js',
  './js/modules/colors-shapes.js',
  './js/modules/guide-print.js',
  './js/modules/parent-zone.js',
  './js/main.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CORE_CACHE && key !== MEDIA_CACHE && key !== TTS_CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' && req.method !== 'HEAD') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Trvalá cache-first strategie pro offline hlas (lib/tts/ + audio/models/)
  if (/\/(audio\/models|lib\/tts)\//i.test(url.pathname)) {
    event.respondWith(handleTtsAsset(req));
    return;
  }

  if (/\/(img|audio\/voices)\//i.test(url.pathname)) {
    event.respondWith(handleCustomMedia(req));
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && req.method === 'GET') {
          const copy = res.clone();
          caches.open(CORE_CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 503, statusText: 'Offline' });
      }))
  );
});

async function handleTtsAsset(req) {
  const cache = await caches.open(TTS_CACHE);
  const cacheKey = req.url.split('?')[0];

  const cached = await cache.match(cacheKey);
  if (cached) {
    if (req.method === 'HEAD') {
      return new Response(null, { status: 200, headers: cached.headers });
    }
    return cached;
  }

  try {
    const res = await fetch(req);
    if (res && res.status === 200 && req.method === 'GET') {
      try {
        await cache.put(cacheKey, res.clone());
      } catch (quotaErr) {
        // Pokud má zařízení plné úložiště, nesmíme shodit živé přehrávání
      }
    }
    return res;
  } catch (err) {
    return new Response('', { status: 503, statusText: 'Offline' });
  }
}

async function handleCustomMedia(req) {
  const cache = await caches.open(MEDIA_CACHE);
  try {
    const res = await fetch(req);
    if (res && res.status === 200) {
      if (req.method === 'GET') cache.put(req, res.clone());
      return res;
    }
    return new Response(null, { status: 204, headers: { 'X-Media-Fallback': 'true' } });
  } catch (err) {
    const cached = await cache.match(req.url);
    if (cached) return req.method === 'HEAD' ? new Response(null, { status: 200, headers: cached.headers }) : cached;
    return new Response(null, { status: 204, headers: { 'X-Media-Fallback': 'true' } });
  }
}
