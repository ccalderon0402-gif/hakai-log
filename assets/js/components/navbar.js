/**
 * components/navbar.js
 * ---------------------------------------------------------------
 * Navbar inferior tipo app. Se muestra solo si hay sesión activa
 * y resalta el item correspondiente a la ruta actual.
 *
 * Nota de alcance (Etapa 2): los ítems reales de navegación
 * (Dashboard, Historial, Pagos, Perfil) se completan recién en la
 * Etapa 4, cuando existan esas vistas. Por ahora el componente
 * queda funcional pero con una lista de items vacía a propósito.
 * ---------------------------------------------------------------
 */

import { obtenerRutaActual } from "../router.js";
import { haySesionActiva } from "../state.js";
import { ROUTES } from "../config.js";

const elementoNavbar = document.getElementById("app-navbar");

/**
 * Lista de items de la navbar. Los íconos son SVG inline mínimos
 * (stroke, sin relleno) para no depender de un set de íconos externo
 * todavía — si más adelante se define una librería de íconos propia,
 * solo se reemplaza el valor de `icono` acá.
 */
const itemsDeNavegacion = [
  {
    ruta: ROUTES.DASHBOARD,
    etiqueta: "Inicio",
    icono: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>`,
  },
  {
    ruta: ROUTES.HISTORIAL,
    etiqueta: "Historial",
    icono: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>`,
  },
  {
    ruta: ROUTES.PAGOS,
    etiqueta: "Pagos",
    icono: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>`,
  },
  {
    ruta: ROUTES.PERFIL,
    etiqueta: "Perfil",
    icono: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>`,
  },
];

/** Vuelve a pintar la navbar según el estado de sesión y la ruta actual. */
export function actualizarNavbar() {
  if (!haySesionActiva()) {
    elementoNavbar.hidden = true;
    return;
  }

  elementoNavbar.hidden = false;

  const rutaActual = obtenerRutaActual();

  elementoNavbar.innerHTML = itemsDeNavegacion
    .map((item) => {
      const estaActivo = rutaActual === item.ruta;
      return `
        <a href="#/${item.ruta}" class="app-navbar__item ${estaActivo ? "app-navbar__item--active" : ""}">
          <span class="app-navbar__icon">${item.icono}</span>
          <span>${item.etiqueta}</span>
        </a>
      `;
    })
    .join("");
}

/** Debe llamarse una vez en app.js para mantener la navbar sincronizada con la ruta. */
export function observarCambiosDeRutaParaNavbar() {
  window.addEventListener("hashchange", actualizarNavbar);
}
