/**
 * The game's service worker: the game works offline once loaded (docs/08).
 * Built as a second entry of the Vite build (`sw.js`, not hashed); the
 * offline plugin (vite-offline.ts) replaces `__PRECACHE__` and `__CACHE__`
 * with the files of this build and a name that changes with them.
 *
 * A new version waits until the page asks it to take over ("skip-waiting"),
 * so an open page never loses the files it was built with.
 */
export {};

declare const self: ServiceWorkerGlobalScope;
declare const __PRECACHE__: string[];
declare const __CACHE__: string;

const CACHE = __CACHE__;
const scoped = (path: string): string => new URL(path, self.registration.scope).href;

const precache = new Set(__PRECACHE__.map(scoped));

self.addEventListener("install", (event) => {
  // Only assets have versioned URLs. A cached index can still point to the
  // previous build even when the new worker has downloaded its own bundle.
  const assets = scoped("assets/");
  const files = [...precache].map(url => url.startsWith(assets) ? url : new Request(url, { cache: "reload" }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(files)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith("zeroemit-") && n !== CACHE).map((n) => caches.delete(n)))));
});

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") void self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(answer(request));
});

/** The game's page for any navigation, files from the cache, anything else from the network (kept for next time). */
async function answer(request: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  if (request.mode === "navigate") {
    const page = await cache.match(scoped("index.html"));
    if (page !== undefined) return page;
  }
  // Use the same URL-only request as install for our own static files.
  // Module and CSS requests can carry Origin on servers with Vary: Origin.
  const cached = await cache.match(precache.has(request.url) ? request.url : request, { ignoreSearch: request.mode === "navigate" });
  if (cached !== undefined) return cached;
  const response = await fetch(request);
  if (response.ok) void cache.put(request, response.clone());
  return response;
}
