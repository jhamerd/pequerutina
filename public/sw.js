// Red primero; si no hay conexión, sirve lo último visto. No cachea Supabase ni /api.
const CACHE = "pequerutina-v5";
const SHELL = ["/hoy", "/dinamicas", "/rutina", "/avance", "/perfil"];

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname.endsWith(".mp4")) return;
  e.respondWith(fetch(e.request)
    .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; })
    .catch(() => caches.match(e.request).then((r) => r || Response.error())));
});

// Avisos: mostrar lo que llega y abrir la pantalla correspondiente al tocarlo.
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || "PequeRutina", { body: d.body || "", icon: "/icon-192.png", tag: d.tag, data: { url: d.url || "/hoy" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => "focus" in c);
    return open ? open.navigate(url).then((c) => c && c.focus()).catch(() => self.clients.openWindow(url)) : self.clients.openWindow(url);
  }));
});
