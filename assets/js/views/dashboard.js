/**
 * views/dashboard.js
 * ---------------------------------------------------------------
 * Pantalla principal tras el login. Muestra el estado del plan
 * actual, la última clase registrada, y los cuatro accesos
 * principales (Registrar clase, Historial, Pagos, Perfil).
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista, formatearFecha } from "../utils.js";
import { exigirSesionActiva } from "../auth.js";
import { obtenerUsuarioActual, esAdministrador } from "../state.js";
import { llamarBackend } from "../api.js";
import { mostrarToast } from "../components/toast.js";
import { ROUTES } from "../config.js";

export async function renderizarDashboard(contenedor) {
  if (!exigirSesionActiva()) return;

  cargarEstilosDeVista("dashboard");

  // Primero pintamos un estado de carga — la sensación de "app rápida"
  // viene de mostrar algo de inmediato, no de esperar a la red en blanco.
  contenedor.innerHTML = `
    <div class="view-padding stack">
      <p class="text-secondary">Cargando tu información...</p>
    </div>
  `;

  try {
    const datosDashboard = await llamarBackend("getDashboard");
    contenedor.innerHTML = construirHtmlDashboard(datosDashboard);
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <p class="text-secondary">No pudimos cargar tu dashboard.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
  }
}

/** Arma el HTML completo del dashboard a partir de los datos del backend. */
function construirHtmlDashboard(datos) {
  const usuario = obtenerUsuarioActual();

  return `
    <div class="view-padding stack">

      <header class="dashboard-view__bienvenida">
        <p class="text-secondary">Hola,</p>
        <h1>${usuario.nombre}</h1>
      </header>

      ${construirTarjetaDePlan(datos.plan)}
      ${construirTarjetaDeUltimaClase(datos.ultimaClase)}

      <div class="dashboard-view__grid-acciones">
        ${construirTarjetaDeAccion(ROUTES.REGISTRAR_CLASE, "Registrar clase")}
        ${construirTarjetaDeAccion(ROUTES.HISTORIAL, "Historial")}
        ${construirTarjetaDeAccion(ROUTES.PAGOS, "Pagos")}
        ${construirTarjetaDeAccion(ROUTES.PERFIL, "Perfil")}
      </div>

      ${esAdministrador() ? `
        <a href="#/${ROUTES.ADMIN_USUARIOS}" class="text-secondary dashboard-view__link-admin">
          Panel administrador →
        </a>
      ` : ""}

    </div>
  `;
}

/** Tarjeta con el estado del plan actual, o un estado vacío si no tiene ninguno. */
function construirTarjetaDePlan(plan) {
  if (!plan) {
    return `
      <div class="card dashboard-view__tarjeta-plan">
        <h2>Plan actual</h2>
        <p class="text-secondary">Todavía no tienes un plan activo.</p>
      </div>
    `;
  }

  return `
    <div class="card dashboard-view__tarjeta-plan">
      <h2>${plan.nombre_plan}</h2>
      <div class="dashboard-view__numero-grande">${plan.clases_disponibles}</div>
      <p class="text-secondary">clases disponibles</p>
      <p class="text-secondary dashboard-view__detalle-plan">
        ${plan.clases_utilizadas} de ${plan.clases_compradas} utilizadas
      </p>
    </div>
  `;
}

/** Tarjeta con la última clase registrada, o un estado vacío si no tiene ninguna. */
function construirTarjetaDeUltimaClase(ultimaClase) {
  if (!ultimaClase) {
    return `
      <div class="card">
        <h2>Última clase</h2>
        <p class="text-secondary">Aún no registras ninguna clase.</p>
      </div>
    `;
  }

  return `
    <div class="card">
      <h2>Última clase</h2>
      <p>${formatearFecha(ultimaClase.fecha)} · ${ultimaClase.tipo_entrenamiento}</p>
      <span class="badge">${ultimaClase.estado_animo}</span>
    </div>
  `;
}

/** Una de las cuatro tarjetas de acceso principal (link a otra ruta de la SPA). */
function construirTarjetaDeAccion(ruta, etiqueta) {
  return `
    <a href="#/${ruta}" class="card dashboard-view__tarjeta-accion">
      <span>${etiqueta}</span>
    </a>
  `;
}
