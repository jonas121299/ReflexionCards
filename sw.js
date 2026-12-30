const CACHE_NAME = "impulskarten-shell-v35";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=35",
  "./cards.js?v=35",
  "./js/config.js?v=35",
  "./js/audio.js?v=35",
  "./js/store.js?v=35",
  "./js/sync.js?v=35",
  "./js/swipe.js?v=35",
  "./js/ui.js?v=35",
  "./js/main.js?v=35",
  "./manifest.webmanifest",
  "./icons/icon.svg?v=35",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png?v=35"
];

const NAV_TIMEOUT_MS = 2500;

function fetchWithTimeout(request, timeoutMs) {
  if (typeof AbortController !== "function") {
    return fetch(request, { cache: "no-cache" });
  }
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { cache: "no-cache", signal: controller.signal }).finally(() => {
    clearTimeout(timerId);
  });
}

function isVersionedStaticAsset(url) {
  return (
    url.searchParams.has("v") ||
    url.pathname.includes("/icons/") ||
    url.pathname.endsWith("/manifest.webmanifest") ||
    url.pathname === "/manifest.webmanifest"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isGoogleFont =
    url.origin === "https://fonts.googleapis.com" ||
    url.origin === "https://fonts.gstatic.com";

  if (isGoogleFont) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && (response.ok || response.type === "opaque")) {
              const clone = response.clone();
              event.waitUntil(
                caches
                  .open(CACHE_NAME)
                  .then((cache) => cache.put(request, clone))
                  .catch(() => {})
              );
            }
            return response;
          })
          .catch(() => Response.error());
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (isVersionedStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const clone = response.clone();
              event.waitUntil(
                caches
                  .open(CACHE_NAME)
                  .then((cache) => cache.put(request, clone))
                  .catch(() => {})
              );
            }
            return response;
          })
          .catch(() => Response.error());
      })
    );
    return;
  }

  // Network-first with timeout for navigations / HTML and unversioned same-origin resources
  event.respondWith(
    fetchWithTimeout(request, NAV_TIMEOUT_MS)
      .then((response) => {
        if (response && response.ok) {
          const clone = response.clone();
          event.waitUntil(
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, clone))
              .catch(() => {})
          );
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          if (request.mode === "navigate") {
            return caches
              .match("./index.html")
              .then((fallback) => fallback || Response.error());
          }
          return Response.error();
        })
      )
  );
});
