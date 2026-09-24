/* Taski notification worker. Push payloads are validated by the server adapter. */
self.addEventListener("push", (event) => {
  if (!event.data) return;
  const data = event.data.json();
  event.waitUntil(self.registration.showNotification(data.title || "Taski", { body: data.body || "", icon: "/icon.svg", data: { url: data.url || "/" } }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => { const existing = windows.find((item) => item.url.includes(url)); return existing ? existing.focus() : clients.openWindow(url); }));
});
