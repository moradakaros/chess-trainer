/* مدرب الشطرنج - service worker
   الشبكة الأول دايمًا للصفحة نفسها، والكاش بس لما النت يقطع.
   كده أي تحديث جديد بيوصل على طول. */
var CACHE = 'chess-trainer-v1';
var SHELL = ['./', './index.html', './manifest.json',
             './icons/icon-192.png', './icons/icon-512.png',
             './icons/icon-maskable-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(SHELL); })
      .catch(function () {})
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  // الملفات الخارجية (chess.js والمحرك) تسيبها للشبكة زي ما هي
  if (url.origin !== self.location.origin) return;

  var isDoc = req.mode === 'navigate' ||
              url.pathname === '/' ||
              url.pathname.slice(-1) === '/' ||
              /\/index\.html$/.test(url.pathname);

  if (isDoc) {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {}));
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('./index.html') || caches.match('./');
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
