// Keeps Vratha working without a connection. Change VERSION, and ?v= in index.html, with every release.
// The page and its files are kept together as one set, so an old page never meets new code. Recordings have their own store.
const VERSION = 'vratha-cache-v17', RECORDINGS = 'vratha-recordings-1';
const SHELL = ['./', 'app.css?v=17', 'art.js?v=17', 'practices.js?v=17', 'mantras.js?v=17', 'verses.js?v=17', 'custom-practices.js?v=17', 'logo.js?v=17', 'app.js?v=17', 'voice.js?v=17', 'chiku.js?v=17', 'manifest.webmanifest', 'assets/logo-16.png', 'assets/logo-32.png', 'assets/logo-128.png', 'assets/logo-steps.webp', 'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/manthram-telugu.webp', 'assets/ganga-names-telugu.webp', 'fonts/rozha-one-latin-400-normal.woff2', 'fonts/rozha-one-devanagari-400-normal.woff2', 'fonts/source-sans-3.woff2', 'fonts/source-sans-3-ext.woff2', 'fonts/tiro-telugu.woff2'];
const PAINTINGS = ['ganapati', 'rama', 'krishna', 'hanuman', 'shiva', 'mrityunjaya', 'narayana', 'gayatri', 'durga', 'lakshmi', 'saraswati', 'ganga', 'subrahmanya', 'custom'];
SHELL.push(...PAINTINGS.flatMap(n => [`assets/art/${n}-round.webp`, `assets/art/${n}-small.webp`]));
const SOUND = ['Manthram.mpeg', 'Manthram_Variation.mp3', ...['rama', 'krishna', 'hanuman', 'shiva', 'mrityunjaya', 'narayana', 'gayatri', 'durga', 'lakshmi', 'saraswati', 'ganga', 'subrahmanya'].map(n => `audio/${n}.m4a`)];

addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('vratha-') && k !== VERSION && k !== RECORDINGS).map(k => caches.delete(k))))));
// A first visit is never taken over part way through, because that cut recordings off.
addEventListener('message', e => {
  if (e.data === 'take-over') skipWaiting();
  if (e.data === 'keep-recordings') e.waitUntil((async () => { const c = await caches.open(RECORDINGS); for (const u of SOUND) if (!await c.match(u)) { try { const r = await fetch(u); if (r.status === 200) await c.put(u, r); } catch (_) { return; } } })());
});
async function part(request, full) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || ''); if (!m || (!m[1] && !m[2])) return full;
  const all = await full.blob(), size = all.size, start = m[1] ? +m[1] : Math.max(0, size - +m[2]), end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  const headers = new Headers({ 'Content-Type': full.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' });
  for (const h of ['ETag', 'Last-Modified']) if (full.headers.get(h)) headers.set(h, full.headers.get(h));
  return new Response(all.slice(start, end + 1), { status: 206, headers });
}
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    if (r.mode === 'navigate') { // the newest page when there is one, the kept page when the network is missing, slow or answering with an error
      const kept = await caches.match('./', { cacheName: VERSION }), net = fetch(r).then(f => { if (f.ok || !kept) return f; throw 0; });
      if (!kept) return net;
      net.catch(() => {}); return Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]).catch(() => kept);
    }
    const hit = await caches.match(r.url, { cacheName: VERSION }) || await caches.match(r.url, { cacheName: RECORDINGS });
    return hit ? part(r, hit) : fetch(r);
  })());
});
