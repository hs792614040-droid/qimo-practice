// The entire site (question banks, artwork, scripts and CSS) is one self-contained file.
// Publish a new worker whenever this file changes. Never store a live DOM or answers here.
const release = '__QIMO_RELEASE__'
const scope = self.registration.scope
const home = new URL('index.html', scope)
const cacheId = 'qimo-practice:' + scope

async function cacheRelease() {
  const url = new URL(home)
  url.searchParams.set('release', release)
  const response = await fetch(url, {cache:'no-store'})
  if (!response.ok || response.redirected) throw Error('无法下载题库')
  const text = await response.clone().text()
  const version = text.match(/<meta name="qimo-version" content="([a-f0-9]{16})">/)?.[1]
  // GitHub Pages may briefly serve files from different deployments.
  if (!version || !text.trimEnd().endsWith('</html>') ||
      (/^[a-f0-9]{16}$/.test(release) && release !== version)) throw Error('题库版本不匹配')
  const cache = await caches.open(cacheId)
  await cache.put(home, response)
  return version
}

self.addEventListener('install', event=>{
  event.waitUntil(cacheRelease().then(()=>self.skipWaiting()))
})
self.addEventListener('activate', event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event=>{
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = url.hash = ''
  if (url.href !== scope && url.href !== home.href) return
  event.respondWith((async()=>{
    try {
      const stored = await caches.match(home, {cacheName:cacheId})
      if (stored) return stored
    } catch {}
    return fetch(event.request)
  })())
})
self.addEventListener('message', event=>{
  if (event.data !== 'offline-status' || !event.ports[0]) return
  event.waitUntil((async()=>{
    let version = ''
    try {
      const stored = await caches.match(home, {cacheName:cacheId})
      version = stored ? (await stored.text()).match(/<meta name="qimo-version" content="([a-f0-9]{16})">/)?.[1] : await cacheRelease()
    } catch {}
    event.ports[0].postMessage(version)
  })())
})
