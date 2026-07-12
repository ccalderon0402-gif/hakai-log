/**
 * state.js
 * ---------------------------------------------------------------
 * Única fuente de verdad para el estado de sesión en el cliente.
 * Combina un caché en memoria (rápido, se pierde al recargar) con
 * localStorage (persiste entre recargas). Ningún otro archivo debe
 * leer/escribir localStorage directamente: todo pasa por acá.
 * ---------------------------------------------------------------
 */

import { STORAGE_KEYS } from "./config.js";

/** Caché en memoria — evita leer localStorage en cada render. */
let cacheUsuarioActual = null;
let cacheToken = null;

/**
 * Carga el estado de sesión guardado en localStorage hacia el
 * caché en memoria. Se llama una sola vez, al arrancar la app.
 */
export function inicializarEstadoDesdeStorage() {
  const usuarioGuardado = localStorage.getItem(STORAGE_KEYS.USER);
  const tokenGuardado = localStorage.getItem(STORAGE_KEYS.TOKEN);

  cacheUsuarioActual = usuarioGuardado ? JSON.parse(usuarioGuardado) : null;
  cacheToken = tokenGuardado || null;
}

/** Guarda la sesión (usuario + token) tanto en memoria como en localStorage. */
export function guardarSesion(usuario, token) {
  cacheUsuarioActual = usuario;
  cacheToken = token;

  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(usuario));
  localStorage.setItem(STORAGE_KEYS.TOKEN, token);
}

/** Elimina la sesión guardada (logout). */
export function limpiarSesion() {
  cacheUsuarioActual = null;
  cacheToken = null;

  localStorage.removeItem(STORAGE_KEYS.USER);
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
}

export function obtenerUsuarioActual() {
  return cacheUsuarioActual;
}

export function obtenerToken() {
  return cacheToken;
}

export function haySesionActiva() {
  return Boolean(cacheToken && cacheUsuarioActual);
}

export function esAdministrador() {
  return cacheUsuarioActual?.rol === "admin";
}
