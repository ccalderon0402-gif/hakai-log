/**
 * api.js
 * ---------------------------------------------------------------
 * Único punto de contacto con el backend (Google Apps Script).
 * Ninguna vista debe usar fetch() directamente: siempre a través
 * de la función `llamarBackend`. Esto permite, si el día de mañana
 * cambia el backend, tocar un solo archivo.
 *
 * Nota técnica: se usa Content-Type "text/plain" a propósito.
 * Apps Script no maneja bien el preflight OPTIONS que dispara
 * un Content-Type "application/json" real, así que evitamos el
 * preflight enviando el JSON como texto plano y parseándolo
 * manualmente en el backend (ver backend/Code.gs).
 * ---------------------------------------------------------------
 */

import { API_URL } from "./config.js";
import { obtenerToken } from "./state.js";

/**
 * Ejecuta una acción contra el backend.
 *
 * @param {string} accion - Nombre de la acción (ej: "registrarClase").
 * @param {object} datos - Payload específico de la acción.
 * @returns {Promise<any>} - El campo `data` de la respuesta si `ok` es true.
 * @throws {Error} - Si la respuesta indica `ok: false` o falla la red.
 */
export async function llamarBackend(accion, datos = {}) {
  const cuerpoSolicitud = {
    action: accion,
    token: obtenerToken(),
    payload: datos,
  };

  let respuestaHttp;
  try {
    respuestaHttp = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(cuerpoSolicitud),
    });
  } catch (errorDeRed) {
    throw new Error("No se pudo conectar con el servidor. Revisa tu conexión a internet.");
  }

  const respuestaJson = await respuestaHttp.json();

  if (!respuestaJson.ok) {
    throw new Error(respuestaJson.error || "Ocurrió un error inesperado en el servidor.");
  }

  return respuestaJson.data;
}
