const CACHE_NAME = "dapur-duo-v8";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./game.js",
  "./firebase.js",
  "./manifest.json",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/chef_blue.png",
  "./assets/chef_blue_down.png",
  "./assets/chef_blue_up.png",
  "./assets/chef_blue_left.png",
  "./assets/chef_blue_right.png",
  "./assets/chef_red.png",
  "./assets/chef_red_down.png",
  "./assets/chef_red_up.png",
  "./assets/chef_red_left.png",
  "./assets/chef_red_right.png",
  "./assets/cafe_backdrop.jpg",
  "./assets/floor_tile.png",
  "./assets/counter_wood.png",
  "./assets/station_crate.png",
  "./assets/station_delivery.png",
  "./assets/station_stove.png",
  "./assets/station_cutting.png",
  "./assets/bun.png",
  "./assets/patty_raw.png",
  "./assets/patty_cooked.png",
  "./assets/patty_burnt.png",
  "./assets/tomato_whole.png",
  "./assets/tomato_sliced.png",
  "./assets/lettuce_whole.png",
  "./assets/lettuce_sliced.png",
  "./assets/burger_bun_only.png",
  "./assets/burger_patty.png",
  "./assets/burger_lettuce.png",
  "./assets/burger_tomato.png",
  "./assets/burger_veggie.png",
  "./assets/burger_patty_lettuce.png",
  "./assets/burger_patty_tomato.png",
  "./assets/burger_complete.png",
  "./assets/trash_bin.png",
  "./assets/customer_1.png",
  "./assets/customer_2.png",
  "./assets/customer_3.png",
  "./assets/customer_4.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // Biarkan request Firebase & CDN lewat jaringan langsung
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((res) => {
        if (res && res.status === 200 && event.request.method === "GET") {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      });
    })
  );
});
