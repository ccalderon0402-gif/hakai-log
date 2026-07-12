/**
 * views/estadisticas.js
 * ---------------------------------------------------------------
 * Indicadores de entrenamiento del usuario: total histórico,
 * clases este mes, promedio semanal, día que más entrena, tipo
 * favorito, horas totales, y un gráfico de barras simple con la
 * distribución por tipo de entrenamiento.
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista } from "../utils.js";
import { exigirSesionActiva } from "../auth.js";
import { llamarBackend } from "../api.js";
import { mostrarToast } from "../components/toast.js";
import { dibujarGraficoDeBarras } from "../charts.js";

export async function renderizarEstadisticas(contenedor) {
  if (!exigirSesionActiva()) return;

  cargarEstilosDeVista("estadisticas");

  contenedor.innerHTML = `
    <div class="view-padding stack">
      <h1>Estadísticas</h1>
      <p class="text-secondary">Cargando...</p>
    </div>
  `;

  let estadisticas;
  try {
    estadisticas = await llamarBackend("getEstadisticas");
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Estadísticas</h1>
        <p class="text-secondary">No pudimos cargar tus estadísticas.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
    return;
  }

  contenedor.innerHTML = construirHtmlEstadisticas(estadisticas);

  if (estadisticas.totalHistorico > 0) {
    dibujarGraficoDeTipos(contenedor, estadisticas.clasesPorTipo);
  }
}

function construirHtmlEstadisticas(estadisticas) {
  if (estadisticas.totalHistorico === 0) {
    return `
      <div class="view-padding stack">
        <h1>Estadísticas</h1>
        <p class="text-secondary">Todavía no hay clases registradas para mostrar estadísticas.</p>
      </div>
    `;
  }

  return `
    <div class="view-padding stack">
      <h1>Estadísticas</h1>

      <div class="estadisticas-view__grid">
        ${construirIndicador(estadisticas.totalHistorico, "Total de clases")}
        ${construirIndicador(estadisticas.clasesEsteMes, "Clases este mes")}
        ${construirIndicador(estadisticas.promedioSemanal, "Promedio semanal")}
        ${construirIndicador(estadisticas.totalHoras, "Horas entrenadas")}
      </div>

      <div class="card">
        <p class="text-secondary">Día que más entrena</p>
        <h2>${estadisticas.diaQueMasEntrena || "—"}</h2>
      </div>

      <div class="card">
        <p class="text-secondary">Tipo de entrenamiento favorito</p>
        <h2>${estadisticas.tipoFavorito || "—"}</h2>
      </div>

      <div class="card">
        <p class="text-secondary">Clases por tipo de entrenamiento</p>
        <canvas id="grafico-tipos-entrenamiento" width="400" height="180"></canvas>
      </div>
    </div>
  `;
}

function construirIndicador(valor, etiqueta) {
  return `
    <div class="card estadisticas-view__indicador">
      <div class="dashboard-view__numero-grande">${valor}</div>
      <p class="text-secondary">${etiqueta}</p>
    </div>
  `;
}

function dibujarGraficoDeTipos(contenedor, clasesPorTipo) {
  const elementoCanvas = contenedor.querySelector("#grafico-tipos-entrenamiento");
  const datosDelGrafico = Object.keys(clasesPorTipo).map(function (tipo) {
    return { etiqueta: tipo, valor: clasesPorTipo[tipo] };
  });
  dibujarGraficoDeBarras(elementoCanvas, datosDelGrafico);
}
