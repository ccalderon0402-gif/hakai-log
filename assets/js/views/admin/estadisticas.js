/**
 * views/admin/estadisticas.js
 * ---------------------------------------------------------------
 * Vista general del negocio para el administrador: alumnos activos,
 * clases registradas y total de ingresos (no confundir con las
 * estadísticas personales de la Etapa 9, que son por usuario).
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista, formatearMonto } from "../../utils.js";
import { exigirRolAdministrador } from "../../auth.js";
import { llamarBackend } from "../../api.js";
import { mostrarToast } from "../../components/toast.js";

export async function renderizarAdminEstadisticas(contenedor) {
  if (!exigirRolAdministrador()) return;

  cargarEstilosDeVista("admin");

  contenedor.innerHTML = `
    <div class="view-padding stack">
      <h1>Admin · Estadísticas</h1>
      <p class="text-secondary">Cargando...</p>
    </div>
  `;

  try {
    const estadisticas = await llamarBackend("adminGetEstadisticasGenerales");

    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Admin · Estadísticas</h1>
        <div class="estadisticas-view__grid">
          <div class="card estadisticas-view__indicador">
            <div class="dashboard-view__numero-grande">${estadisticas.totalAlumnosActivos}</div>
            <p class="text-secondary">Alumnos activos</p>
          </div>
          <div class="card estadisticas-view__indicador">
            <div class="dashboard-view__numero-grande">${estadisticas.totalClasesRegistradas}</div>
            <p class="text-secondary">Clases registradas</p>
          </div>
          <div class="card estadisticas-view__indicador" style="grid-column: span 2">
            <div class="dashboard-view__numero-grande">${formatearMonto(estadisticas.totalIngresos)}</div>
            <p class="text-secondary">Ingresos totales</p>
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Admin · Estadísticas</h1>
        <p class="text-secondary">No pudimos cargar las estadísticas.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
  }
}
