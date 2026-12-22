/* Keeps a copy of the key pages on the visitor's phone so they open with no signal.
   The newest version always wins when there is service; the saved copy is the backup.
   build.py fills in the version and the file list.
   To turn this off for good, replace this file with:
   self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.map(n=>caches.delete(n)))).then(()=>self.registration.unregister()))); */
const NAME='mf1250-__VERSION__',KEEP=__KEEP__,WAIT=4000;
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(KEEP.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('mf1250-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||/^\/(admin|planner|live|\.netlify)\b/.test(u.pathname))return;
  e.respondWith((async()=>{
    const c=await caches.open(NAME),saved=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(x=>{if(x.ok&&x.status===200&&saved)c.put(r,x.clone());return x});
    if(!saved)return net;
    return Promise.race([net.catch(()=>saved),new Promise(ok=>setTimeout(()=>ok(saved),WAIT))]);
  })());
});
