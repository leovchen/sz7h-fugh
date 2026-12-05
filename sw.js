const BUILD = 'm-2026-12-05-r3';
/* 只预缓存"应用外壳"（约 140KB）。题库分片 1.6MB 不预下载，改为用到时再缓存，
   避免首次访问就抢首屏带宽 */
const CORE = [
  "./","index.html","app.js",
  "data/mmeta.js","data/mlesson.js","data/magg.js"
];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(BUILD)
    .then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>0))))
    .then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==BUILD).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const u=new URL(req.url);
  if(u.origin!==location.origin) return;
  /* 导航请求：网络优先，离线回退缓存首页 */
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).catch(()=>caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit=>{
    if(hit) return hit;
    return fetch(req).then(r=>{
      if(r.ok && (u.pathname.endsWith('.js')||u.pathname.endsWith('.webp')
        ||u.pathname.endsWith('.jpg')||u.pathname.endsWith('.png'))){
        const cp=r.clone(); caches.open(BUILD).then(c=>c.put(req,cp));
      }
      return r;
    }).catch(()=>caches.match('index.html'));
  }));
});