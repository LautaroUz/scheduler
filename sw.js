const CACHE = 'plan-v76';
const FILES = [
  './',
  './index.html',
  './privacy.html',
  './whatsnew.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './js/theme-init.js',
  './css/tokens.css',
  './css/base.css',
  './css/components/nav.css',
  './css/components/task-row.css',
  './css/components/filter-bar.css',
  './css/components/timeline.css',
  './css/components/goals.css',
  './css/components/meter.css',
  './css/components/summary.css',
  './css/components/notes.css',
  './css/components/dialogs.css',
  './css/components/outline.css',
  './css/components/print.css',
  './js/i18n.js',
  './js/lang/es.js',
  './js/ui.js',
  './js/data/dates.js',
  './js/data/store.js',
  './js/data/merge.js',
  './js/data/sync.js',
  './js/data/stats.js',
  './js/data/dependencies.js',
  './js/data/recurrence.js',
  './js/data/export.js',
  './js/components/meter.js',
  './js/components/nav.js',
  './js/components/task-row.js',
  './js/components/tasks.js',
  './js/components/swipe.js',
  './js/components/select.js',
  './js/components/outline.js',
  './js/components/timeline.js',
  './js/components/goals.js',
  './js/components/summary.js',
  './js/components/task-dialog.js',
  './js/components/goal-dialog.js',
  './js/app.js',
  './css/accents.css',
  './css/components/segmented.css',
  './css/components/settings.css',
  './css/safe-area.css',
  './js/components/conflicts.js',
  './js/components/settings.js',
  './icon-maskable-512.png'
];
self.addEventListener('install', e => {
  // No skipWaiting here: a new version waits until the app asks for it (the "Update" toast / settings button).
  // cache:'reload' skips the browser's HTTP cache, so a new version never stores stale copies of its files
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Serve from cache first, refresh the cache in the background.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => {
      const net = fetch(e.request, { cache: 'no-cache' }).then(r => {
        if (r.ok && new URL(e.request.url).origin === location.origin) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
