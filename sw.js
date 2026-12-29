// Service Worker de Vision Board 2027 (v3.0)
// Gestiona el almacenamiento en caché sin conexión de forma tolerante a recursos opcionales.

const CACHE_NAME = "visionboard2027-v30";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./features.js",
  "./pro-enhancements.js",
  "./manifest.json",
  "./favicon.svg",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

// Evento de instalación: precarga los recursos esenciales sin abortar si falta un PNG opcional
self.addEventListener("install", evento => {
  evento.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(
        APP_SHELL.map(url => cache.add(url).catch(() => null))
      )
    )
  );
  self.skipWaiting();
});

// Evento de activación: elimina versiones antiguas del caché
self.addEventListener("activate", evento => {
  evento.waitUntil(
    caches.keys().then(claves =>
      Promise.all(
        claves
          .filter(clave => clave !== CACHE_NAME)
          .map(clave => caches.delete(clave))
      )
    )
  );
  self.clients.claim();
});

// Estrategia de red: primero caché local para recursos del mismo origen, con respaldo de red
self.addEventListener("fetch", evento => {
  if (evento.request.method !== "GET") return;
  const url = new URL(evento.request.url);
  if (url.origin !== self.location.origin) return;

  evento.respondWith(
    caches.match(evento.request).then(respuestaCache => {
      if (respuestaCache) return respuestaCache;
      return fetch(evento.request)
        .then(respuestaRed => {
          if (respuestaRed && respuestaRed.ok) {
            const copia = respuestaRed.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(evento.request, copia));
          }
          return respuestaRed;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});