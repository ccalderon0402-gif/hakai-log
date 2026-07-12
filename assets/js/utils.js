/**
 * utils.js
 * ---------------------------------------------------------------
 * Funciones puras de apoyo (formateo, validación) usadas por
 * múltiples vistas. No debe tener ningún efecto secundario ni
 * depender del DOM.
 * ---------------------------------------------------------------
 */

/** Formatea una fecha ISO ("2026-07-10") a formato legible en español. */
export function formatearFecha(fechaIso) {
  const fecha = new Date(`${fechaIso}T00:00:00`);
  return fecha.toLocaleDateString("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Formatea un monto numérico a pesos chilenos, sin decimales. */
export function formatearMonto(monto) {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(monto);
}

/** Valida que un campo de texto no esté vacío (usado en formularios). */
export function esTextoValido(valor) {
  return typeof valor === "string" && valor.trim().length > 0;
}

/** Genera un identificador único simple, suficiente para IDs de fila en Sheets. */
export function generarIdUnico() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Carga el CSS específico de una vista (assets/css/views/{nombre}.css)
 * solo si todavía no está en el documento. Cada vista llama a esta
 * función al inicio de su propio render — así el navegador nunca
 * pide dos veces el mismo archivo al navegar de ida y vuelta entre rutas.
 */
export function cargarEstilosDeVista(nombreDeArchivo) {
  const idDelEnlace = `estilos-vista-${nombreDeArchivo}`;
  if (document.getElementById(idDelEnlace)) return;

  const enlace = document.createElement("link");
  enlace.id = idDelEnlace;
  enlace.rel = "stylesheet";
  enlace.href = `assets/css/views/${nombreDeArchivo}.css`;
  document.head.appendChild(enlace);
}
