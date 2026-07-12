/**
 * Clases.gs
 * =================================================================
 * Lógica de negocio de registro, edición, anulación e historial
 * de clases, incluyendo el descuento automático sobre el plan activo.
 *
 * Nota de organización: la lógica de "plan activo" vive acá y no en
 * un archivo Planes.gs aparte, porque la arquitectura no define una
 * hoja de cálculo con acciones propias para Planes — sus datos solo
 * se leen/actualizan como consecuencia de acciones sobre Clases y
 * Pagos.
 * =================================================================
 */

/**
 * Devuelve el plan activo (no anulado) más reciente de un usuario,
 * en formato "resumen" listo para el dashboard — no expone la fila
 * cruda de Sheets. Devuelve null si el usuario no tiene plan.
 */
function obtenerPlanActivoDeUsuario(idUsuario) {
  const filaPlan = obtenerFilaPlanActivaConIndice(idUsuario);
  if (!filaPlan) return null;

  const compradas = Number(filaPlan.datos.clases_compradas) || 0;
  const utilizadas = Number(filaPlan.datos.clases_utilizadas) || 0;

  return {
    id_plan: filaPlan.datos.id_plan,
    nombre_plan: filaPlan.datos.nombre_plan,
    clases_compradas: compradas,
    clases_utilizadas: utilizadas,
    clases_disponibles: compradas - utilizadas,
  };
}

/**
 * Versión "cruda" (con índice de fila) del plan activo más reciente
 * de un usuario. La usan las funciones que necesitan MODIFICAR el
 * plan (registrar clase, anular clase), no solo leerlo.
 */
function obtenerFilaPlanActivaConIndice(idUsuario) {
  const hojaPlanes = obtenerHojaPorNombre("Planes");
  const valores = hojaPlanes.getDataRange().getValues();
  const encabezados = valores[0];

  const indiceUsuario = encabezados.indexOf("id_usuario");
  const indiceAnulado = encabezados.indexOf("anulado");
  const indiceFechaCreacion = encabezados.indexOf("fecha_creacion");

  let mejorFila = null;
  let mejorIndiceDeFila = -1;

  for (let numeroDeFila = 1; numeroDeFila < valores.length; numeroDeFila++) {
    const fila = valores[numeroDeFila];
    const esDelUsuario = fila[indiceUsuario] === idUsuario;
    const noEstaAnulado = fila[indiceAnulado] !== true;

    if (esDelUsuario && noEstaAnulado) {
      const esMasReciente = !mejorFila || fila[indiceFechaCreacion] > mejorFila[indiceFechaCreacion];
      if (esMasReciente) {
        mejorFila = fila;
        mejorIndiceDeFila = numeroDeFila + 1;
      }
    }
  }

  if (!mejorFila) return null;

  const objetoDatos = {};
  encabezados.forEach(function (nombreColumna, indice) {
    objetoDatos[nombreColumna] = mejorFila[indice];
  });

  return { indiceDeFila: mejorIndiceDeFila, encabezados: encabezados, datos: objetoDatos };
}

/**
 * Suma (o resta, con delta negativo) clases_utilizadas al plan indicado.
 * Se usa al registrar una clase (+1) y al anular una (-1, "se devuelve
 * la clase al plan", tal como quedó definido en la arquitectura).
 */
function incrementarClasesUtilizadasDelPlan(filaPlanConIndice, delta) {
  const hojaPlanes = obtenerHojaPorNombre("Planes");
  const indiceColumna = filaPlanConIndice.encabezados.indexOf("clases_utilizadas") + 1;
  const valorActual = Number(filaPlanConIndice.datos.clases_utilizadas) || 0;
  hojaPlanes.getRange(filaPlanConIndice.indiceDeFila, indiceColumna).setValue(valorActual + delta);
}

/** Devuelve la última clase registrada (no anulada) de un usuario, o null. */
function obtenerUltimaClaseDeUsuario(idUsuario) {
  const clasesDelUsuario = obtenerClasesDeUsuarioOrdenadas(idUsuario, true);
  if (clasesDelUsuario.length === 0) return null;

  const ultimaClase = clasesDelUsuario[0];
  return {
    fecha: ultimaClase.fecha,
    tipo_entrenamiento: ultimaClase.tipo_entrenamiento,
    estado_animo: ultimaClase.estado_animo,
  };
}

