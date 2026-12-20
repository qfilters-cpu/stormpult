const C='stormpult-v2';
const SHELL=['./','index.html','lab.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
function keep(req,res){if(res&&res.ok&&res.type!=='opaque'){const cp=res.clone();caches.open(C).then(c=>c.put(req,cp))}return res}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(u.origin===location.origin){
    e.respondWith(fetch(req).then(r=>keep(req,r)).catch(()=>caches.match(req).then(r=>r||caches.match('./'))));
    return;
  }
  if(/(cdn\.jsdelivr\.net|fonts\.gstatic\.com)$/.test(u.hostname)&&req.mode==='cors'){
    e.respondWith(caches.match(req).then(r=>(r&&r.type!=='opaque')?r:fetch(req).then(res=>keep(req,res))));
  }
});
