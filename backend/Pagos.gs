/**
 * Pagos.gs
 * =================================================================
 * Lógica de negocio de registro, edición y anulación de pagos.
 *
 * Decisión de diseño: cada pago con clases asociadas genera
 * automáticamente un Plan (bolsa de clases) nuevo. Para poder
 * anular ese plan si el pago se anula por error, se agregó la
 * columna `id_plan_generado` a la hoja Pagos (no estaba en el
 * modelo original aprobado — documentado en la arquitectura).
 * =================================================================
 */

/** Valida que estén presentes los campos obligatorios de un pago. */
function validarCamposDePago(payload) {
  const camposRequeridos = ["fecha", "plan_comprado", "cantidad_clases", "monto", "metodo_pago"];
  camposRequeridos.forEach(function (nombreCampo) {
    if (!payload[nombreCampo]) {
      throw new Error("Falta completar el campo: " + nombreCampo);
    }
  });
}

/**
 * Lógica compartida real de creación de un pago (+ su plan asociado).
 * La usan tanto registrarPago (el propio alumno) como adminRegistrarPago
 * (un admin registrando el pago de otro usuario).
 */
function crearPagoParaUsuario(idUsuario, payload) {
  validarCamposDePago(payload);

  const ahora = new Date();
  const idPago = generarIdUnico();
  const idPlanNuevo = generarIdUnico();

  // 1) Se crea el plan (bolsa de clases) primero, para poder referenciarlo desde el pago.
  agregarFilaObjeto(obtenerHojaPorNombre("Planes"), {
    id_plan: idPlanNuevo,
    id_usuario: idUsuario,
    nombre_plan: payload.plan_comprado,
    clases_compradas: payload.cantidad_clases,
    clases_utilizadas: 0,
    tipo_plan: "",
    anulado: false,
    motivo_anulacion: "",
    fecha_creacion: ahora,
  });

  // 2) Se registra el pago, guardando la referencia al plan que generó.
  agregarFilaObjeto(obtenerHojaPorNombre("Pagos"), {
    id_pago: idPago,
    id_usuario: idUsuario,
    fecha: payload.fecha,
    plan_comprado: payload.plan_comprado,
    cantidad_clases: payload.cantidad_clases,
    monto: payload.monto,
    metodo_pago: payload.metodo_pago,
    observaciones: payload.observaciones || "",
    id_plan_generado: idPlanNuevo,
    anulado: false,
    fecha_registro: ahora,
    fecha_ultima_edicion: ahora,
  });

  return { id_pago: idPago, id_plan: idPlanNuevo };
}

function registrarPago(token, payload) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  return crearPagoParaUsuario(idUsuario, payload);
}

function adminRegistrarPago(token, payload) {
  exigirRolAdministradorBackend(token);
  if (!payload.id_usuario) {
    throw new Error("Falta indicar a qué usuario corresponde el pago.");
  }
  return crearPagoParaUsuario(payload.id_usuario, payload);
}

/**
 * Lógica compartida de edición de un pago. `idUsuarioSolicitante` es
 * null cuando quien edita es un admin (puede editar cualquier pago);
 * cuando es un alumno, se exige que el pago le pertenezca.
 */
function actualizarPagoExistente(idPago, idUsuarioSolicitante, payload, esAdmin) {
  const hojaPagos = obtenerHojaPorNombre("Pagos");
  const filaPago = obtenerFilaConIndicePorValorDeColumna(hojaPagos, "id_pago", idPago);

  if (!filaPago) {
    throw new Error("Pago no encontrado.");
  }
  if (!esAdmin && filaPago.datos.id_usuario !== idUsuarioSolicitante) {
    throw new Error("Pago no encontrado.");
  }
  if (filaPago.datos.anulado === true) {
    throw new Error("No se puede editar un pago anulado.");
  }

  validarCamposDePago(payload);

  actualizarCamposDeFila(hojaPagos, filaPago, {
    fecha: payload.fecha,
    plan_comprado: payload.plan_comprado,
    cantidad_clases: payload.cantidad_clases,
    monto: payload.monto,
    metodo_pago: payload.metodo_pago,
    observaciones: payload.observaciones || "",
    fecha_ultima_edicion: new Date(),
  });

  return { mensaje: "Pago actualizado." };
}

function editarPago(token, payload) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  return actualizarPagoExistente(payload.id_pago, idUsuario, payload, false);
}

function adminEditarPago(token, payload) {
  exigirRolAdministradorBackend(token);
  return actualizarPagoExistente(payload.id_pago, null, payload, true);
}

/**
 * Lógica compartida de anulación de un pago. También anula el plan
 * que ese pago generó (si todavía existe) — así un pago anulado por
 * error no deja clases "flotando" disponibles en el plan del alumno.
 */
function anularPagoExistente(idPago, idUsuarioSolicitante, esAdmin) {
  const hojaPagos = obtenerHojaPorNombre("Pagos");
  const filaPago = obtenerFilaConIndicePorValorDeColumna(hojaPagos, "id_pago", idPago);

  if (!filaPago) {
    throw new Error("Pago no encontrado.");
  }
  if (!esAdmin && filaPago.datos.id_usuario !== idUsuarioSolicitante) {
    throw new Error("Pago no encontrado.");
  }
  if (filaPago.datos.anulado === true) {
    throw new Error("Este pago ya estaba anulado.");
  }

  actualizarCamposDeFila(hojaPagos, filaPago, { anulado: true, fecha_ultima_edicion: new Date() });

  const idPlanGenerado = filaPago.datos.id_plan_generado;
  if (idPlanGenerado) {
    const filaPlan = obtenerFilaConIndicePorValorDeColumna(obtenerHojaPorNombre("Planes"), "id_plan", idPlanGenerado);
    if (filaPlan) {
      actualizarCamposDeFila(obtenerHojaPorNombre("Planes"), filaPlan, {
        anulado: true,
        motivo_anulacion: "Pago anulado",
      });
    }
  }

  return { mensaje: "Pago anulado." };
}

function anularPago(token, payload) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  return anularPagoExistente(payload.id_pago, idUsuario, false);
}

function adminAnularPago(token, payload) {
  exigirRolAdministradorBackend(token);
  return anularPagoExistente(payload.id_pago, null, true);
}

/** Historial de pagos del usuario + el total invertido (solo pagos no anulados). */
function obtenerHistorialPagos(token) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  const pagos = leerHojaComoObjetos(obtenerHojaPorNombre("Pagos")).filter(function (pago) {
    return pago.id_usuario === idUsuario;
  });

  pagos.sort(function (pagoA, pagoB) {
    return new Date(pagoB.fecha) - new Date(pagoA.fecha);
  });

  const totalInvertido = pagos
    .filter(function (pago) { return pago.anulado !== true; })
    .reduce(function (suma, pago) { return suma + (Number(pago.monto) || 0); }, 0);

  return {
    pagos: pagos.map(function (pago) {
      return {
        id_pago: pago.id_pago,
        fecha: pago.fecha,
        plan_comprado: pago.plan_comprado,
        cantidad_clases: pago.cantidad_clases,
        monto: pago.monto,
        metodo_pago: pago.metodo_pago,
        observaciones: pago.observaciones,
        anulado: pago.anulado === true,
      };
    }),
    totalInvertido: totalInvertido,
  };
}
