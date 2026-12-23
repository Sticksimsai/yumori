// Shows alerts for new episodes. It never touches page loading or keeps copies of anything.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* a bare ping */ }
  e.waitUntil(self.registration.showNotification(d.title || "New episode on Yumori", { body: d.body || "", icon: d.icon || "/brand/icon-192.png", badge: "/brand/icon-192.png", image: d.image, tag: d.tag, data: { url: d.url } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const path = String(e.notification.data?.url || "/alerts"), to = new URL(/^\/(?!\/)/.test(path) ? path : "/alerts", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((all) => { const c = all[0]; return c ? c.focus().then(() => c.navigate(to)).catch(() => self.clients.openWindow(to)) : self.clients.openWindow(to); }));
});
