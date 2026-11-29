/* SGM Operations Control — service worker
   Only job: show the weekly alert notifications and open the app when tapped.
   It does not cache pages, so the app is always loaded fresh from the server.
   Must be uploaded next to the app's HTML file (same folder on the website). */

self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(event){ event.waitUntil(self.clients.claim()); });

self.addEventListener("push", function(event){
  var d = {};
  try { d = event.data ? event.data.json() : {}; }
  catch(e){ d = { body: event.data ? event.data.text() : "" }; }
  var title = d.title || "SGM Operations Control";
  event.waitUntil(self.registration.showNotification(title, {
    body: d.body || "",
    icon: "assets/img/icon-192.png",
    badge: "assets/img/icon-192.png",
    tag: d.tag || "sgm-alert",
    renotify: true,
    data: { url: d.url || "./#alerts" }
  }));
});

/* Tapping a notification opens the Sales dashboard (the site root, one level above SGM) with the SGM
   page inside: an open dashboard window comes to the front and is told which SGM page to show; otherwise
   the dashboard opens at <root>/#sgm-<page> (inside the installed "Sales BI" app when it is installed). */
function sgmPageOf(url){
  try { var h = new URL(url, self.registration.scope).hash.replace(/^#/, ""); return /^[a-z]+$/.test(h) ? h : "daily"; }
  catch(e){ return "alerts"; }
}
self.addEventListener("notificationclick", function(event){
  event.notification.close();
  var page = sgmPageOf((event.notification.data && event.notification.data.url) || "./#alerts");
  var dash = new URL("../", self.registration.scope);
  var target = dash.href + "#sgm-" + page;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function(list){
      for(var i = 0; i < list.length; i++){
        var c = list[i], u = new URL(c.url);
        var isDashboard = c.frameType !== "nested" && u.origin === dash.origin &&
                          (u.pathname === dash.pathname || u.pathname === dash.pathname + "index.html");
        if(isDashboard && "focus" in c){
          c.postMessage({ type: "viewx-open-sgm", view: page });
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
