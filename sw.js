/* ==========================================================================
   SehLabor Service Worker — Offline-Fähigkeit für Schul-iPads & Klassenraum
   ========================================================================== */
const CACHE_NAME = "sehlabor-v-de51";

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/v2.html",
  "/v3.html",
  "/v4.html",
  "/v5.html",
  "/v6.html",
  "/datenschutz.html",
  "/css/styles.css?v=de51",
  "/css/theme-gta6.css?v=de51",
  "/css/theme-fallout.css?v=de51",
  "/css/theme-kpop.css?v=de51",
  "/css/theme-minecraft.css?v=de51",
  "/css/theme-nightcare.css?v=de51",
  "/js/data.js?v=de51",
  "/js/gamification.js?v=de51",
  "/js/eye3d.js?v=de51",
  "/js/anatomy.js?v=de51",
  "/js/labs.js?v=de51",
  "/js/experiments.js?v=de51",
  "/js/quiz.js?v=de51",
  "/js/escaperoom.js?v=de51",
  "/js/lobby.js?v=de51",
  "/js/finaltest.js?v=de51",
  "/js/jumpnrun.js?v=de51",
  "/js/minigames.js?v=de51",
  "/js/easteregg.js?v=de51",
  "/js/media.js?v=de51",
  "/js/speech.js?v=de51",
  "/js/ear.js?v=de51",
  "/js/flashcards.js?v=de51",
  "/js/app.js?v=de51",
  "/js/privacy.js?v=de51",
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
            if (cached) return cached;
            const editionMatch = url.pathname.match(/\/(v[2-6])(?:\/|\.html)?$/i);
            if (editionMatch) {
              return caches.match("/" + editionMatch[1].toLowerCase() + ".html").then(function (ed) {
                return ed || caches.match("/index.html") || caches.match("/");
              });
            }
            if (/datenschutz/i.test(url.pathname)) {
              return caches.match("/datenschutz.html").then(function (ds) {
                return ds || caches.match("/index.html") || caches.match("/");
              });
            }
            return caches.match("/index.html") || caches.match("/");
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