/** Lee y ordena (más reciente primero) las clases de un usuario. */
function obtenerClasesDeUsuarioOrdenadas(idUsuario, soloNoAnuladas) {
  const clases = leerHojaComoObjetos(obtenerHojaPorNombre("Clases")).filter(function (clase) {
    const esDelUsuario = clase.id_usuario === idUsuario;
    return soloNoAnuladas ? esDelUsuario && clase.anulada !== true : esDelUsuario;
  });

  clases.sort(function (claseA, claseB) {
    const fechaHoraA = new Date(claseA.fecha + "T" + (claseA.hora || "00:00"));
    const fechaHoraB = new Date(claseB.fecha + "T" + (claseB.hora || "00:00"));
    return fechaHoraB - fechaHoraA;
  });

  return clases;
}

/** Valida que estén presentes los campos obligatorios de una clase. */
function validarCamposDeClase(payload) {
  const camposRequeridos = ["fecha", "hora", "tipo_entrenamiento", "duracion_minutos", "estado_animo"];
  camposRequeridos.forEach(function (nombreCampo) {
    if (!payload[nombreCampo]) {
      throw new Error("Falta completar el campo: " + nombreCampo);
    }
  });
}

/**
 * Registra una clase nueva para el usuario dueño del token y
 * descuenta automáticamente una clase de su plan activo.
 */
function registrarClase(token, payload) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  validarCamposDeClase(payload);

  const filaPlanActivo = obtenerFilaPlanActivaConIndice(idUsuario);
  if (!filaPlanActivo) {
    throw new Error("No tienes un plan activo. Registra un pago antes de anotar una clase.");
  }

  const clasesDisponibles =
    (Number(filaPlanActivo.datos.clases_compradas) || 0) - (Number(filaPlanActivo.datos.clases_utilizadas) || 0);

  if (clasesDisponibles <= 0) {
    throw new Error("No te quedan clases disponibles en tu plan actual.");
  }

  const idClaseNueva = generarIdUnico();
  const ahora = new Date();

  agregarFilaObjeto(obtenerHojaPorNombre("Clases"), {
    id_clase: idClaseNueva,
    id_usuario: idUsuario,
    id_plan: filaPlanActivo.datos.id_plan,
    fecha: payload.fecha,
    hora: payload.hora,
    tipo_entrenamiento: payload.tipo_entrenamiento,
    duracion_minutos: payload.duracion_minutos,
    estado_animo: payload.estado_animo,
    notas: payload.notas || "",
    anulada: false,
    fecha_registro: ahora,
    fecha_ultima_edicion: ahora,
  });

  incrementarClasesUtilizadasDelPlan(filaPlanActivo, 1);

  return { id_clase: idClaseNueva };
}

/**
 * Devuelve todas las clases del usuario (incluidas las anuladas,
 * para que el historial sea completo), ordenadas de más reciente
 * a más antigua.
 */
function obtenerHistorialClases(token) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  const clases = obtenerClasesDeUsuarioOrdenadas(idUsuario, false);

  return clases.map(function (clase) {
    return {
      id_clase: clase.id_clase,
      fecha: clase.fecha,
      hora: clase.hora,
      tipo_entrenamiento: clase.tipo_entrenamiento,
      duracion_minutos: clase.duracion_minutos,
      estado_animo: clase.estado_animo,
      notas: clase.notas,
      anulada: clase.anulada === true,
    };
  });
}

/**
 * Edita una clase existente (siempre que sea del usuario dueño del
 * token y no esté anulada). No permite editar id_plan ni anulada
 * directamente — para eso existe anularClase.
 */
function editarClase(token, payload) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  const hojaClases = obtenerHojaPorNombre("Clases");
  const filaClase = obtenerFilaConIndicePorValorDeColumna(hojaClases, "id_clase", payload.id_clase);

  if (!filaClase || filaClase.datos.id_usuario !== idUsuario) {
    throw new Error("Clase no encontrada.");
  }
  if (filaClase.datos.anulada === true) {
    throw new Error("No se puede editar una clase anulada.");
  }

  validarCamposDeClase(payload);

  actualizarCamposDeFila(hojaClases, filaClase, {
    fecha: payload.fecha,
    hora: payload.hora,
    tipo_entrenamiento: payload.tipo_entrenamiento,
    duracion_minutos: payload.duracion_minutos,
    estado_animo: payload.estado_animo,
    notas: payload.notas || "",
    fecha_ultima_edicion: new Date(),
  });

  return { mensaje: "Clase actualizada." };
}

