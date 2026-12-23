/* Varsity service worker: lets the app open from the home screen, and offline.
   The page is always fetched fresh when there is a connection, so updates show up right away;
   the saved copy is only used offline. League data from Supabase is never cached. */
const CACHE='varsity-v1250';
const RUNTIME = 'varsity-data';   // NOT versioned: schedules, stats, overalls, section data and images stay cached across app updates; they are re-checked on the network each time they are used, so changes still show up
const CORE = ['./', 'vendor/supabase.min.js', 'manifest.webmanifest', 'logo.png'];   // the app cannot open offline without these: install fails if one is missing
const OPTIONAL = ['basketball.html', 'bh.js', 'vendor/three-bh.min.js', 'logos.js', 'usmap.js', 'secmap.js', 'flyover.js', 'games.js', 'ovr.js', 'jerseys.js', 'fonts.css', 'art/jersey-fb.webp', 'art/jersey-bb.webp', 'cardfonts.css', 'icons/icon-192-v2.png', 'icons/icon-512-v2.png', 'icons/apple-touch-icon-v2.png'];   // one failing here does not stop the install. stats.js (1 MB) is cached the first time it is used, not at install
const put = (cn, req, r) => { const copy = r.clone(); caches.open(cn).then(c => c.put(req, copy)).catch(() => {}); };
self.addEventListener('install', e => {
  const get = (c, u) => c.add(new Request(u, { cache: 'reload' }));   // always from the network, never the browser's HTTP cache
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => get(c, u))).then(() => Promise.allSettled(OPTIONAL.map(u => get(c, u))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== RUNTIME).map(k => caches.delete(k)))).then(() => self.clients.claim()));   // only old shell versions go; the data cache stays
});
const saved = req => caches.open(RUNTIME).then(c => c.match(req)).then(h => h || caches.match(req));   // the newest runtime copy wins over the install-time copy
const inShell = url => { const p = url.pathname.replace(/^.*\//, ''); return CORE.concat(OPTIONAL).some(u => u.split('/').pop() === p); };
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  const same = url.origin === self.location.origin;
  if (!same) return;                                            // v314: other sites (CDN backups, Supabase) go straight to the network; an opaque cached copy of the login library could stay broken for good
  if (same && /\.mp4$/.test(url.pathname)) return;                // sponsor video: straight to the network (range requests can't be cached)                                     // Supabase and everything else: straight to the network
  if (/\/data\/(players|wrapped)\//.test(url.pathname)) return;     // Season Wrapped's per-game files (up to 10 MB): straight to the network, never stored on the phone
  if (/\/tools\//.test(url.pathname)) return;                    // v458: prototypes under tools/ (Hoops Battle) go straight to the network and never touch the app's cached pages
  if (req.mode === 'navigate' || (same && /\/(index|basketball)\.html$/.test(url.pathname))) {
    const key = /basketball\.html$|\/wrapped\//.test(url.pathname) ? (/\/wrapped\//.test(url.pathname) ? 'wrapped/index.html' : req) : './';   // Wrapped is a page inside the app: it must never replace the saved home page
          // football lives at ./ ; basketball keeps its own copy
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { put(CACHE, key, r); return r; })
      .catch(() => caches.match(key).then(h => h || (/\/wrapped\//.test(url.pathname) ? Response.error() : caches.match('./')))));
    return;
  }
  if (same && /\/((games|stats|ovr)\.js|config\.json)$/.test(url.pathname)) {   // schedule and stats data: always try the network first so new games and stats show up right away
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) put(RUNTIME, req, r); return r; }).catch(() => saved(req)));
    return;
  }
  if (same && /\/(data\/sections|api\/v1|ovr)\//.test(url.pathname)) {   // v481: other sections' schedules and scores: network first, keep the last good copy for offline
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) put(RUNTIME, req, r); return r; }).catch(() => saved(req).then(h => h || new Response('{}', { status: 503 }))));
    return;
  }
  // everything else (shell files, images, fonts): the saved copy is used straight away; images and other runtime files are also re-checked in the background so a changed file shows next time
  e.respondWith(saved(req).then(hit => {
    if (hit) { if (!inShell(url)) fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok) put(RUNTIME, req, r); }).catch(() => {}); return hit; }
    return fetch(req).then(r => { if (r.ok) put(RUNTIME, req, r); return r; });
  }));
});
// v294: tapping a Varsity notification opens (or focuses) the app. v320: the right sport, and a #link (e.g. #groups) when the alert has one.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const nd = e.notification.data || {}, ai = /^a\d$/.test(e.action || '') ? +e.action.slice(1) : -1;
  const want = new URL((ai >= 0 && nd.urls && nd.urls[ai]) || nd.url || './', self.registration.scope).href;
  const page = u => { const p = u.split('#')[0]; return /basketball\.html$/.test(p) ? 'bb' : 'fb'; };
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (page(c.url) === page(want) && 'focus' in c) { if (want.includes('#') && 'navigate' in c) c.navigate(want).catch(() => {}); return c.focus(); }
    return self.clients.openWindow ? self.clients.openWindow(want) : null;
  }));
});
// v311/v320: closed-app push. tools/push/send.mjs sends {title, body, url, tag}. Every push must show a notification (iOS withdraws permission for silent ones).
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  // v1030: school logo as the icon (Android/desktop; iPhone always shows the app icon), white V badge for the status bar, up to 2 buttons that open the alert's page
  const acts = Array.isArray(d.actions) ? d.actions.slice(0, 2).map((a, i) => ({ action: 'a' + i, title: String(a.t || a.title || '').slice(0, 24) })) : [];
  e.waitUntil(self.registration.showNotification(d.title || 'Varsity', { body: d.body || '', tag: d.tag || 'varsity', icon: d.icon || 'icons/icon-192-v2.png', badge: 'icons/badge-96.png',
    image: d.image || undefined, actions: acts, timestamp: d.ts || Date.now(), renotify: !!d.loud, requireInteraction: !!d.loud, vibrate: d.loud ? [120, 60, 120, 60, 240] : [80],
    data: { url: d.url || './', urls: Array.isArray(d.actions) ? d.actions.map(a => a.url || d.url || './') : [] } }));
});
