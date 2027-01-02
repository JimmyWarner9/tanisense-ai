const cacheName='tani-offline-v48'
const files=['/','/index.html','/style.css','/tools.js','/qr.js','/farm.js','/assistant.js','/leaf.js','/ml/ort.js','/ml/weights.js','/ml/README.txt','/Allura-Regular.ttf','/manifest.webmanifest','/icon-192.png','/icon-512.png','/dawn.jpg','/leaves.jpg','/dusk.jpg']
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([self.clients.claim(), cleanOldShells()]))
})

async function cleanOldShells() {
  // Cleanup is best effort. A later activation can retry inaccessible caches.
  let keys
  try {
    keys = await caches.keys()
  } catch {
    return
  }
  const stale = keys.filter(key => key.startsWith('tani-offline-') && key !== cacheName)
  await Promise.allSettled(stale.map(async key => caches.delete(key)))
}

self.addEventListener('fetch',event=>{
  const u=new URL(event.request.url)
  if(u.origin!==location.origin||!files.includes(u.pathname)||event.request.method!=='GET')return
  event.respondWith(readShell(event.request, u.pathname))
})

async function readShell(request, path) {
  try {
    const cache = await caches.open(cacheName)
    const hit = await cache.match(path)
    if (hit) return hit
    // The server serves the same document at both homepage paths.
    if (path === '/' || path === '/index.html') {
      const alternate = await cache.match(path === '/' ? '/index.html' : '/')
      if (alternate) return alternate
    }
  } catch {
    // A failed cache lookup should not block an online launch.
  }
  return fetch(request)
}
