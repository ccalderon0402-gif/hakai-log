/**
 * views/pagos.js
 * ---------------------------------------------------------------
 * Registro de pagos del alumno: total invertido, formulario para
 * registrar un pago nuevo (genera automáticamente un plan/bolsa de
 * clases — ver Pagos.gs) e historial completo con edición/anulación.
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista, formatearFecha, formatearMonto } from "../utils.js";
import { exigirSesionActiva } from "../auth.js";
import { llamarBackend } from "../api.js";
import { mostrarToast } from "../components/toast.js";
import { abrirModal, cerrarModal } from "../components/modal.js";
import { construirHtmlCamposPago, leerValoresFormularioPago } from "../components/formulario-pago.js";

export async function renderizarPagos(contenedor) {
  if (!exigirSesionActiva()) return;

  cargarEstilosDeVista("pagos");

  contenedor.innerHTML = `
    <div class="view-padding stack">
      <h1>Pagos</h1>
      <p class="text-secondary">Cargando...</p>
    </div>
  `;

  try {
    const [opcionesConfig, historial] = await Promise.all([
      llamarBackend("getConfig"),
      llamarBackend("getPagos"),
    ]);

    contenedor.innerHTML = construirHtmlPagos(opcionesConfig, historial);
    conectarFormularioDeRegistro(contenedor, opcionesConfig);
    conectarTarjetasDePago(contenedor, historial.pagos, opcionesConfig);
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Pagos</h1>
        <p class="text-secondary">No pudimos cargar tus pagos.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
  }
}

function construirHtmlPagos(opcionesConfig, historial) {
  return `
    <div class="view-padding stack">
      <h1>Pagos</h1>

      <div class="card pagos-view__tarjeta-total">
        <p class="text-secondary">Total invertido en Hakai Fight</p>
        <div class="dashboard-view__numero-grande">${formatearMonto(historial.totalInvertido)}</div>
      </div>

      <details class="pagos-view__nuevo-pago">
        <summary class="button button--primary">+ Registrar pago</summary>
        <form id="formulario-nuevo-pago" class="stack">
          ${construirHtmlCamposPago(opcionesConfig)}
          <button type="submit" class="button button--primary">Guardar pago</button>
        </form>
      </details>

      <h2>Historial de pagos</h2>
      ${historial.pagos.length === 0
        ? `<p class="text-secondary">Todavía no registras ningún pago.</p>`
        : historial.pagos.map(function (pago, indice) { return construirTarjetaDePago(pago, indice); }).join("")
      }
    </div>
  `;
}

function construirTarjetaDePago(pago, indice) {
  return `
    <button class="card pagos-view__tarjeta" data-indice="${indice}">
      <div>
        <p>${formatearFecha(pago.fecha)} · ${pago.plan_comprado}</p>
        <span class="badge">${pago.anulado ? "Anulado" : formatearMonto(pago.monto)}</span>
      </div>
    </button>
  `;
}

function conectarFormularioDeRegistro(contenedor, opcionesConfig) {
  const formulario = contenedor.querySelector("#formulario-nuevo-pago");

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botonGuardar = formulario.querySelector('button[type="submit"]');
    botonGuardar.disabled = true;

    try {
      const valoresDePago = leerValoresFormularioPago(formulario);
      await llamarBackend("registrarPago", valoresDePago);
      mostrarToast("Pago registrado");
      renderizarPagos(document.getElementById("app"));
    } catch (error) {
      mostrarToast(error.message, "error");
      botonGuardar.disabled = false;
    }
  });
}

function conectarTarjetasDePago(contenedor, pagos, opcionesConfig) {
  contenedor.querySelectorAll(".pagos-view__tarjeta").forEach((tarjeta) => {
    tarjeta.addEventListener("click", () => {
      const pagoSeleccionado = pagos[Number(tarjeta.dataset.indice)];
      abrirModalDePago(pagoSeleccionado, opcionesConfig);
    });
  });
}

function abrirModalDePago(pago, opcionesConfig) {
  if (pago.anulado) {
    abrirModal(`
      <h2>${pago.plan_comprado}</h2>
      <span class="badge">Anulado</span>
      <p class="text-secondary" style="margin-top: var(--space-3)">${pago.observaciones || "Sin observaciones."}</p>
    `);
    return;
  }

  const overlay = abrirModal(`
    <h2>Editar pago</h2>
    <form id="formulario-editar-pago" class="stack">
      ${construirHtmlCamposPago(opcionesConfig, pago)}
      <div class="historial-view__acciones-modal">
        <button type="button" id="boton-anular-pago" class="button button--ghost">Anular pago</button>
        <button type="submit" class="button button--primary">Guardar cambios</button>
      </div>
    </form>
  `);

  overlay.querySelector("#formulario-editar-pago").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    try {
      const valoresDePago = leerValoresFormularioPago(evento.target);
      await llamarBackend("editarPago", { id_pago: pago.id_pago, ...valoresDePago });
      mostrarToast("Pago actualizado");
      cerrarModal();
      renderizarPagos(document.getElementById("app"));
    } catch (error) {
      mostrarToast(error.message, "error");
    }
  });

  overlay.querySelector("#boton-anular-pago").addEventListener("click", async () => {
    const usuarioConfirmo = window.confirm("¿Anular este pago? También se anulará el plan que generó.");
    if (!usuarioConfirmo) return;

    try {
      await llamarBackend("anularPago", { id_pago: pago.id_pago });
      mostrarToast("Pago anulado");
      cerrarModal();
      renderizarPagos(document.getElementById("app"));
    } catch (error) {
      mostrarToast(error.message, "error");
    }
  });
}
