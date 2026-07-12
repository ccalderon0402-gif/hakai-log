/**
 * Usuarios.gs
 * =================================================================
 * Lógica de negocio relacionada a usuarios: dashboard, perfil,
 * administración de usuarios (crear/editar/dar de baja).
 * =================================================================
 */

/**
 * Arma todos los datos que necesita la vista de Dashboard en una
 * sola llamada: datos del usuario, su plan activo (si tiene) y su
 * última clase registrada (si tiene).
 *
 * Devuelve `plan: null` y `ultimaClase: null` cuando corresponde
 * (usuario nuevo sin plan comprado todavía, o sin clases aún) —
 * la vista se encarga de mostrar el estado vacío apropiado.
 */
function obtenerDatosDashboard(token) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);

  const hojaUsuarios = obtenerHojaPorNombre("Usuarios");
  const filaUsuario = buscarFilaPorValorDeColumna(hojaUsuarios, "id_usuario", idUsuario);

  if (!filaUsuario) {
    throw new Error("Usuario no encontrado.");
  }

  const planActivo = obtenerPlanActivoDeUsuario(idUsuario); // definida en Clases.gs
  const ultimaClase = obtenerUltimaClaseDeUsuario(idUsuario); // definida en Clases.gs

  return {
    usuario: construirUsuarioPublico(filaUsuario),
    plan: planActivo,
    ultimaClase: ultimaClase,
  };
}

/** Devuelve los datos de perfil del usuario dueño del token (informativos + foto). */
function obtenerPerfilUsuario(token) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  const filaUsuario = buscarFilaPorValorDeColumna(obtenerHojaPorNombre("Usuarios"), "id_usuario", idUsuario);

  if (!filaUsuario) {
    throw new Error("Usuario no encontrado.");
  }

  return {
    nombre: filaUsuario.nombre,
    usuario: filaUsuario.usuario,
    foto_drive_id: filaUsuario.foto_drive_id,
    edad: filaUsuario.edad,
    peso: filaUsuario.peso,
    altura: filaUsuario.altura,
    objetivo: filaUsuario.objetivo,
  };
}

/** Actualiza los datos informativos del perfil (no toca credenciales ni rol). */
function actualizarPerfil(token, payload) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  const hojaUsuarios = obtenerHojaPorNombre("Usuarios");
  const filaUsuario = obtenerFilaConIndicePorValorDeColumna(hojaUsuarios, "id_usuario", idUsuario);

  if (!filaUsuario) {
    throw new Error("Usuario no encontrado.");
  }

  actualizarCamposDeFila(hojaUsuarios, filaUsuario, {
    edad: payload.edad || "",
    peso: payload.peso || "",
    altura: payload.altura || "",
    objetivo: payload.objetivo || "",
  });

  return { mensaje: "Perfil actualizado." };
}

/** Lista todos los usuarios (activos e inactivos) — solo accesible para admins. */
function adminListarUsuarios(token) {
  exigirRolAdministradorBackend(token);

  const usuarios = leerHojaComoObjetos(obtenerHojaPorNombre("Usuarios"));
  return usuarios.map(function (usuario) {
    return {
      id_usuario: usuario.id_usuario,
      nombre: usuario.nombre,
      usuario: usuario.usuario,
      rol: usuario.rol,
      activo: usuario.activo === true,
    };
  });
}

/** Crea un usuario nuevo (alumno o admin) con contraseña inicial. */
function adminCrearUsuario(token, payload) {
  exigirRolAdministradorBackend(token);

  const camposRequeridos = ["nombre", "usuario", "contrasena", "rol"];
  camposRequeridos.forEach(function (nombreCampo) {
    if (!payload[nombreCampo]) {
      throw new Error("Falta completar el campo: " + nombreCampo);
    }
  });

  const hojaUsuarios = obtenerHojaPorNombre("Usuarios");
  const yaExisteEseUsuario = buscarFilaPorValorDeColumna(hojaUsuarios, "usuario", payload.usuario);
  if (yaExisteEseUsuario) {
    throw new Error("Ya existe un usuario con ese nombre de usuario.");
  }

  const salt = generarSalt();
  const passwordHash = hashearContrasena(payload.contrasena, salt);
  const idUsuarioNuevo = generarIdUnico();

  agregarFilaObjeto(hojaUsuarios, {
    id_usuario: idUsuarioNuevo,
    nombre: payload.nombre,
    usuario: payload.usuario,
    password_hash: passwordHash,
    salt: salt,
    foto_drive_id: "",
    rol: payload.rol,
    edad: "",
    peso: "",
    altura: "",
    objetivo: "",
    activo: true,
    fecha_creacion: new Date(),
  });

  return { id_usuario: idUsuarioNuevo };
}

/**
 * Edita nombre, rol o estado activo/inactivo de un usuario.
 * "Dar de baja" es poner activo=false — nunca se borra la fila,
 * como quedó definido en la arquitectura (sin eliminación física).
 */
function adminEditarUsuario(token, payload) {
  exigirRolAdministradorBackend(token);

  const hojaUsuarios = obtenerHojaPorNombre("Usuarios");
  const filaUsuario = obtenerFilaConIndicePorValorDeColumna(hojaUsuarios, "id_usuario", payload.id_usuario);

  if (!filaUsuario) {
    throw new Error("Usuario no encontrado.");
  }

  const camposAActualizar = {};
  if (payload.nombre !== undefined) camposAActualizar.nombre = payload.nombre;
  if (payload.rol !== undefined) camposAActualizar.rol = payload.rol;
  if (payload.activo !== undefined) camposAActualizar.activo = payload.activo;

  actualizarCamposDeFila(hojaUsuarios, filaUsuario, camposAActualizar);
  return { mensaje: "Usuario actualizado." };
}

/**
 * Ajuste manual de clases_compradas del plan activo de un usuario
 * (brief original: "Modificar cantidad de clases disponibles").
 */
function adminAjustarClasesDisponibles(token, payload) {
  exigirRolAdministradorBackend(token);

  if (!payload.id_usuario || payload.clases_compradas === undefined) {
    throw new Error("Faltan datos para ajustar el plan.");
  }

  const filaPlan = obtenerFilaPlanActivaConIndice(payload.id_usuario);
  if (!filaPlan) {
    throw new Error("Este usuario no tiene un plan activo para ajustar.");
  }

  actualizarCamposDeFila(obtenerHojaPorNombre("Planes"), filaPlan, {
    clases_compradas: payload.clases_compradas,
  });

  return { mensaje: "Plan actualizado." };
}

/** Estadísticas generales del negocio (no de un usuario en particular). */
function adminObtenerEstadisticasGenerales(token) {
  exigirRolAdministradorBackend(token);

  const usuarios = leerHojaComoObjetos(obtenerHojaPorNombre("Usuarios"));
  const clasesNoAnuladas = leerHojaComoObjetos(obtenerHojaPorNombre("Clases")).filter(function (clase) {
    return clase.anulada !== true;
  });
  const pagosNoAnulados = leerHojaComoObjetos(obtenerHojaPorNombre("Pagos")).filter(function (pago) {
    return pago.anulado !== true;
  });

  return {
    totalAlumnosActivos: usuarios.filter(function (usuario) {
      return usuario.rol === "alumno" && usuario.activo === true;
    }).length,
    totalClasesRegistradas: clasesNoAnuladas.length,
    totalIngresos: pagosNoAnulados.reduce(function (suma, pago) {
      return suma + (Number(pago.monto) || 0);
    }, 0),
  };
}
