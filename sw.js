// The app's offline copy: a service worker (DESIGN.md, "Installed app"). From the
// GP-200 & GP-50 Patch Manager, made smaller.
//
// tools/make-site.js fills in CACHE and FILES: the cache is named after the
// publish's folder, v/<stamp>/, and FILES lists the page, the manifest, the icons
// and every file in that folder. Here, in the repo, FILES is empty and the worker
// only removes copies of ours (src/ui/offline.js doesn't even register it).
//
// - Install: every file is fetched past the browser's own copies, and kept only as
//   a whole set of one publish.
// - A file in a publish's folder: the stored copy, else the network. Such a folder
//   never changes, so the copy may be any publish's of ours: a page keeps getting
//   its own files, the converter too, with a newer or older worker in charge.
// - The page: from the network, or the stored copy if there's no answer in
//   PAGE_WAIT_MS. The manifest and icons: the stored copy only if the network fails.
//   Their names stay the same, so an old copy must not win while online.
// - No skipWaiting: an open window keeps its files until it closes, so an update
//   never changes anything in the middle of a load.

const CACHE = "ir-nam-manager-unstamped";
const FILES = [];
const PREFIX = "ir-nam-manager-"; // other apps share this site: only our own copies are ever deleted
const PAGE_WAIT_MS = 1500; // the Patch Manager's, measured on GitHub Pages: an answer takes 0.1 to 0.6 s
const VERSIONS = new URL("v/", self.location).pathname;
let lastPage = null;

async function store() {
  const cache = await caches.open(CACHE);
  try {
    await cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })));
    // Just after a publish the site can still hand out the page before it, whose files aren't in this set.
    const page = await (await cache.match("index.html")).text();
    if (!page.includes(`"v/${CACHE.slice(PREFIX.length)}/`)) throw new Error("The page is from another version.");
  } catch (e) {
    await caches.delete(CACHE);
    throw e; // not installed; the browser tries again at the next visit
  }
}

self.addEventListener("install", (event) => {
  if (FILES.length) event.waitUntil(store());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && (k !== CACHE || !FILES.length)) await caches.delete(k);
    // The first visit's page too: from now on it needs no server.
    if (FILES.length) await self.clients.claim();
  })());
});

async function answerPage(req) {
  const url = new URL(req.url);
  if (url.pathname.endsWith("/")) url.pathname += "index.html";
  const copy = await (await caches.open(CACHE)).match(url.origin + url.pathname);
  const network = fetch(req);
  if (!copy) return network.catch(() => Response.error());
  const started = performance.now();
  const { how, res } = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ how: "slow" }), PAGE_WAIT_MS);
    network.then((r) => { clearTimeout(timer); resolve({ how: "network", res: r }); },
      () => { clearTimeout(timer); resolve({ how: "failed" }); });
  });
  lastPage = { how, ms: Math.round(performance.now() - started) };
  return res ?? copy;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (!FILES.length || req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate") event.respondWith(answerPage(req));
  else if (url.pathname.startsWith(VERSIONS)) event.respondWith(caches.match(req).then((hit) => hit ?? fetch(req)));
  else event.respondWith(fetch(req).catch(async () => (await (await caches.open(CACHE)).match(req)) ?? Response.error()));
});

/** The page asks what's stored and how it was answered, for the log. */
self.addEventListener("message", (event) => {
  if (event.data?.type !== "info") return;
  event.waitUntil((async () => {
    const stored = FILES.length ? (await (await caches.open(CACHE)).keys()).length : 0;
    event.source?.postMessage({ type: "info", cache: CACHE, files: FILES.length, stored, page: lastPage });
    lastPage = null;
  })());
});
