/**
 * router.js
 * ---------------------------------------------------------------
 * Router SPA propio, basado en el hash de la URL (#/ruta).
 *
 * Por qué hash y no History API: GitHub Pages no permite configurar
 * rutas del lado del servidor, así que si recargamos la página estando
 * en "/historial" con History API, el servidor devuelve 404 (no existe
 * ese archivo físico). Con hash-based routing siempre se sirve el mismo
 * index.html, sin importar el hash — cero configuración adicional
 * necesaria en el hosting.
 * ---------------------------------------------------------------
 */

/** Mapa de nombre de ruta -> función de vista que la renderiza. */
const mapaDeRutas = new Map();

/** Contenedor donde se inyecta cada vista (ver index.html). */
const contenedorApp = document.getElementById("app");

/**
 * Registra una vista para una ruta determinada.
 * Se llama desde app.js al momento de arrancar la aplicación.
 *
 * @param {string} nombreDeRuta - Debe coincidir con una constante de ROUTES (config.js).
 * @param {Function} funcionDeVista - Función async que recibe el contenedor y lo pinta.
 */
export function registrarRuta(nombreDeRuta, funcionDeVista) {
  mapaDeRutas.set(nombreDeRuta, funcionDeVista);
}

/**
 * Navega programáticamente a una ruta (equivalente a hacer clic en un link).
 * Usar esta función en vez de tocar `window.location.hash` directamente,
 * para mantener toda la navegación pasando por un único punto.
 */
export function navegarA(nombreDeRuta) {
  window.location.hash = `#/${nombreDeRuta}`;
}

/** Extrae el nombre de ruta actual desde el hash de la URL. */
function obtenerRutaActualDesdeHash() {
  // "#/historial" -> "historial" | "" si no hay hash todavía
  return window.location.hash.replace(/^#\//, "");
}

/**
 * Renderiza la vista correspondiente a la ruta actual.
 * Si la ruta no existe en el mapa, se considera un error de
 * navegación y se informa por consola (no debería pasar en producción
 * si todas las rutas están bien registradas en app.js).
 */
async function renderizarRutaActual() {
  const nombreDeRuta = obtenerRutaActualDesdeHash();
  const funcionDeVista = mapaDeRutas.get(nombreDeRuta);

  if (!funcionDeVista) {
    console.error(`[router] No existe una vista registrada para la ruta "${nombreDeRuta}".`);
    return;
  }

  // Limpieza simple del contenedor antes de pintar la nueva vista.
  contenedorApp.innerHTML = "";
  await funcionDeVista(contenedorApp);

  // Llevar el scroll arriba en cada cambio de vista (sensación de app nativa).
  contenedorApp.scrollTo({ top: 0 });
}

/**
 * Inicializa el router: escucha cambios de hash y renderiza la ruta inicial.
 * Debe llamarse una sola vez, después de registrar todas las rutas.
 */
export function inicializarRouter() {
  window.addEventListener("hashchange", renderizarRutaActual);
  renderizarRutaActual(); // Pinta la ruta con la que se cargó la app
}

/** Devuelve la ruta actual (usado por navbar.js para marcar el item activo). */
export function obtenerRutaActual() {
  return obtenerRutaActualDesdeHash();
}
