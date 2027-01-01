/* Keeps a copy of the game on the phone, so "Play alone" works without internet.
   With internet the newest files are always used first, so an update of the game arrives immediately. */
const BOX = 'pasur-1';
const FILES = ['/', '/app.js', '/core.js', '/engine.js', '/khabis.js', '/words.js', '/spy.js', '/spyui.js', '/spy.css', '/manifest.webmanifest', '/icons/icon-192.png', '/stickers/respect-w.webp', '/stickers/respect-m.webp',
  '/fonts/lalezar-latin-400-normal.woff2', '/fonts/lalezar-arabic-400-normal.woff2', '/fonts/vazirmatn-latin-wght-normal.woff2', '/fonts/vazirmatn-arabic-wght-normal.woff2'];

addEventListener('install', e => e.waitUntil(caches.open(BOX).then(b => b.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('pasur-') && k !== BOX).map(k => caches.delete(k)))).then(() => clients.claim())));

addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/admin')) return; // the server and the admin page never come from the copy
  const page = r.mode === 'navigate', key = page ? '/' : u.pathname; // a game link such as /KTRMB7 is the same page as /
  if (!page && !FILES.includes(key)) return;
  e.respondWith((async () => {
    const box = await caches.open(BOX), old = await box.match(key);
    if (old && key.startsWith('/fonts/')) return old;
    try { const n = await fetch(r); if (n.ok && !n.redirected && (!page || n.headers.get('Content-Type')?.startsWith('text/html'))) e.waitUntil(box.put(key, n.clone())); return n.ok || !old ? n : old } catch (x) { if (old) return old; throw x }
  })());
});
