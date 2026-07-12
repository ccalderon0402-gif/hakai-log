/**
 * views/dashboard.js
 * ---------------------------------------------------------------
 * Centro de la aplicación. Sprint 2.1: la tarjeta superior pasa a
 * ser el elemento visual más importante — concentra saludo, fecha,
 * mensaje motivacional, la última sesión entrenada y el plan
 * activo en una sola pieza jerárquica, en vez de tres tarjetas
 * sueltas compitiendo por atención.
 *
 * Nota de alcance: Hakai Log no tiene función de AGENDAR clases
 * futuras (solo se registran clases ya entrenadas), así que no
 * existe un dato real de "próxima clase". En su lugar, la tarjeta
 * destaca la última sesión — el dato real y motivador que sí
 * tenemos — sin inventar información ni agregar backend nuevo.
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista, formatearFecha } from "../utils.js";
import { exigirSesionActiva } from "../auth.js";
import { obtenerUsuarioActual, esAdministrador } from "../state.js";
import { llamarBackend } from "../api.js";
import { mostrarToast } from "../components/toast.js";
import { ROUTES } from "../config.js";
import { ICONOS } from "../icons.js";

export async function renderizarDashboard(contenedor) {
  if (!exigirSesionActiva()) return;

  cargarEstilosDeVista("dashboard");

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

function construirHtmlDashboard(datos) {
  const usuario = obtenerUsuarioActual();

  return `
    <div class="view-padding stack dashboard-view">

      ${construirTarjetaPrincipal(usuario, datos)}

      <div class="dashboard-view__seccion">
        <h2 class="dashboard-view__titulo-seccion">Accesos rápidos</h2>
        <div class="dashboard-view__grid-acciones">
          ${construirTarjetaDeAccion(ROUTES.REGISTRAR_CLASE, "Registrar clase", ICONOS.clase)}
          ${construirTarjetaDeAccion(ROUTES.HISTORIAL, "Historial", ICONOS.historial)}
          ${construirTarjetaDeAccion(ROUTES.PAGOS, "Pagos", ICONOS.pagos)}
          ${construirTarjetaDeAccion(ROUTES.PERFIL, "Perfil", ICONOS.perfil)}
        </div>
      </div>

      ${esAdministrador() ? `
        <a href="#/${ROUTES.ADMIN_USUARIOS}" class="dashboard-view__link-admin">
          <span>Panel administrador</span>
          ${ICONOS.flecha(16)}
        </a>
      ` : ""}

    </div>
  `;
}

/**
 * La tarjeta principal: saludo + fecha + mensaje motivacional +
 * última sesión + plan activo, todo en una sola pieza jerárquica.
 */
function construirTarjetaPrincipal(usuario, datos) {
  return `
    <header class="dashboard-view__hero card">
      <div class="dashboard-view__hero-encabezado">
        <p class="dashboard-view__fecha">${obtenerFechaFormateadaDeHoy()}</p>
        <h1 class="dashboard-view__saludo">Hola, ${usuario.nombre.split(" ")[0]}</h1>
        <p class="dashboard-view__mensaje-motivacional">${obtenerMensajeMotivacional(datos)}</p>
      </div>

      ${datos.plan ? `
        <div class="dashboard-view__hero-plan">
          <div>
            <p class="text-secondary">${datos.plan.nombre_plan}</p>
            <div class="dashboard-view__numero-grande">${datos.plan.clases_disponibles}</div>
            <p class="text-secondary">clases disponibles</p>
          </div>
          <div class="dashboard-view__hero-plan-detalle">
            <p class="text-secondary">${datos.plan.clases_utilizadas} de ${datos.plan.clases_compradas} utilizadas</p>
            ${construirBarraDeProgreso(datos.plan)}
          </div>
        </div>
      ` : `
        <div class="dashboard-view__hero-plan dashboard-view__hero-plan--vacio">
          <p class="text-secondary">Todavía no tienes un plan activo.</p>
        </div>
      `}

      ${datos.ultimaClase ? `
        <div class="dashboard-view__hero-ultima-clase">
          ${ICONOS.tendencia(18)}
          <p>
            <span class="text-secondary">Última sesión —</span>
            ${formatearFecha(datos.ultimaClase.fecha)} · ${datos.ultimaClase.tipo_entrenamiento}
          </p>
        </div>
      ` : ""}
    </header>
  `;
}

function construirBarraDeProgreso(plan) {
  const porcentajeUtilizado = plan.clases_compradas > 0
    ? Math.min(100, Math.round((plan.clases_utilizadas / plan.clases_compradas) * 100))
    : 0;

  return `
    <div class="dashboard-view__barra-progreso">
      <div class="dashboard-view__barra-progreso-relleno" style="width: ${porcentajeUtilizado}%"></div>
    </div>
  `;
}

/** Fecha de hoy en formato legible y elegante — ej. "Viernes, 12 de julio". */
function obtenerFechaFormateadaDeHoy() {
  const fechaFormateada = new Date().toLocaleDateString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return fechaFormateada.charAt(0).toUpperCase() + fechaFormateada.slice(1);
}

/**
 * Mensaje motivacional corto, calculado a partir de datos reales
 * (plan y última clase) — nunca texto genérico desconectado del
 * estado real del usuario. Determinístico por día (no cambia en
 * cada render), usando el día del mes para variar entre visitas.
 */
function obtenerMensajeMotivacional(datos) {
  if (!datos.plan) {
    return "Registra tu primer pago para empezar a entrenar.";
  }

  if (datos.plan.clases_disponibles <= 0) {
    return "Se acabaron tus clases — es momento de renovar tu plan.";
  }

  if (!datos.ultimaClase) {
    return "Hoy es un buen día para tu primera clase.";
  }

  const diasDesdeUltimaClase = calcularDiasDesde(datos.ultimaClase.fecha);

  if (diasDesdeUltimaClase >= 7) {
    return "Volver siempre es lo más difícil — hoy es un buen día para retomar.";
  }

  if (datos.plan.clases_disponibles <= 2) {
    return "Te quedan pocas clases en tu plan actual.";
  }

  const mensajesDeConstancia = [
    "La disciplina de hoy es el progreso de mañana.",
    "Cada clase suma — vas por buen camino.",
    "El tatami te espera. Seguí así.",
    "Constancia, no intensidad — así se construye el progreso.",
  ];
  return mensajesDeConstancia[new Date().getDate() % mensajesDeConstancia.length];
}

/** Días transcurridos entre una fecha (YYYY-MM-DD) y hoy. */
function calcularDiasDesde(fechaIso) {
  const unDiaEnMs = 1000 * 60 * 60 * 24;
  const fecha = new Date(`${fechaIso}T00:00:00`);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return Math.round((hoy - fecha) / unDiaEnMs);
}

/** Una de las cuatro tarjetas de acceso rápido. */
function construirTarjetaDeAccion(ruta, etiqueta, funcionIcono) {
  return `
    <a href="#/${ruta}" class="card dashboard-view__tarjeta-accion">
      <span class="dashboard-view__icono-accion">${funcionIcono(24)}</span>
      <span>${etiqueta}</span>
    </a>
  `;
}
