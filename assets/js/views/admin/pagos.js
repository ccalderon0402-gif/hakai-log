/**
 * views/admin/pagos.js
 * ---------------------------------------------------------------
 * Permite al administrador registrar el pago de cualquier alumno
 * (por ejemplo, si el alumno pagó en efectivo en el gimnasio y no
 * puede/sabe registrarlo él mismo). Reutiliza el mismo componente
 * de formulario que la vista de Pagos del alumno.
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista } from "../../utils.js";
import { exigirRolAdministrador } from "../../auth.js";
import { llamarBackend } from "../../api.js";
import { mostrarToast } from "../../components/toast.js";
import { construirHtmlCamposPago, leerValoresFormularioPago } from "../../components/formulario-pago.js";

export async function renderizarAdminPagos(contenedor) {
  if (!exigirRolAdministrador()) return;

  cargarEstilosDeVista("admin");

  contenedor.innerHTML = `
    <div class="view-padding stack">
      <h1>Admin · Pagos</h1>
      <p class="text-secondary">Cargando...</p>
    </div>
  `;

  try {
    const [usuarios, opcionesConfig] = await Promise.all([
      llamarBackend("adminListarUsuarios"),
      llamarBackend("getConfig"),
    ]);

    contenedor.innerHTML = construirHtmlAdminPagos(usuarios, opcionesConfig);
    conectarFormulario(contenedor);
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Admin · Pagos</h1>
        <p class="text-secondary">No pudimos cargar esta sección.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
  }
}

function construirHtmlAdminPagos(usuarios, opcionesConfig) {
  const usuariosAlumnos = usuarios.filter(function (usuario) { return usuario.rol === "alumno"; });

  return `
    <div class="view-padding stack">
      <h1>Admin · Pagos</h1>

      ${usuariosAlumnos.length === 0 ? `<p class="text-secondary">Todavía no hay alumnos registrados.</p>` : `
        <form id="formulario-admin-pago" class="stack card">
          <label class="campo-formulario">
            <span class="campo-formulario__etiqueta">Alumno</span>
            <select name="id_usuario" required>
              ${usuariosAlumnos.map(function (usuario) {
                return `<option value="${usuario.id_usuario}">${usuario.nombre}</option>`;
              }).join("")}
            </select>
          </label>
          ${construirHtmlCamposPago(opcionesConfig)}
          <button type="submit" class="button button--primary">Registrar pago</button>
        </form>
      `}
    </div>
  `;
}

function conectarFormulario(contenedor) {
  const formulario = contenedor.querySelector("#formulario-admin-pago");
  if (!formulario) return;

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botonGuardar = formulario.querySelector('button[type="submit"]');
    botonGuardar.disabled = true;

    try {
      const valoresDePago = leerValoresFormularioPago(formulario);
      await llamarBackend("adminRegistrarPago", {
        id_usuario: formulario.id_usuario.value,
        ...valoresDePago,
      });
      mostrarToast("Pago registrado");
      formulario.reset();
    } catch (error) {
      mostrarToast(error.message, "error");
    } finally {
      botonGuardar.disabled = false;
    }
  });
}
