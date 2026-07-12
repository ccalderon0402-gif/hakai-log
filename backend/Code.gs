/**
 * Code.gs
 * =================================================================
 * Router principal del backend de Hakai Log (Google Apps Script).
 *
 * Toda solicitud del front llega acá vía doPost() con un cuerpo:
 *   { action: "nombreDeAccion", token: "...", payload: {...} }
 *
 * Este archivo SOLO enruta. La lógica de negocio real vive en
 * Auth.gs, Usuarios.gs, Clases.gs, Pagos.gs y Archivos.gs.
 * =================================================================
 */

function doPost(peticionHttp) {
  let cuerpoSolicitud;

  try {
    cuerpoSolicitud = JSON.parse(peticionHttp.postData.contents);
  } catch (errorDeParseo) {
    return construirRespuestaJson({ ok: false, error: "Solicitud mal formada." });
  }

  const accion = cuerpoSolicitud.action;
  const token = cuerpoSolicitud.token;
  const payload = cuerpoSolicitud.payload || {};

  try {
    const datosDeRespuesta = enrutarAccion(accion, token, payload);
    return construirRespuestaJson({ ok: true, data: datosDeRespuesta });
  } catch (errorDeNegocio) {
    return construirRespuestaJson({ ok: false, error: errorDeNegocio.message });
  }
}

function enrutarAccion(nombreDeAccion, token, payload) {
  const accionesSinSesion = ["login"];

  if (accionesSinSesion.indexOf(nombreDeAccion) === -1) {
    validarTokenDeSesion(token);
  }

  switch (nombreDeAccion) {
    // ---------- Autenticación (Etapa 3) ----------
    case "login":
      return iniciarSesionUsuario(payload);
    case "logout":
      return cerrarSesionUsuario(token);

    // ---------- Configuración editable (Etapa 2) ----------
    case "getConfig":
      return obtenerConfiguracionGeneral();

    // ---------- Dashboard (Etapa 4) ----------
    case "getDashboard":
      return obtenerDatosDashboard(token);

    // ---------- Clases (Etapa 5 y 6) ----------
    case "registrarClase":
      return registrarClase(token, payload);
    case "editarClase":
      return editarClase(token, payload);
    case "anularClase":
      return anularClase(token, payload);
    case "getHistorial":
      return obtenerHistorialClases(token);

    // ---------- Pagos (Etapa 7) ----------
    case "registrarPago":
      return registrarPago(token, payload);
    case "editarPago":
      return editarPago(token, payload);
    case "anularPago":
      return anularPago(token, payload);
    case "getPagos":
      return obtenerHistorialPagos(token);

    // ---------- Perfil (Etapa 8) ----------
    case "getPerfil":
      return obtenerPerfilUsuario(token);
    case "actualizarPerfil":
      return actualizarPerfil(token, payload);
    case "subirFotoPerfil":
      return subirFotoPerfil(token, payload);

    // ---------- Estadísticas (Etapa 9) ----------
    case "getEstadisticas":
      return obtenerEstadisticasUsuario(token);

    // ---------- Administrador (Etapa 10) ----------
    case "adminListarUsuarios":
      return adminListarUsuarios(token);
    case "adminCrearUsuario":
      return adminCrearUsuario(token, payload);
    case "adminEditarUsuario":
      return adminEditarUsuario(token, payload);
    case "adminAjustarClasesDisponibles":
      return adminAjustarClasesDisponibles(token, payload);
    case "adminRegistrarPago":
      return adminRegistrarPago(token, payload);
    case "adminEditarPago":
      return adminEditarPago(token, payload);
    case "adminAnularPago":
      return adminAnularPago(token, payload);
    case "adminGetEstadisticasGenerales":
      return adminObtenerEstadisticasGenerales(token);

    default:
      throw new Error('Acción desconocida: "' + nombreDeAccion + '".');
  }
}

function construirRespuestaJson(objetoRespuesta) {
  return ContentService
    .createTextOutput(JSON.stringify(objetoRespuesta))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * =================================================================
 * SETUP — Creación automática de la estructura del Sheet
 * =================================================================
 * Ejecutar UNA SOLA VEZ manualmente desde el editor de Apps Script.
 * =================================================================
 */
function configurarHojasDelProyecto() {
  const libroActivo = SpreadsheetApp.getActiveSpreadsheet();

  const definicionDeHojas = {
    Usuarios: [
      "id_usuario", "nombre", "usuario", "password_hash", "salt", "foto_drive_id",
      "rol", "edad", "peso", "altura", "objetivo", "activo", "fecha_creacion",
    ],
    Planes: [
      "id_plan", "id_usuario", "nombre_plan", "clases_compradas", "clases_utilizadas",
      "tipo_plan", "anulado", "motivo_anulacion", "fecha_creacion",
    ],
    Clases: [
      "id_clase", "id_usuario", "id_plan", "fecha", "hora", "tipo_entrenamiento",
      "duracion_minutos", "estado_animo", "notas", "anulada",
      "fecha_registro", "fecha_ultima_edicion",
    ],
    Pagos: [
      "id_pago", "id_usuario", "fecha", "plan_comprado", "cantidad_clases", "monto",
      "metodo_pago", "observaciones", "id_plan_generado", "anulado",
      "fecha_registro", "fecha_ultima_edicion",
    ],
    Sesiones: [
      "token", "id_usuario", "fecha_creacion", "fecha_expiracion",
    ],
    Config: [
      "clave", "valor",
    ],
  };

  Object.keys(definicionDeHojas).forEach(function (nombreDeHoja) {
    let hoja = libroActivo.getSheetByName(nombreDeHoja);

    if (!hoja) {
      hoja = libroActivo.insertSheet(nombreDeHoja);
    }

    const encabezados = definicionDeHojas[nombreDeHoja];
    const filaDeEncabezadosYaExiste = hoja.getRange(1, 1).getValue() !== "";

    if (!filaDeEncabezadosYaExiste) {
      hoja.getRange(1, 1, 1, encabezados.length).setValues([encabezados]);
      hoja.setFrozenRows(1);
    }
  });

  poblarConfigInicialSiEstaVacia(libroActivo.getSheetByName("Config"));

  Logger.log("Estructura de Hakai Log creada/verificada correctamente.");
}

function poblarConfigInicialSiEstaVacia(hojaConfig) {
  const tieneFilasDeDatos = hojaConfig.getLastRow() > 1;
  if (tieneFilasDeDatos) return;

  const valoresIniciales = [
    ["tipos_entrenamiento", "MMA,Boxeo,Kickboxing,Muay Thai,Jiu Jitsu,Open Mat,Otro"],
    ["metodos_pago", "Transferencia,Efectivo,Débito,Crédito,Otro"],
    ["duraciones_clase_minutos", "60,90,120"],
    ["objetivos_perfil", "Recreativo,Bajar peso,Mejorar condición física,Competencia,Defensa personal"],
  ];

  hojaConfig.getRange(2, 1, valoresIniciales.length, 2).setValues(valoresIniciales);
}
