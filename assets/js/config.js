/**
 * config.js
 * ---------------------------------------------------------------
 * Constantes globales de configuración. Ningún otro archivo debe
 * tener una URL o un "número mágico" hardcodeado: todo vive acá.
 * ---------------------------------------------------------------
 */

/**
 * URL del Web App de Google Apps Script (backend).
 * Se completa al hacer el deploy del proyecto en Apps Script,
 * en la Etapa 2 (backend) — placeholder por ahora.
 */
export const API_URL = "https://script.google.com/macros/s/AKfycbzLgcLOXAnh6O_6LDUCensp0z_YMqnT4TCcREyb12YUJeTZ0rv7N87Uz1aFy8ybiPc1/exec";

/**
 * Clave usada en localStorage para persistir la sesión del usuario.
 * Centralizada acá para no repetir el string en auth.js y state.js.
 */
export const STORAGE_KEYS = {
  TOKEN: "hakailog_token",
  USER: "hakailog_user",
};

/**
 * Duración de los mensajes toast, en milisegundos.
 */
export const TOAST_DURATION_MS = 3000;

/**
 * Rutas de la SPA. Se definen como constantes (no strings sueltos)
 * para que un error de tipeo en una ruta falle en desarrollo,
 * no en producción.
 */
export const ROUTES = {
  LOGIN: "login",
  DASHBOARD: "dashboard",
  REGISTRAR_CLASE: "registrar-clase",
  HISTORIAL: "historial",
  PAGOS: "pagos",
  PERFIL: "perfil",
  ESTADISTICAS: "estadisticas",
  ADMIN_USUARIOS: "admin/usuarios",
  ADMIN_PAGOS: "admin/pagos",
  ADMIN_ESTADISTICAS: "admin/estadisticas",
};

/** Ruta a la que se redirige cuando no hay sesión activa. */
export const RUTA_POR_DEFECTO_SIN_SESION = ROUTES.LOGIN;

/** Ruta a la que se redirige justo después de un login exitoso. */
export const RUTA_POR_DEFECTO_CON_SESION = ROUTES.DASHBOARD;
