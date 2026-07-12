/**
 * Auth.gs
 * =================================================================
 * Manejo completo de autenticación: hash de contraseñas, login,
 * logout, y validación de tokens de sesión.
 *
 * Nota de seguridad: Apps Script no tiene bcrypt disponible. Se usa
 * SHA-256 + salt aleatorio por usuario (vía Utilities.computeDigest,
 * nativo de Apps Script). No es lo más fuerte que existe, pero es
 * consistente con el resto del stack (sin dependencias externas) y
 * muy superior a guardar contraseñas en texto plano.
 * =================================================================
 */

/** Duración de una sesión, en milisegundos (7 días). */
const DURACION_SESION_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Calcula el hash SHA-256 de una contraseña + salt, como string hexadecimal.
 * Se usa tanto al crear un usuario como al validar el login.
 */
function hashearContrasena(contrasenaEnTextoPlano, salt) {
  const bytesDelHash = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    contrasenaEnTextoPlano + salt
  );

  // Utilities.computeDigest devuelve bytes con signo (-128 a 127);
  // hay que normalizarlos a 0–255 antes de convertirlos a hexadecimal.
  return bytesDelHash
    .map(function (byte) {
      const byteSinSigno = (byte + 256) % 256;
      return ("0" + byteSinSigno.toString(16)).slice(-2);
    })
    .join("");
}

/** Genera un salt aleatorio único, uno distinto por usuario. */
function generarSalt() {
  return Utilities.getUuid();
}

/**
 * Valida credenciales contra la hoja Usuarios y, si son correctas,
 * crea una sesión nueva en la hoja Sesiones.
 *
 * Deliberadamente devuelve el MISMO mensaje de error tanto si el
 * usuario no existe como si la contraseña es incorrecta — no hay
 * que darle pistas a quien intenta adivinar credenciales sobre
 * cuál de los dos datos falló.
 */
function iniciarSesionUsuario(payload) {
  const usuario = payload.usuario;
  const contrasena = payload.contrasena;
  const mensajeErrorGenerico = "Usuario o contraseña incorrectos.";

  if (!usuario || !contrasena) {
    throw new Error(mensajeErrorGenerico);
  }

  const hojaUsuarios = obtenerHojaPorNombre("Usuarios");
  const filaUsuario = buscarFilaPorValorDeColumna(hojaUsuarios, "usuario", usuario);

  if (!filaUsuario || filaUsuario.activo === false) {
    throw new Error(mensajeErrorGenerico);
  }

  const hashCalculado = hashearContrasena(contrasena, filaUsuario.salt);
  if (hashCalculado !== filaUsuario.password_hash) {
    throw new Error(mensajeErrorGenerico);
  }

  const token = generarIdUnico();
  const ahora = new Date();
  const expiracion = new Date(ahora.getTime() + DURACION_SESION_MS);

  const hojaSesiones = obtenerHojaPorNombre("Sesiones");
  agregarFilaObjeto(hojaSesiones, {
    token: token,
    id_usuario: filaUsuario.id_usuario,
    fecha_creacion: ahora,
    fecha_expiracion: expiracion,
  });

  return {
    token: token,
    usuario: construirUsuarioPublico(filaUsuario),
  };
}

/**
 * Quita del objeto de usuario todo dato sensible (password_hash, salt)
 * antes de devolverlo al front. Esto se usa en login y se reutiliza
 * en las etapas futuras que devuelvan datos de usuario (dashboard, perfil).
 */
function construirUsuarioPublico(filaUsuario) {
  return {
    id_usuario: filaUsuario.id_usuario,
    nombre: filaUsuario.nombre,
    usuario: filaUsuario.usuario,
    rol: filaUsuario.rol,
    foto_drive_id: filaUsuario.foto_drive_id,
  };
}

/**
 * Valida que un token exista en Sesiones y no esté vencido.
 * La llama Code.gs antes de enrutar cualquier acción protegida.
 */
function validarTokenDeSesion(token) {
  if (!token) {
    throw new Error("Sesión no encontrada. Por favor inicia sesión nuevamente.");
  }

  const hojaSesiones = obtenerHojaPorNombre("Sesiones");
  const filaDeSesion = buscarFilaPorValorDeColumna(hojaSesiones, "token", token);

  if (!filaDeSesion) {
    throw new Error("Sesión inválida. Por favor inicia sesión nuevamente.");
  }

  const fechaDeExpiracion = new Date(filaDeSesion.fecha_expiracion);
  if (fechaDeExpiracion < new Date()) {
    throw new Error("Tu sesión expiró. Por favor inicia sesión nuevamente.");
  }

  return filaDeSesion;
}

