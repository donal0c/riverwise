const cache='riverwise-3'
self.addEventListener('install',e=>e.waitUntil((async()=>{const files=await (await fetch('/cache.json')).json();await (await caches.open(cache)).addAll(['/',...files]);await self.skipWaiting()})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))})
