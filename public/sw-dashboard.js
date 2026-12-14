/* Service worker ringan untuk PWA Dashboard Admin KartuBisnisKu. */
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Jangan cache API admin/user: selalu ambil data terbaru dari server.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/dashboard/api/")) {
    event.respondWith(fetch(request));
    return;
  }

  // Network-first untuk dokumen dan aset lain.
  event.respondWith(
    fetch(request)
      .then((response) => response)
      .catch(() => caches.match(request)),
  );
});
