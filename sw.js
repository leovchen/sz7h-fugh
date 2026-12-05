const BUILD = 'm-2026-12-05-g';
const CORE = ['./','index.html','app.js','hb.js','data/mmeta.js','data/mlesson.js','data/m0.js','data/m1.js','data/m2.js'];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(BUILD).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==BUILD).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const u=new URL(req.url);
  if(u.origin!==location.origin) return;
  e.respondWith(caches.match(req).then(hit=>{
    if(hit) return hit;
    return fetch(req).then(r=>{
      if(r.ok && (u.pathname.endsWith('.js')||u.pathname.endsWith('.webp')||u.pathname.endsWith('.html')||u.pathname.endsWith('.css'))){
        const cp=r.clone(); caches.open(BUILD).then(c=>c.put(req,cp));
      }
      return r;
    }).catch(()=>caches.match('index.html'));
  }));
});
