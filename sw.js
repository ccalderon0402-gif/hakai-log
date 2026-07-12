/**
 * sw.js — Service Worker de Hakai Log
 * =================================================================
 * Estrategia:
 *   - App shell (HTML/CSS/JS propios): cache-first — se sirven
 *     instantáneo desde cache, y se actualizan en segundo plano.
 *   - Llamadas al backend (POST a Apps Script, otro dominio) y
 *     cualquier request que no sea GET: SIEMPRE van directo a la
 *     red, nunca se cachean — los datos del alumno tienen que ser
 *     frescos siempre, nunca servidos desde cache.
 *
 * Subir de versión: cuando se actualicen archivos del app shell,
 * cambiar NOMBRE_CACHE (ej. "hakai-log-v2") para que el navegador
 * descarte la cache vieja y guarde la nueva — si no, los usuarios
 * seguirían viendo la versión anterior indefinidamente.
 * =================================================================
 */

const NOMBRE_CACHE = "hakai-log-v1";

const ARCHIVOS_DEL_APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/css/reset.css",
  "./assets/css/variables.css",
  "./assets/css/base.css",
  "./assets/css/components.css",
  "./assets/css/navigation.css",
  "./assets/css/breakpoints.css",
  "./assets/js/app.js",
  "./assets/js/router.js",
  "./assets/js/config.js",
  "./assets/js/api.js",
  "./assets/js/auth.js",
  "./assets/js/state.js",
  "./assets/js/utils.js",
];

self.addEventListener("install", function (evento) {
  evento.waitUntil(
    caches.open(NOMBRE_CACHE).then(function (cache) {
      return cache.addAll(ARCHIVOS_DEL_APP_SHELL);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (evento) {
  evento.waitUntil(
    caches.keys().then(function (nombresDeCacheExistentes) {
      return Promise.all(
        nombresDeCacheExistentes
          .filter(function (nombre) { return nombre !== NOMBRE_CACHE; })
          .map(function (nombre) { return caches.delete(nombre); })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (evento) {
  const peticion = evento.request;
  const esDelMismoOrigen = new URL(peticion.url).origin === self.location.origin;

  // Las llamadas al backend (POST, otro dominio) nunca pasan por acá:
  // siempre van directo a la red.
  if (peticion.method !== "GET" || !esDelMismoOrigen) {
    return;
  }

  evento.respondWith(
    caches.match(peticion).then(function (respuestaEnCache) {
      if (respuestaEnCache) return respuestaEnCache;

      return fetch(peticion).then(function (respuestaDeRed) {
        const copiaParaGuardarEnCache = respuestaDeRed.clone();
        caches.open(NOMBRE_CACHE).then(function (cache) {
          cache.put(peticion, copiaParaGuardarEnCache);
        });
        return respuestaDeRed;
      });
    })
  );
});
