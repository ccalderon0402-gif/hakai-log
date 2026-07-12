/**
 * auth.js
 * ---------------------------------------------------------------
 * Maneja el ciclo de vida de la sesión: login, logout, y las
 * "guardas" que impiden ver una vista sin sesión (o sin rol admin).
 *
 * Nota de alcance (Etapa 2): la función `iniciarSesion` ya define
 * el contrato con el backend, pero la vista de login (formulario,
 * validaciones de UI) se construye recién en la Etapa 3.
 * ---------------------------------------------------------------
 */

import { llamarBackend } from "./api.js";
import { guardarSesion, limpiarSesion, haySesionActiva, esAdministrador } from "./state.js";
import { navegarA } from "./router.js";
import { ROUTES, RUTA_POR_DEFECTO_SIN_SESION, RUTA_POR_DEFECTO_CON_SESION } from "./config.js";

/**
 * Intenta iniciar sesión contra el backend.
 * @param {string} usuario
 * @param {string} contrasena
 * @returns {Promise<object>} El usuario autenticado.
 */
export async function iniciarSesion(usuario, contrasena) {
  const resultado = await llamarBackend("login", { usuario, contrasena });
  guardarSesion(resultado.usuario, resultado.token);
  return resultado.usuario;
}

/**
 * Cierra la sesión actual: invalida el token en el backend (best-effort)
 * y limpia el estado local, luego redirige al login.
 *
 * El logout se siente instantáneo aunque falle la llamada al backend
 * (ej. sin internet) — la sesión local se limpia igual, porque desde
 * la perspectiva del usuario "cerrar sesión" nunca debería quedar
 * bloqueado esperando una respuesta de red.
 */
export function cerrarSesion() {
  llamarBackend("logout").catch(() => {
    // Silencioso a propósito: si el token ya venció o no hay red,
    // igual queremos completar el logout local sin interrumpir al usuario.
  });

  limpiarSesion();
  navegarA(RUTA_POR_DEFECTO_SIN_SESION);
}

/**
 * Guarda de acceso general: llamar al inicio de cada vista protegida.
 * Si no hay sesión activa, redirige al login y devuelve false para
 * que la vista interrumpa su propio renderizado.
 */
export function exigirSesionActiva() {
  if (!haySesionActiva()) {
    navegarA(RUTA_POR_DEFECTO_SIN_SESION);
    return false;
  }
  return true;
}

/**
 * Guarda de acceso para vistas de administrador (sección admin/).
 * Si el usuario no es admin, lo devuelve al dashboard normal
 * en vez de mostrarle un error — no tiene por qué saber que esa
 * ruta existe.
 */
export function exigirRolAdministrador() {
  if (!exigirSesionActiva()) return false;

  if (!esAdministrador()) {
    navegarA(RUTA_POR_DEFECTO_CON_SESION);
    return false;
  }
  return true;
}

/** Si ya hay sesión activa y el usuario entra a /login, lo mandamos directo al dashboard. */
export function redirigirSiYaHaySesion() {
  if (haySesionActiva()) {
    navegarA(RUTA_POR_DEFECTO_CON_SESION);
    return true;
  }
  return false;
}
