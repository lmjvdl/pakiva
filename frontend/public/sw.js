/* HomePlus service worker: offline shell, runtime caching and a user-controlled update flow. */
const VERSION = "v1";
const STATIC_CACHE = `homeplus-static-${VERSION}`;
const IMAGE_CACHE = `homeplus-images-${VERSION}`;
const PAGE_CACHE = `homeplus-pages-${VERSION}`;
const ALL_CACHES = [STATIC_CACHE, IMAGE_CACHE, PAGE_CACHE];

const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/brand/logo-256.png", "/icons/icon-192.png"];
const NAVIGATION_TIMEOUT_MS = 4000;
const MAX_IMAGES = 150;
const MAX_PAGES = 40;

/** Personal, transactional or admin areas: always straight to the network, never stored. */
const PRIVATE_PREFIXES = [
  "/api", "/bff", "/bff-admin", "/session", "/admin", "/admin-session",
  "/cart", "/checkout", "/payment", "/profile", "/orders", "/tickets", "/login",
];
const isPrivate = (pathname) =>
  PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => !ALL_CACHES.includes(name)).map((name) => caches.delete(name)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

async function trim(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - maxEntries)).map((key) => cache.delete(key)));
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const refresh = fetch(request)
    .then((response) => {
      if (response.ok) {
        cache.put(request, response.clone()).then(() => trim(cacheName, maxEntries));
      }
      return response;
    })
    .catch(() => hit ?? Response.error());
  return hit ?? refresh;
}

async function networkFirstPage(event) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const preload = await event.preloadResponse;
    const network = preload ?? (await fetchWithTimeout(event.request));
    if (network.ok) {
      cache.put(event.request, network.clone()).then(() => trim(PAGE_CACHE, MAX_PAGES));
    }
    return network;
  } catch {
    return (await cache.match(event.request)) ?? (await caches.match(OFFLINE_URL)) ?? Response.error();
  }
}

async function networkOnlyPage(request) {
  try {
    return await fetch(request);
  } catch {
    return (await caches.match(OFFLINE_URL)) ?? Response.error();
  }
}

function fetchWithTimeout(request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NAVIGATION_TIMEOUT_MS);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(isPrivate(url.pathname) ? networkOnlyPage(request) : networkFirstPage(event));
  } else if (isPrivate(url.pathname)) {
    return;
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
  } else if (request.destination === "image" || url.pathname.startsWith("/_next/image") || url.pathname.startsWith("/media/")) {
    event.respondWith(staleWhileRevalidate(request, IMAGE_CACHE, MAX_IMAGES));
  }
});
