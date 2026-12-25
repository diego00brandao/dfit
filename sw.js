const CACHE='dfit-v12',VEND='dfit-vendor-mp150';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-180.png','./lib/exercicios.js','./lib/taco.js','./lib/rx.js','./lib/corpo3d.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
// o cache do MediaPipe (~24 MB) não é apagado a cada versão do app
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==VEND).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  // página: rede primeiro (pega versões novas), cache se offline
  if(r.mode==='navigate'||(u.origin===location.origin&&u.pathname.endsWith('.html'))){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put('./index.html',c));return res}).catch(()=>caches.match('./index.html')));return}
  const bucket=u.pathname.includes('/vendor/')?VEND:CACHE;
  // resto (módulos, fotos, modelo): cache primeiro
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(bucket).then(x=>x.put(r,c))}return res})));
});
