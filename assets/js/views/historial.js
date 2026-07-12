/**
 * views/historial.js
 * ---------------------------------------------------------------
 * Lista todas las clases del usuario en formato línea de tiempo
 * (Sprint 2.1) — no una lista genérica: cada clase es un punto en
 * el tiempo, con la fecha como chip visual y una línea que conecta
 * las sesiones. Al tocar una se abre un modal: si está anulada,
 * detalle en solo lectura; si no, permite editarla o anularla.
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista, formatearFecha } from "../utils.js";
import { exigirSesionActiva } from "../auth.js";
import { llamarBackend } from "../api.js";
import { mostrarToast } from "../components/toast.js";
import { abrirModal, cerrarModal } from "../components/modal.js";
import { construirHtmlCamposClase, leerValoresFormularioClase } from "../components/formulario-clase.js";

export async function renderizarHistorial(contenedor) {
  if (!exigirSesionActiva()) return;

  cargarEstilosDeVista("historial");

  contenedor.innerHTML = `
    <div class="view-padding stack">
      <h1>Historial</h1>
      <p class="text-secondary">Cargando...</p>
    </div>
  `;

  try {
    const clases = await llamarBackend("getHistorial");
    contenedor.innerHTML = construirHtmlHistorial(clases);
    conectarTarjetasDeClase(contenedor, clases);
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Historial</h1>
        <p class="text-secondary">No pudimos cargar tu historial.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
  }
}

function construirHtmlHistorial(clases) {
  if (clases.length === 0) {
    return `
      <div class="view-padding stack">
        <h1>Historial</h1>
        <p class="text-secondary">Todavía no registras ninguna clase. Cuando registres tu primera, va a aparecer acá.</p>
      </div>
    `;
  }

  return `
    <div class="view-padding stack">
      <h1>Historial</h1>
      <div class="historial-view__timeline">
        ${clases.map(function (clase, indice) { return construirItemDeTimeline(clase, indice); }).join("")}
      </div>
    </div>
  `;
}

/** Chip de fecha para la línea de tiempo: día grande + mes abreviado. */
function construirChipDeFecha(fechaIso) {
  const fecha = new Date(fechaIso);

  if (isNaN(fecha.getTime())) {
    return "";
  }

  const dia = fecha.getDate();
  const mes = fecha
    .toLocaleDateString("es-CL", { month: "short" })
    .replace(".", "")
    .toUpperCase();

  return `
    <span class="historial-view__chip-fecha">
      <span class="historial-view__chip-dia">${dia}</span>
      <span class="historial-view__chip-mes">${mes}</span>
    </span>
  `;
}

function construirItemDeTimeline(clase, indice) {
  return `
    <button class="historial-view__tarjeta" data-indice="${indice}">
      ${construirChipDeFecha(clase.fecha)}
      <span class="historial-view__linea" aria-hidden="true"></span>
      <span class="historial-view__contenido card">
        <span class="historial-view__tipo">${clase.tipo_entrenamiento}</span>
        <span class="badge ${clase.anulada ? "badge--anulada" : ""}">${clase.anulada ? "Anulada" : clase.estado_animo}</span>
      </span>
    </button>
  `;
}

function conectarTarjetasDeClase(contenedor, clases) {
  contenedor.querySelectorAll(".historial-view__tarjeta").forEach((tarjeta) => {
    tarjeta.addEventListener("click", () => {
      const claseSeleccionada = clases[Number(tarjeta.dataset.indice)];
      abrirModalDeClase(claseSeleccionada);
    });
  });
}

async function abrirModalDeClase(clase) {
  if (clase.anulada) {
    abrirModal(`
      <h2>${formatearFecha(clase.fecha)} · ${clase.tipo_entrenamiento}</h2>
      <span class="badge badge--anulada">Anulada</span>
      <p class="text-secondary" style="margin-top: var(--space-3)">${clase.notas || "Sin notas."}</p>
    `);
    return;
  }

  let opcionesConfig;
  try {
    opcionesConfig = await llamarBackend("getConfig");
  } catch (error) {
    mostrarToast(error.message, "error");
    return;
  }

  const overlay = abrirModal(`
    <h2>Editar clase</h2>
    <form id="formulario-editar-clase" class="stack">
      ${construirHtmlCamposClase(opcionesConfig, clase)}
      <div class="historial-view__acciones-modal">
        <button type="button" id="boton-anular-clase" class="button button--ghost">Anular clase</button>
        <button type="submit" class="button button--primary">Guardar cambios</button>
      </div>
    </form>
  `);

  conectarFormularioDeEdicion(overlay, clase);
  conectarBotonDeAnulacion(overlay, clase);
}

function conectarFormularioDeEdicion(overlay, clase) {
  const formulario = overlay.querySelector("#formulario-editar-clase");

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    try {
      const valoresDeClase = leerValoresFormularioClase(formulario);
      await llamarBackend("editarClase", { id_clase: clase.id_clase, ...valoresDeClase });
      mostrarToast("Clase actualizada");
      cerrarModal();
      renderizarHistorial(document.getElementById("app"));
    } catch (error) {
      mostrarToast(error.message, "error");
    }
  });
}

function conectarBotonDeAnulacion(overlay, clase) {
  const botonAnular = overlay.querySelector("#boton-anular-clase");

  botonAnular.addEventListener("click", async () => {
    const usuarioConfirmo = window.confirm("¿Anular esta clase? Se devolverá al plan.");
    if (!usuarioConfirmo) return;

    try {
      await llamarBackend("anularClase", { id_clase: clase.id_clase });
      mostrarToast("Clase anulada");
      cerrarModal();
      renderizarHistorial(document.getElementById("app"));
    } catch (error) {
      mostrarToast(error.message, "error");
    }
  });
}
