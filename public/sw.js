const CACHE='planner-shell-v1';
self.addEventListener('install', event => {event.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/icon.svg','/manifest.webmanifest'])))});
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('planner-shell-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;
if(r.mode==='navigate'||u.pathname.startsWith('/assets/')||u.pathname==='/icon.svg'||u.pathname==='/manifest.webmanifest'){
event.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();event.waitUntil(caches.open(CACHE).then(c=>c.put(r,copy)))}return res}).catch(async()=>await caches.match(r)|| (r.mode==='navigate'?await caches.match('/'):undefined)||Response.error()));}});
