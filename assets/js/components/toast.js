/**
 * components/toast.js
 * ---------------------------------------------------------------
 * Notificaciones breves tipo "Clase guardada" o "No se pudo guardar
 * el pago". Cualquier vista puede llamar a mostrarToast(); el
 * componente se encarga de insertarlo, animarlo y quitarlo solo.
 * ---------------------------------------------------------------
 */

import { TOAST_DURATION_MS } from "../config.js";

const contenedorToasts = document.getElementById("app-toast-container");

/**
 * Muestra un mensaje toast temporal.
 * @param {string} mensaje - Texto a mostrar.
 * @param {"info"|"error"} tipo - Afecta el estilo (por defecto "info").
 */
export function mostrarToast(mensaje, tipo = "info") {
  const elementoToast = document.createElement("div");
  elementoToast.className = `toast toast--${tipo}`;
  elementoToast.textContent = mensaje;

  contenedorToasts.appendChild(elementoToast);

  setTimeout(() => {
    elementoToast.remove();
  }, TOAST_DURATION_MS);
}
