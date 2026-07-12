/**
 * views/perfil.js
 * ---------------------------------------------------------------
 * Datos informativos del alumno (edad, peso, altura, objetivo),
 * foto de perfil (subida real a Drive) y el botón de cerrar sesión
 * — que vive acá y no en el dashboard, como se anotó en la Etapa 4.
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista } from "../utils.js";
import { exigirSesionActiva, cerrarSesion } from "../auth.js";
import { llamarBackend } from "../api.js";
import { mostrarToast } from "../components/toast.js";
import { configurarSelectorDeFoto } from "../components/image-upload.js";
import { ICONOS } from "../icons.js";

/**
 * El objetivo del alumno se mantiene como lista fija en el código
 * (a diferencia de tipos de entrenamiento y métodos de pago, que
 * viven en Config) — así quedó definido en el brief original y no
 * se pidió que fuera editable sin tocar código.
 */
const OBJETIVOS_DISPONIBLES = [
  "Recreativo",
  "Bajar peso",
  "Mejorar condición física",
  "Competencia",
  "Defensa personal",
];

export async function renderizarPerfil(contenedor) {
  if (!exigirSesionActiva()) return;

  cargarEstilosDeVista("perfil");

  contenedor.innerHTML = `
    <div class="view-padding stack">
      <h1>Perfil</h1>
      <p class="text-secondary">Cargando...</p>
    </div>
  `;

  let perfil;
  try {
    perfil = await llamarBackend("getPerfil");
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Perfil</h1>
        <p class="text-secondary">No pudimos cargar tu perfil.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
    return;
  }

  contenedor.innerHTML = construirHtmlPerfil(perfil);
  conectarFormularioDePerfil(contenedor);
  conectarSubidaDeFoto(contenedor);
  conectarBotonDeCerrarSesion(contenedor);
}

/** Construye la URL de vista previa de una foto guardada en Drive. */
function construirUrlDeFoto(fotoIdDeDrive) {
  return `https://drive.google.com/thumbnail?id=${fotoIdDeDrive}&sz=w400`;
}

function construirHtmlPerfil(perfil) {
  const urlFoto = perfil.foto_drive_id ? construirUrlDeFoto(perfil.foto_drive_id) : null;
  const inicialDelNombre = perfil.nombre.charAt(0).toUpperCase();

  return `
    <div class="view-padding stack">
      <h1>Perfil</h1>

      <div class="card perfil-view__tarjeta-foto">
        <div class="perfil-view__foto-contenedor">
          <div
            class="perfil-view__foto"
            id="perfil-foto-preview"
            style="${urlFoto ? `background-image:url('${urlFoto}')` : ""}"
          >${urlFoto ? "" : `<span>${inicialDelNombre}</span>`}</div>

          <label class="perfil-view__boton-foto" title="Cambiar foto">
            ${ICONOS.camara(18)}
            <input type="file" id="input-foto-perfil" accept="image/*" hidden />
          </label>
        </div>

        <h2>${perfil.nombre}</h2>
        <p class="text-secondary">@${perfil.usuario}</p>
      </div>

      <form id="formulario-perfil" class="stack">
        <div class="formulario-clase__fila">
          <label class="campo-formulario">
            <span class="campo-formulario__etiqueta">Edad</span>
            <input type="number" name="edad" value="${perfil.edad || ""}" min="0" placeholder="—" />
          </label>
          <label class="campo-formulario">
            <span class="campo-formulario__etiqueta">Peso (kg)</span>
            <input type="number" name="peso" value="${perfil.peso || ""}" min="0" placeholder="—" />
          </label>
        </div>

        <div class="formulario-clase__fila">
          <label class="campo-formulario">
            <span class="campo-formulario__etiqueta">Altura (cm)</span>
            <input type="number" name="altura" value="${perfil.altura || ""}" min="0" placeholder="—" />
          </label>
          <label class="campo-formulario">
            <span class="campo-formulario__etiqueta">Objetivo</span>
            <select name="objetivo">
              <option value="">Sin definir</option>
              ${OBJETIVOS_DISPONIBLES.map(function (objetivo) {
                const estaSeleccionado = perfil.objetivo === objetivo;
                return `<option value="${objetivo}" ${estaSeleccionado ? "selected" : ""}>${objetivo}</option>`;
              }).join("")}
            </select>
          </label>
        </div>

        <p class="text-secondary" style="font-size: var(--font-size-xs)">
          Estos datos son solamente informativos.
        </p>
        <button type="submit" class="button button--primary">Guardar perfil</button>
      </form>

      <button id="boton-cerrar-sesion" class="button button--ghost">Cerrar sesión</button>
    </div>
  `;
}

function conectarFormularioDePerfil(contenedor) {
  const formulario = contenedor.querySelector("#formulario-perfil");

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botonGuardar = formulario.querySelector('button[type="submit"]');
    botonGuardar.disabled = true;

    try {
      await llamarBackend("actualizarPerfil", {
        edad: formulario.edad.value,
        peso: formulario.peso.value,
        altura: formulario.altura.value,
        objetivo: formulario.objetivo.value,
      });
      mostrarToast("Perfil actualizado");
    } catch (error) {
      mostrarToast(error.message, "error");
    } finally {
      botonGuardar.disabled = false;
    }
  });
}

function conectarSubidaDeFoto(contenedor) {
  const inputFoto = contenedor.querySelector("#input-foto-perfil");

  configurarSelectorDeFoto(inputFoto, (nuevoFotoDriveId) => {
    const previsualizacion = contenedor.querySelector("#perfil-foto-preview");
    previsualizacion.style.backgroundImage = `url('${construirUrlDeFoto(nuevoFotoDriveId)}')`;
    previsualizacion.textContent = "";
  });
}

function conectarBotonDeCerrarSesion(contenedor) {
  contenedor.querySelector("#boton-cerrar-sesion").addEventListener("click", cerrarSesion);
}