/**
 * Anula una clase (nunca se borra físicamente) y devuelve el cupo
 * al plan correspondiente, restando 1 a clases_utilizadas — si ese
 * plan ya no existe (fue anulado a su vez), simplemente se omite
 * ese paso sin que falle la anulación de la clase.
 */
function anularClase(token, payload) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  const hojaClases = obtenerHojaPorNombre("Clases");
  const filaClase = obtenerFilaConIndicePorValorDeColumna(hojaClases, "id_clase", payload.id_clase);

  if (!filaClase || filaClase.datos.id_usuario !== idUsuario) {
    throw new Error("Clase no encontrada.");
  }
  if (filaClase.datos.anulada === true) {
    throw new Error("Esta clase ya estaba anulada.");
  }

  actualizarCamposDeFila(hojaClases, filaClase, { anulada: true, fecha_ultima_edicion: new Date() });

  const filaPlan = obtenerFilaConIndicePorValorDeColumna(obtenerHojaPorNombre("Planes"), "id_plan", filaClase.datos.id_plan);
  if (filaPlan) {
    incrementarClasesUtilizadasDelPlan(filaPlan, -1);
  }

  return { mensaje: "Clase anulada." };
}

/**
 * Arma las estadísticas del usuario: totales, promedios, y los
 * conteos por tipo de entrenamiento y día de la semana (estos
 * últimos se usan para los gráficos de barras en el front).
 */
function obtenerEstadisticasUsuario(token) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);
  const clases = obtenerClasesDeUsuarioOrdenadas(idUsuario, true);

  if (clases.length === 0) {
    return {
      totalHistorico: 0,
      clasesEsteMes: 0,
      promedioSemanal: 0,
      diaQueMasEntrena: null,
      tipoFavorito: null,
      totalHoras: 0,
      clasesPorTipo: {},
    };
  }

  const ahora = new Date();
  const inicioDeMesActual = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

  const clasesEsteMes = clases.filter(function (clase) {
    return new Date(clase.fecha) >= inicioDeMesActual;
  }).length;

  const totalMinutos = clases.reduce(function (suma, clase) {
    return suma + (Number(clase.duracion_minutos) || 0);
  }, 0);
  const totalHoras = Math.round((totalMinutos / 60) * 10) / 10;

  const nombresDeDias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const conteoPorDiaDeSemana = contarPorClave(clases, function (clase) {
    return nombresDeDias[new Date(clase.fecha + "T00:00:00").getDay()];
  });

  const conteoPorTipo = contarPorClave(clases, function (clase) {
    return clase.tipo_entrenamiento;
  });

  const fechaDePrimeraClase = clases.reduce(function (fechaMinima, clase) {
    const fechaDeLaClase = new Date(clase.fecha);
    return fechaDeLaClase < fechaMinima ? fechaDeLaClase : fechaMinima;
  }, new Date(clases[0].fecha));

  const semanasTranscurridas = Math.max(1, Math.ceil((ahora - fechaDePrimeraClase) / (7 * 24 * 60 * 60 * 1000)));
  const promedioSemanal = Math.round((clases.length / semanasTranscurridas) * 10) / 10;

  return {
    totalHistorico: clases.length,
    clasesEsteMes: clasesEsteMes,
    promedioSemanal: promedioSemanal,
    diaQueMasEntrena: obtenerClaveConMasApariciones(conteoPorDiaDeSemana),
    tipoFavorito: obtenerClaveConMasApariciones(conteoPorTipo),
    totalHoras: totalHoras,
    clasesPorTipo: conteoPorTipo,
  };
}

/** Cuenta apariciones agrupando por el resultado de `funcionDeClave` sobre cada elemento. */
function contarPorClave(elementos, funcionDeClave) {
  const conteo = {};
  elementos.forEach(function (elemento) {
    const clave = funcionDeClave(elemento);
    conteo[clave] = (conteo[clave] || 0) + 1;
  });
  return conteo;
}

/** Devuelve la clave con el valor más alto de un objeto de conteos, o null si está vacío. */
function obtenerClaveConMasApariciones(objetoDeConteo) {
  let mejorClave = null;
  let mejorValor = -1;

  Object.keys(objetoDeConteo).forEach(function (clave) {
    if (objetoDeConteo[clave] > mejorValor) {
      mejorValor = objetoDeConteo[clave];
      mejorClave = clave;
    }
  });

  return mejorClave;
}
