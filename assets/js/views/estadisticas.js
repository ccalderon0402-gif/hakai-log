/**
 * views/estadisticas.js
 * ---------------------------------------------------------------
 * Sprint 2.1: en vez de números sueltos, se agrupan en tarjetas
 * con sentido, se prioriza el gráfico, y se agregan racha y
 * evolución semanal — calculadas en el front a partir de datos que
 * ya existen (getEstadisticas + getHistorial, ambas acciones ya
 * implementadas), sin ninguna llamada nueva al backend.
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista } from "../utils.js";
import { exigirSesionActiva } from "../auth.js";
import { llamarBackend } from "../api.js";
import { mostrarToast } from "../components/toast.js";
import { dibujarGraficoDeBarras } from "../charts.js";
import { ICONOS } from "../icons.js";

const CANTIDAD_DE_SEMANAS_EVOLUCION = 8;

export async function renderizarEstadisticas(contenedor) {
  if (!exigirSesionActiva()) return;

  cargarEstilosDeVista("estadisticas");

  contenedor.innerHTML = `
    <div class="view-padding stack">
      <h1>Estadísticas</h1>
      <p class="text-secondary">Cargando...</p>
    </div>
  `;

  try {
    const [estadisticas, historial] = await Promise.all([
      llamarBackend("getEstadisticas"),
      llamarBackend("getHistorial"),
    ]);

    const clasesValidas = historial.filter((clase) => !clase.anulada);
    const rachaDeSemanas = calcularRachaDeSemanas(clasesValidas);
    const evolucionSemanal = calcularClasesPorSemana(clasesValidas, CANTIDAD_DE_SEMANAS_EVOLUCION);

    contenedor.innerHTML = construirHtmlEstadisticas(estadisticas, rachaDeSemanas);

    if (estadisticas.totalHistorico > 0) {
      dibujarGraficoDeTipos(contenedor, estadisticas.clasesPorTipo);
      dibujarGraficoDeEvolucion(contenedor, evolucionSemanal);
    }
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Estadísticas</h1>
        <p class="text-secondary">No pudimos cargar tus estadísticas.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
  }
}

function construirHtmlEstadisticas(estadisticas, rachaDeSemanas) {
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

      ${rachaDeSemanas > 0 ? `
        <div class="card estadisticas-view__tarjeta-racha">
          <span class="estadisticas-view__icono-racha">${ICONOS.fuego(28)}</span>
          <div>
            <div class="dashboard-view__numero-grande">${rachaDeSemanas}</div>
            <p class="text-secondary">semana${rachaDeSemanas === 1 ? "" : "s"} seguida${rachaDeSemanas === 1 ? "" : "s"} entrenando</p>
          </div>
        </div>
      ` : ""}

      <div class="estadisticas-view__grid">
        ${construirIndicador(estadisticas.totalHistorico, "Total de clases")}
        ${construirIndicador(estadisticas.clasesEsteMes, "Este mes")}
        ${construirIndicador(estadisticas.promedioSemanal, "Promedio semanal")}
        ${construirIndicador(estadisticas.totalHoras, "Horas entrenadas")}
      </div>

      <div class="card">
        <div class="estadisticas-view__encabezado-grafico">
          ${ICONOS.tendencia(18)}
          <p class="text-secondary">Evolución — últimas ${CANTIDAD_DE_SEMANAS_EVOLUCION} semanas</p>
        </div>
        <canvas id="grafico-evolucion" width="400" height="160"></canvas>
      </div>

      <div class="card estadisticas-view__fila-destacados">
        <div>
          <p class="text-secondary">Día que más entrena</p>
          <h2>${estadisticas.diaQueMasEntrena || "—"}</h2>
        </div>
        <div>
          <p class="text-secondary">Favorito</p>
          <h2>${estadisticas.tipoFavorito || "—"}</h2>
        </div>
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

function dibujarGraficoDeEvolucion(contenedor, evolucionSemanal) {
  const elementoCanvas = contenedor.querySelector("#grafico-evolucion");
  dibujarGraficoDeBarras(elementoCanvas, evolucionSemanal);
}

/**
 * Cuenta semanas consecutivas (terminando hoy) en las que el
 * usuario registró al menos una clase. Cálculo 100% en el front,
 * a partir del historial que ya se trae con getHistorial.
 */
function calcularRachaDeSemanas(clases) {
  if (clases.length === 0) return 0;

  const semanasConClase = new Set(clases.map((clase) => obtenerClaveDeSemana(clase.fecha)));

  let racha = 0;
  const cursor = new Date();

  while (semanasConClase.has(obtenerClaveDeSemana(cursor.toISOString().slice(0, 10)))) {
    racha++;
    cursor.setDate(cursor.getDate() - 7);
  }

  return racha;
}

/** Cantidad de clases por semana, para las últimas `cantidadDeSemanas`. */
function calcularClasesPorSemana(clases, cantidadDeSemanas) {
  const hoy = new Date();
  const resultado = [];

  for (let semanasAtras = cantidadDeSemanas - 1; semanasAtras >= 0; semanasAtras--) {
    const inicioDeSemana = new Date(hoy);
    inicioDeSemana.setDate(hoy.getDate() - semanasAtras * 7 - hoy.getDay());
    inicioDeSemana.setHours(0, 0, 0, 0);

    const finDeSemana = new Date(inicioDeSemana);
    finDeSemana.setDate(inicioDeSemana.getDate() + 6);
    finDeSemana.setHours(23, 59, 59, 999);

    const cantidadEnEstaSemana = clases.filter((clase) => {
      const fechaDeLaClase = new Date(`${clase.fecha}T00:00:00`);
      return fechaDeLaClase >= inicioDeSemana && fechaDeLaClase <= finDeSemana;
    }).length;

    resultado.push({ etiqueta: `S${cantidadDeSemanas - semanasAtras}`, valor: cantidadEnEstaSemana });
  }

  return resultado;
}

/** Identificador de semana (año + número de semana) para agrupar fechas. */
function obtenerClaveDeSemana(fechaIso) {
  const fecha = new Date(`${fechaIso}T00:00:00`);
  const primerDiaDelAnio = new Date(fecha.getFullYear(), 0, 1);
  const diasTranscurridos = Math.floor((fecha - primerDiaDelAnio) / (1000 * 60 * 60 * 24));
  const numeroDeSemana = Math.ceil((diasTranscurridos + primerDiaDelAnio.getDay() + 1) / 7);
  return `${fecha.getFullYear()}-W${numeroDeSemana}`;
}
