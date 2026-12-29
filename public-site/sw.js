const cacheName='tani-offline-v40'
const files=['/','/index.html','/style.css','/tools.js','/qr.js','/farm.js','/assistant.js','/leaf.js','/ml/ort.js','/ml/weights.js','/ml/README.txt','/Allura-Regular.ttf','/manifest.webmanifest','/icon-192.png','/icon-512.png','/dawn.jpg','/leaves.jpg','/dusk.jpg']
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('tani-offline-')&&key!==cacheName).map(key=>caches.delete(key))))])))
self.addEventListener('fetch',event=>{
  const u=new URL(event.request.url)
  if(u.origin!==location.origin||!files.includes(u.pathname)||event.request.method!=='GET')return
  event.respondWith(caches.match(u.pathname).then(cached=>cached||fetch(event.request)))
})
















