// يخلي البرنامج يفتح حتى لو النت مقطوع
const C='sallaq-pos-v17';
const FILES=['./','index.html','css/app.css','css/fonts.css','fonts/cairo-arabic-400-normal.woff2','fonts/cairo-arabic-600-normal.woff2','fonts/cairo-arabic-700-normal.woff2','fonts/cairo-latin-400-normal.woff2','fonts/cairo-latin-600-normal.woff2','fonts/cairo-latin-700-normal.woff2','js/logo.js','img/logo-white.svg','img/logo-navy.svg','img/icon-192.png','img/icon-512.png','js/core.js','js/sample.js','js/sync.js','js/ui.js','js/scan.js','js/photos.js','js/vendor/zxing.min.js','js/invoice.js','js/vendor/jspdf.umd.min.js','js/views-sales.js','js/views-stock.js','js/views-more.js','img/icon.svg','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.pathname.includes('/rest/v1/')||u.pathname.includes('/auth/v1/'))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&u.origin===location.origin){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))});
