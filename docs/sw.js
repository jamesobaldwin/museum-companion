const VERSION='0.3.2';
const CACHE_PREFIX='museum-tabletop-companion-';
const CACHE=CACHE_PREFIX+'v'+VERSION;
const versioned=name=>new URL(name+'?v='+VERSION,self.registration.scope).href;
const INDEX=versioned('index.html');
const FILES=[INDEX,...['style.css','engine.js','app.js','manifest.webmanifest'].map(versioned)];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 // Download one coherent release; do not reuse the browser's old HTTP cache.
 await cache.addAll(FILES.map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith(CACHE_PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const request=e.request;
 if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  // Always revalidate the launch page online. On failure, use a complete cached release.
  if(request.mode==='navigate'){
   try{const response=await fetch(request,{cache:'no-store'});if(response.ok)return response;return (await cache.match(INDEX))||response;}
   catch{return (await cache.match(INDEX))||Response.error();}
  }
  // Versioned assets may safely reuse their exact matching copy.
  const cached=await cache.match(request);
  if(cached)return cached;
  try{return await fetch(request,{cache:'no-store'});}
  catch{return Response.error();}
 })());
});
