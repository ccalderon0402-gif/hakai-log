/**
 * components/image-upload.js
 * ---------------------------------------------------------------
 * Selección, compresión y subida de la foto de perfil. La
 * compresión ocurre en el navegador (canvas) ANTES de mandar nada
 * al backend, para no cargar el Sheet/Drive con fotos pesadas ni
 * hacer esperar de más al usuario con su conexión móvil.
 * ---------------------------------------------------------------
 */

import { llamarBackend } from "../api.js";
import { mostrarToast } from "./toast.js";

const TAMANO_MAXIMO_PX = 512;
const CALIDAD_JPEG = 0.85;

/**
 * Conecta un <input type="file"> para que, al elegir una imagen,
 * la comprima, la suba, y avise al callback con el nuevo foto_drive_id.
 */
export function configurarSelectorDeFoto(inputArchivo, alSubirCorrectamente) {
  inputArchivo.addEventListener("change", async () => {
    const archivoSeleccionado = inputArchivo.files[0];
    if (!archivoSeleccionado) return;

    try {
      const { base64Data, tipoMime } = await comprimirYConvertirABase64(archivoSeleccionado);
      const resultado = await llamarBackend("subirFotoPerfil", { base64Data, tipoMime });
      alSubirCorrectamente(resultado.foto_drive_id);
      mostrarToast("Foto de perfil actualizada");
    } catch (error) {
      mostrarToast(error.message, "error");
    }
  });
}

/** Redimensiona la imagen a un máximo de 512px de lado y la convierte a base64 JPEG. */
function comprimirYConvertirABase64(archivo) {
  return new Promise((resolve, reject) => {
    const lectorDeArchivo = new FileReader();

    lectorDeArchivo.onload = () => {
      const imagen = new Image();

      imagen.onload = () => {
        const escala = Math.min(1, TAMANO_MAXIMO_PX / Math.max(imagen.width, imagen.height));
        const canvas = document.createElement("canvas");
        canvas.width = imagen.width * escala;
        canvas.height = imagen.height * escala;

        canvas.getContext("2d").drawImage(imagen, 0, 0, canvas.width, canvas.height);

        const dataUrlComprimida = canvas.toDataURL("image/jpeg", CALIDAD_JPEG);
        const base64Data = dataUrlComprimida.split(",")[1];

        resolve({ base64Data, tipoMime: "image/jpeg" });
      };

      imagen.onerror = () => reject(new Error("No se pudo procesar la imagen."));
      imagen.src = lectorDeArchivo.result;
    };

    lectorDeArchivo.onerror = () => reject(new Error("No se pudo leer el archivo."));
    lectorDeArchivo.readAsDataURL(archivo);
  });
}
