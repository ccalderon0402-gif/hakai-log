/**
 * Archivos.gs
 * =================================================================
 * Manejo de subida de imágenes (foto de perfil) a Google Drive.
 * El front envía la imagen ya comprimida en base64 (ver
 * components/image-upload.js); acá se decodifica, se guarda como
 * archivo en una carpeta fija del Drive del dueño del Sheet, y se
 * guarda su ID en Usuarios.foto_drive_id.
 * =================================================================
 */

const NOMBRE_CARPETA_RAIZ = "HakaiLog";
const NOMBRE_SUBCARPETA_FOTOS = "fotos-perfil";

/** Devuelve (creándola si hace falta) la carpeta HakaiLog/fotos-perfil. */
function obtenerOCrearCarpetaFotosPerfil() {
  const carpetaRaiz = obtenerOCrearCarpeta(DriveApp.getRootFolder(), NOMBRE_CARPETA_RAIZ);
  return obtenerOCrearCarpeta(carpetaRaiz, NOMBRE_SUBCARPETA_FOTOS);
}

function obtenerOCrearCarpeta(carpetaPadre, nombreCarpeta) {
  const carpetasExistentes = carpetaPadre.getFoldersByName(nombreCarpeta);
  if (carpetasExistentes.hasNext()) {
    return carpetasExistentes.next();
  }
  return carpetaPadre.createFolder(nombreCarpeta);
}

/**
 * Sube una foto de perfil nueva, reemplazando la anterior si existía.
 * payload: { base64Data, tipoMime }
 */
function subirFotoPerfil(token, payload) {
  const idUsuario = obtenerIdUsuarioDesdeToken(token);

  if (!payload.base64Data || !payload.tipoMime) {
    throw new Error("No se recibió ninguna imagen.");
  }

  const bytesDecodificados = Utilities.base64Decode(payload.base64Data);
  const blobDeImagen = Utilities.newBlob(bytesDecodificados, payload.tipoMime, "foto-perfil-" + idUsuario);

  const carpetaDestino = obtenerOCrearCarpetaFotosPerfil();
  eliminarFotoDePerfilAnteriorSiExiste(idUsuario);

  const archivoNuevo = carpetaDestino.createFile(blobDeImagen);
  archivoNuevo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  const hojaUsuarios = obtenerHojaPorNombre("Usuarios");
  const filaUsuario = obtenerFilaConIndicePorValorDeColumna(hojaUsuarios, "id_usuario", idUsuario);
  actualizarCamposDeFila(hojaUsuarios, filaUsuario, { foto_drive_id: archivoNuevo.getId() });

  return { foto_drive_id: archivoNuevo.getId() };
}

/** Manda a la papelera la foto anterior del usuario, si tenía una. */
function eliminarFotoDePerfilAnteriorSiExiste(idUsuario) {
  const filaUsuario = buscarFilaPorValorDeColumna(obtenerHojaPorNombre("Usuarios"), "id_usuario", idUsuario);
  const idFotoAnterior = filaUsuario ? filaUsuario.foto_drive_id : null;

  if (!idFotoAnterior) return;

  try {
    DriveApp.getFileById(idFotoAnterior).setTrashed(true);
  } catch (errorAlBorrar) {
    // Si el archivo ya no existe o no se puede acceder, no bloqueamos
    // la subida de la foto nueva por esto — se ignora silenciosamente.
  }
}
