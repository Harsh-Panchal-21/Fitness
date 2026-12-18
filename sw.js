importScripts('./catalog.js','./videos.js');

const cacheName = 'crease-v24-custom-calendar';
const files = [
  './','./index.html','./style.css','./theme.css','./training.css','./nutrition.css','./premium-design.css','./calendar.css','./calendar.js','./nutrition.js','./vendor/zxing.min.js','./program.js','./catalog.js','./demos.js','./equipment.js','./videos.js','./extras.js','./schedule.js','./extras-ui.js','./treadmill.js','./premium.js','./scanner.js','./trainer.js','./app.js','./manifest.webmanifest',
  './media/icon-180.png','./media/icon-192.png','./media/icon-512.png','./media/hero.webp',
  ...['chest','row','lat','cable','leg','calf','incline','bench','weights','machine-row','leg-curl','hip-adduction','treadmill'].map(name => './media/equipment/'+name+'.webp'),
  ...Array.from(exerciseStills, id => './media/exercise/'+id+'.webp')
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('crease-') && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  const path = new URL(event.request.url).pathname;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!files.some(file => new URL(file, self.registration.scope).pathname === path) && path !== scopePath) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