/**
 * Invalida una sesión (logout). A diferencia de Usuarios/Clases/Pagos/
 * Planes, las filas de Sesiones SÍ se eliminan físicamente: no son un
 * registro de negocio que deba conservarse, son un dato técnico
 * efímero (igual que borrar una cookie).
 */
function cerrarSesionUsuario(token) {
  const hojaSesiones = obtenerHojaPorNombre("Sesiones");
  const indiceDeFila = buscarIndiceDeFilaPorValorDeColumna(hojaSesiones, "token", token);

  if (indiceDeFila > 0) {
    hojaSesiones.deleteRow(indiceDeFila);
  }

  return { mensaje: "Sesión cerrada correctamente." };
}

/**
 * Obtiene el id_usuario asociado a un token ya validado.
 * Se usa en toda función de negocio que necesite saber "de quién"
 * es la solicitud (dashboard, registrar clase, perfil, etc.).
 */
function obtenerIdUsuarioDesdeToken(token) {
  const hojaSesiones = obtenerHojaPorNombre("Sesiones");
  const filaSesion = buscarFilaPorValorDeColumna(hojaSesiones, "token", token);

  if (!filaSesion) {
    throw new Error("Sesión inválida. Por favor inicia sesión nuevamente.");
  }

  return filaSesion.id_usuario;
}

/**
 * Exige que el token corresponda a un usuario con rol "admin".
 * Es la validación de autorización real: la guarda del front
 * (auth.js → exigirRolAdministrador) solo evita que un alumno VEA
 * la pantalla de admin, pero cualquiera podría intentar llamar a
 * una acción de admin directamente — por eso esta validación tiene
 * que existir también acá, del lado del servidor.
 */
function exigirRolAdministradorBackend(token) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  const filaUsuario = buscarFilaPorValorDeColumna(obtenerHojaPorNombre("Usuarios"), "id_usuario", idUsuario);

  if (!filaUsuario || filaUsuario.rol !== "admin") {
    throw new Error("No tienes permisos de administrador para esta acción.");
  }

  return filaUsuario;
}

/**
 * =================================================================
 * BOOTSTRAP — Crear el primer usuario administrador
 * =================================================================
 * Ejecutar UNA SOLA VEZ manualmente desde el editor de Apps Script,
 * después de haber corrido configurarHojasDelProyecto() (Etapa 2).
 *
 * Antes de ejecutar, edita las tres constantes de abajo con los
 * datos reales del administrador. Después de crear el usuario,
 * se recomienda borrar o cambiar la contraseña de ejemplo por
 * seguridad (no dejar "CAMBIAR_ESTA_CONTRASENA" en producción).
 * =================================================================
 */
function crearUsuarioAdministradorInicial() {
  const nombreDelAdmin = "Nombre del Administrador"; // TODO: editar antes de ejecutar
  const usuarioDeAcceso = "admin"; // TODO: editar antes de ejecutar
  const contrasenaInicial = "CAMBIAR_ESTA_CONTRASENA"; // TODO: editar antes de ejecutar

  const hojaUsuarios = obtenerHojaPorNombre("Usuarios");
  const usuarioYaExiste = buscarFilaPorValorDeColumna(hojaUsuarios, "usuario", usuarioDeAcceso);

  if (usuarioYaExiste) {
    Logger.log('Ya existe un usuario con el nombre de usuario "' + usuarioDeAcceso + '". No se creó nada.');
    return;
  }

  const salt = generarSalt();
  const passwordHash = hashearContrasena(contrasenaInicial, salt);

  agregarFilaObjeto(hojaUsuarios, {
    id_usuario: generarIdUnico(),
    nombre: nombreDelAdmin,
    usuario: usuarioDeAcceso,
    password_hash: passwordHash,
    salt: salt,
    foto_drive_id: "",
    rol: "admin",
    edad: "",
    peso: "",
    altura: "",
    objetivo: "",
    activo: true,
    fecha_creacion: new Date(),
  });

  Logger.log('Usuario administrador creado correctamente. Usuario de acceso: "' + usuarioDeAcceso + '".');
}
