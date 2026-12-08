/* ==========================================================================
   SehLabor Service Worker — Offline-Fähigkeit für Schul-iPads & Klassenraum
   ========================================================================== */
const CACHE_NAME = "sehlabor-v-de50";

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/css/styles.css?v=de50",
  "/js/data.js?v=de50",
  "/js/gamification.js?v=de50",
  "/js/eye3d.js?v=de50",
  "/js/anatomy.js?v=de50",
  "/js/labs.js?v=de50",
  "/js/experiments.js?v=de50",
  "/js/quiz.js?v=de50",
  "/js/escaperoom.js?v=de50",
  "/js/lobby.js?v=de50",
  "/js/finaltest.js?v=de50",
  "/js/jumpnrun.js?v=de50",
  "/js/minigames.js?v=de50",
  "/js/easteregg.js?v=de50",
  "/js/media.js?v=de50",
  "/js/speech.js?v=de50",
  "/js/ear.js?v=de50",
  "/js/flashcards.js?v=de50",
  "/js/app.js?v=de50",
  "/manifest.webmanifest",
  "/images/pwa-icon.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        CORE_ASSETS.map(function (url) {
          return cache.add(url).catch(function () {
            return null;
          });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k.indexOf("sehlabor-v-") === 0 && k !== CACHE_NAME) {
            return caches.delete(k);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/api/") === 0) return;

  const isNav =
    req.mode === "navigate" ||
    url.pathname === "/" ||
    /\/v[2-6]\/?$/.test(url.pathname) ||
    /\.html$/i.test(url.pathname);

  if (isNav) {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(function (c) {
              c.put(req, copy);
            });
          }
          return res;
        })
        .catch(function () {
          return caches.match(req).then(function (cached) {
            return cached || caches.match("/index.html") || caches.match("/");
          });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) {
      const netFetch = fetch(req)
        .then(function (res) {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(function (c) {
              c.put(req, copy);
            });
          }
          return res;
        })
        .catch(function () {
          return cached;
        });

      return cached || netFetch;
    })
  );
});
