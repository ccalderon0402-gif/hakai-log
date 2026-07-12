/**
 * charts.js
 * ---------------------------------------------------------------
 * Gráficos simples con Canvas puro (sin librerías externas, tal
 * como pide la arquitectura). Por ahora solo un gráfico de barras,
 * suficiente para "clases por tipo de entrenamiento" en la vista
 * de Estadísticas — se puede ampliar con más tipos de gráfico si
 * una etapa futura lo necesita.
 * ---------------------------------------------------------------
 */

/**
 * Dibuja un gráfico de barras simple dentro de un <canvas>.
 * @param {HTMLCanvasElement} elementoCanvas
 * @param {{etiqueta: string, valor: number}[]} datos
 */
export function dibujarGraficoDeBarras(elementoCanvas, datos) {
  const contexto = elementoCanvas.getContext("2d");
  const anchoCanvas = elementoCanvas.width;
  const altoCanvas = elementoCanvas.height;

  contexto.clearRect(0, 0, anchoCanvas, altoCanvas);
  if (datos.length === 0) return;

  const colorBarra = obtenerVariableCss("--color-accent-gold");
  const colorTexto = obtenerVariableCss("--color-gray-medium");

  const valorMaximo = Math.max.apply(null, datos.map(function (dato) { return dato.valor; }).concat(1));
  const anchoPorBarra = anchoCanvas / datos.length;
  const altoDisponibleParaBarras = altoCanvas - 24; // deja espacio abajo para las etiquetas

  contexto.font = "11px sans-serif";
  contexto.textAlign = "center";

  datos.forEach(function (dato, indice) {
    const alturaDeLaBarra = (dato.valor / valorMaximo) * altoDisponibleParaBarras;
    const x = indice * anchoPorBarra + anchoPorBarra * 0.2;
    const anchoDeLaBarra = anchoPorBarra * 0.6;
    const y = altoDisponibleParaBarras - alturaDeLaBarra;

    contexto.fillStyle = colorBarra;
    contexto.fillRect(x, y, anchoDeLaBarra, alturaDeLaBarra);

    contexto.fillStyle = colorTexto;
    contexto.fillText(dato.etiqueta, x + anchoDeLaBarra / 2, altoCanvas - 6);
  });
}

function obtenerVariableCss(nombreDeVariable) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombreDeVariable).trim();
}
