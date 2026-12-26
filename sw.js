/* Morfana beta — offline cache. Bump VERSION after every change so phones pick it up. */
var VERSION = "morfana-beta-15";
var FILES = [
"./",
"beta.html",
"marks.html",
"manifest.webmanifest",
"css/beta.css",
"js/palettes.js",
"js/cat-icons.js",
"icons.html",
"js/marks.js",
"js/beta-data.js",
"js/beta.js",
"js/beta-client.js",
"js/beta-master.js",
"js/beta-more.js",
"css/beta-tryon.css",
"js/beta-designs.js",
"js/beta-tryon.js",
"js/beta-keep.js",
"js/vendor/three.min.js",
"js/avatar/catalog.js",
"js/avatar/engine.js",
"js/avatar/film.js",
"js/avatar/clothes.js",
"js/avatar/flash.js",
"js/avatar/hair.js",
"js/avatar/materials.js",
"js/avatar/model.js",
"js/avatar/photo.js",
"js/avatar/screen.js",
"js/avatar/sizes.js",
"js/avatar/store.js",
"js/avatar/tattoo.js",
"avatar/avatar.json",
"avatar/avatar.bin",
"avatar/look/afro.webp",
"avatar/look/bald.webp",
"avatar/look/bob.webp",
"avatar/look/bun_high.webp",
"avatar/look/bun_low.webp",
"avatar/look/buzz.webp",
"avatar/look/crop.webp",
"avatar/look/curls_long.webp",
"avatar/look/curls_short.webp",
"avatar/look/female.webp",
"avatar/look/lob.webp",
"avatar/look/long_straight.webp",
"avatar/look/long_waves.webp",
"avatar/look/male.webp",
"avatar/look/neutral.webp",
"avatar/look/pixie.webp",
"avatar/look/ponytail.webp",
"avatar/look/quiff.webp",
"avatar/look/side_part.webp",
"avatar/look/slick.webp",
"fonts/nunito-700.woff2",
"fonts/nunito-800.woff2",
"fonts/nunito-sans-400.woff2",
"fonts/nunito-sans-500.woff2",
"fonts/nunito-sans-600.woff2",
"fonts/nunito-sans-700.woff2",
"icons/apple-touch-icon.png",
"icons/icon-192.png",
"icons/icon-512.png",
"media/face-1.jpg",
"media/face-2.jpg",
"media/face-4.jpg",
"media/face-5.jpg",
"media/face-6.jpg",
"media/face-7.jpg",
"media/face-8.jpg",
"media/hair-color.jpg",
"media/hair-portrait.jpg",
"media/hair-red.jpg",
"media/hair-salon.jpg",
"media/hair-waves.jpg",
"media/makeup-face.jpg",
"media/nails-after.jpg",
"media/nails-before.jpg",
"media/nails-chrome.jpg",
"media/nails-detail.jpg",
"media/nails-french.jpg",
"media/nails-hands.jpg",
"media/nails-red.jpg",
"media/nails-soft.jpg",
"media/portrait-woman.jpg",
"media/tattoo-arm.jpg",
"media/tattoo-back.jpg",
"media/tattoo-black.jpg",
"media/tattoo-flower.jpg"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* network first for pages, scripts and the avatar model (fresh after a push), cache first for images and fonts.
   Hairstyles are not in FILES (8 MB together): each one is kept for offline use once it has been worn. */
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  var fresh = /\.(html|js|css|webmanifest|json|bin)$/.test(url.pathname) || url.pathname.endsWith("/");
  if (fresh) {
    /* always revalidate pages, scripts and styles, so a new push shows up on the next launch */
    e.respondWith(fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" }).then(function (r) {
      var copy = r.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copy); }); return r;
    }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
  } else {
    e.respondWith(caches.match(e.request).then(function (hit) { return hit || fetch(e.request); }));
  }
});
