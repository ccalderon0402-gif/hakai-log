/**
 * app.js
 * ---------------------------------------------------------------
 * Punto de arranque de Hakai Log. Se encarga de:
 *   1. Restaurar la sesión guardada (si existe).
 *   2. Registrar todas las rutas de la SPA.
 *   3. Inicializar el router y la navbar.
 *
 * Este archivo NO contiene lógica de negocio ni de UI: solo
 * conecta los módulos entre sí. Cada pieza real vive en su propio
 * archivo (router.js, auth.js, views/*.js, etc.)
 * ---------------------------------------------------------------
 */

import { ROUTES } from "./config.js";
import { inicializarEstadoDesdeStorage } from "./state.js";
import { registrarRuta, inicializarRouter, navegarA } from "./router.js";
import { observarCambiosDeRutaParaNavbar, actualizarNavbar } from "./components/navbar.js";
import { renderizarLogin } from "./views/login.js";
import { renderizarDashboard } from "./views/dashboard.js";
import { renderizarRegistrarClase } from "./views/registrar-clase.js";
import { renderizarHistorial } from "./views/historial.js";
import { renderizarPagos } from "./views/pagos.js";
import { renderizarPerfil } from "./views/perfil.js";
import { renderizarEstadisticas } from "./views/estadisticas.js";
import { renderizarAdminUsuarios } from "./views/admin/usuarios.js";
import { renderizarAdminPagos } from "./views/admin/pagos.js";
import { renderizarAdminEstadisticas } from "./views/admin/estadisticas.js";

/**
 * Registra todas las rutas de la aplicación. Cada una apunta a su
 * vista real — el roadmap completo (Etapas 2 a 10) ya está
 * implementado al momento de este archivo.
 */
function registrarTodasLasRutas() {
  registrarRuta(ROUTES.LOGIN, renderizarLogin); // Etapa 3 — implementada
  registrarRuta(ROUTES.DASHBOARD, renderizarDashboard); // Etapa 4 — implementada
  registrarRuta(ROUTES.REGISTRAR_CLASE, renderizarRegistrarClase); // Etapa 5 — implementada
  registrarRuta(ROUTES.HISTORIAL, renderizarHistorial); // Etapa 6 — implementada
  registrarRuta(ROUTES.PAGOS, renderizarPagos); // Etapa 7 — implementada
  registrarRuta(ROUTES.PERFIL, renderizarPerfil); // Etapa 8 — implementada
  registrarRuta(ROUTES.ESTADISTICAS, renderizarEstadisticas); // Etapa 9 — implementada
  registrarRuta(ROUTES.ADMIN_USUARIOS, renderizarAdminUsuarios); // Etapa 10 — implementada
  registrarRuta(ROUTES.ADMIN_PAGOS, renderizarAdminPagos); // Etapa 10 — implementada
  registrarRuta(ROUTES.ADMIN_ESTADISTICAS, renderizarAdminEstadisticas); // Etapa 10 — implementada
}

/** Si la app se abre sin ningún hash en la URL, se define una ruta inicial. */
function establecerRutaInicialSiNoHayHash() {
  if (!window.location.hash) {
    navegarA(ROUTES.LOGIN);
  }
}

function iniciarAplicacion() {
  inicializarEstadoDesdeStorage();
  registrarTodasLasRutas();
  establecerRutaInicialSiNoHayHash();
  inicializarRouter();

  observarCambiosDeRutaParaNavbar();
  actualizarNavbar();

  registrarServiceWorkerSiEstaDisponible();
}

/**
 * Registra el service worker (Etapa 11 — PWA). Se hace al final,
 * después de que la app ya está funcionando, para no retrasar el
 * primer render por esto. Si el navegador no soporta service
 * workers (o falla el registro), la app sigue funcionando normal,
 * simplemente sin las ventajas de cache offline.
 */
function registrarServiceWorkerSiEstaDisponible() {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("[PWA] No se pudo registrar el service worker:", error);
    });
  });
}

// Arranque de la app una vez que el DOM está listo.
document.addEventListener("DOMContentLoaded", iniciarAplicacion);
