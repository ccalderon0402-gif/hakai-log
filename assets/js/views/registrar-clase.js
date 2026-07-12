/**
 * views/registrar-clase.js
 * ---------------------------------------------------------------
 * Formulario para que el alumno registre manualmente una clase.
 * Al guardar, el backend descuenta automáticamente una clase del
 * plan activo (ver Clases.gs → registrarClase).
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista } from "../utils.js";
import { exigirSesionActiva } from "../auth.js";
import { llamarBackend } from "../api.js";
import { mostrarToast } from "../components/toast.js";
import { navegarA } from "../router.js";
import { ROUTES } from "../config.js";
import { construirHtmlCamposClase, leerValoresFormularioClase } from "../components/formulario-clase.js";

export async function renderizarRegistrarClase(contenedor) {
  if (!exigirSesionActiva()) return;

  cargarEstilosDeVista("registrar-clase");

  contenedor.innerHTML = `
    <div class="view-padding stack">
      <h1>Registrar clase</h1>
      <p class="text-secondary">Cargando formulario...</p>
    </div>
  `;

  let opcionesConfig;
  try {
    opcionesConfig = await llamarBackend("getConfig");
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Registrar clase</h1>
        <p class="text-secondary">No pudimos cargar el formulario.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
    return;
  }

  const ahora = new Date();
  const fechaDeHoy = ahora.toISOString().slice(0, 10);
  const horaActual = ahora.toTimeString().slice(0, 5);

  contenedor.innerHTML = `
    <div class="view-padding stack registrar-clase-view">
      <header>
        <h1>Registrar clase</h1>
        <p class="text-secondary">Fecha y hora ya están completas — solo confirmá los detalles.</p>
      </header>

      <form id="formulario-registrar-clase" class="stack">
        ${construirHtmlCamposClase(opcionesConfig, { fecha: fechaDeHoy, hora: horaActual })}
        <button type="submit" class="button button--primary registrar-clase-view__boton-guardar">Guardar clase</button>
      </form>
    </div>
  `;

  conectarFormulario(contenedor);
}

function conectarFormulario(contenedor) {
  const formulario = contenedor.querySelector("#formulario-registrar-clase");

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const botonGuardar = formulario.querySelector('button[type="submit"]');
    botonGuardar.disabled = true;
    botonGuardar.textContent = "Guardando...";

    try {
      const valoresDeClase = leerValoresFormularioClase(formulario);
      await llamarBackend("registrarClase", valoresDeClase);
      mostrarToast("Clase guardada");
      navegarA(ROUTES.HISTORIAL);
    } catch (error) {
      mostrarToast(error.message, "error");
      botonGuardar.disabled = false;
      botonGuardar.textContent = "Guardar clase";
    }
  });
}
