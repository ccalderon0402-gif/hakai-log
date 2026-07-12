/**
 * components/navbar.js
 * ---------------------------------------------------------------
 * Navbar inferior tipo app nativa. Se muestra solo si hay sesión
 * activa y resalta el item correspondiente a la ruta actual.
 * Sprint 2.1: íconos centralizados en icons.js (mismo estilo en
 * toda la app), mejor distribución y feedback al cambiar de pantalla.
 * ---------------------------------------------------------------
 */

import { obtenerRutaActual } from "../router.js";
import { haySesionActiva } from "../state.js";
import { ROUTES } from "../config.js";
import { ICONOS } from "../icons.js";

const elementoNavbar = document.getElementById("app-navbar");

const itemsDeNavegacion = [
  { ruta: ROUTES.DASHBOARD, etiqueta: "Inicio", icono: ICONOS.inicio },
  { ruta: ROUTES.HISTORIAL, etiqueta: "Historial", icono: ICONOS.historial },
  { ruta: ROUTES.PAGOS, etiqueta: "Pagos", icono: ICONOS.pagos },
  { ruta: ROUTES.PERFIL, etiqueta: "Perfil", icono: ICONOS.perfil },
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
          <span class="app-navbar__icono-contenedor">
            <span class="app-navbar__icon">${item.icono(23)}</span>
          </span>
          <span class="app-navbar__etiqueta">${item.etiqueta}</span>
        </a>
      `;
    })
    .join("");
}

/** Debe llamarse una vez en app.js para mantener la navbar sincronizada con la ruta. */
export function observarCambiosDeRutaParaNavbar() {
  window.addEventListener("hashchange", actualizarNavbar);
}
