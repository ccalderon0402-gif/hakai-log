/**
 * Utils.gs
 * =================================================================
 * Helpers compartidos entre todos los archivos del backend, sobre
 * todo para leer/escribir hojas de Sheets como si fueran tablas
 * (arrays de objetos) en vez de manipular rangos a mano en cada función.
 * =================================================================
 */

/** Devuelve la hoja por nombre, o lanza un error claro si no existe. */
function obtenerHojaPorNombre(nombreDeHoja) {
  const hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombreDeHoja);
  if (!hoja) {
    throw new Error(`No existe la hoja "${nombreDeHoja}". Ejecuta configurarHojasDelProyecto() primero.`);
  }
  return hoja;
}

/**
 * Lee una hoja completa y la devuelve como array de objetos,
 * usando la primera fila como nombres de columna.
 */
function leerHojaComoObjetos(hoja) {
  const valores = hoja.getDataRange().getValues();
  const encabezados = valores[0];
  const filasDeDatos = valores.slice(1);

  return filasDeDatos.map(function (fila) {
    const objetoFila = {};
    encabezados.forEach(function (nombreColumna, indice) {
      objetoFila[nombreColumna] = fila[indice];
    });
    return objetoFila;
  });
}

/**
 * Busca la primera fila donde una columna coincide con un valor dado.
 * Devuelve el objeto de la fila, o null si no se encuentra.
 */
function buscarFilaPorValorDeColumna(hoja, nombreColumna, valorBuscado) {
  const filas = leerHojaComoObjetos(hoja);
  return filas.find(function (fila) {
    return fila[nombreColumna] === valorBuscado;
  }) || null;
}

/**
 * Busca el índice de fila (1-based, contando el encabezado) donde una
 * columna coincide con un valor dado. Devuelve -1 si no se encuentra.
 * Se usa para operaciones que necesitan modificar una fila puntual
 * (ej. borrar una sesión vencida, marcar un registro como anulado).
 */
function buscarIndiceDeFilaPorValorDeColumna(hoja, nombreColumna, valorBuscado) {
  const valores = hoja.getDataRange().getValues();
  const encabezados = valores[0];
  const indiceColumna = encabezados.indexOf(nombreColumna);

  for (let numeroDeFila = 1; numeroDeFila < valores.length; numeroDeFila++) {
    if (valores[numeroDeFila][indiceColumna] === valorBuscado) {
      return numeroDeFila + 1; // +1 porque las filas de Sheets son 1-based y hay que contar el encabezado
    }
  }
  return -1;
}

/** Devuelve el array de encabezados (nombres de columna) de una hoja. */
function obtenerEncabezados(hoja) {
  return hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0];
}

/**
 * Agrega una fila nueva a partir de un objeto, respetando el orden de
 * columnas real de la hoja (no el orden en que se escriben las llaves
 * del objeto). Cualquier columna no presente en el objeto queda vacía.
 */
function agregarFilaObjeto(hoja, objetoDeDatos) {
  const encabezados = obtenerEncabezados(hoja);
  const filaAInsertar = encabezados.map(function (nombreColumna) {
    const valor = objetoDeDatos[nombreColumna];
    return valor !== undefined ? valor : "";
  });
  hoja.appendRow(filaAInsertar);
}

/** Genera un ID único simple, suficiente para claves primarias en Sheets. */
function generarIdUnico() {
  return Utilities.getUuid();
}

/**
 * Busca una fila por el valor de una columna y devuelve tanto sus
 * datos como su índice de fila real en el Sheet — a diferencia de
 * buscarFilaPorValorDeColumna (que solo lee), esta versión se usa
 * cuando después hay que MODIFICAR esa fila.
 */
function obtenerFilaConIndicePorValorDeColumna(hoja, nombreColumna, valorBuscado) {
  const valores = hoja.getDataRange().getValues();
  const encabezados = valores[0];
  const indiceColumna = encabezados.indexOf(nombreColumna);

  for (let numeroDeFila = 1; numeroDeFila < valores.length; numeroDeFila++) {
    if (valores[numeroDeFila][indiceColumna] === valorBuscado) {
      const objetoDatos = {};
      encabezados.forEach(function (columna, indice) {
        objetoDatos[columna] = valores[numeroDeFila][indice];
      });
      return { indiceDeFila: numeroDeFila + 1, encabezados: encabezados, datos: objetoDatos };
    }
  }
  return null;
}

/**
 * Actualiza uno o más campos de una fila ya localizada (con
 * obtenerFilaConIndicePorValorDeColumna). Solo toca las columnas
 * presentes en `camposAActualizar`; el resto de la fila no se modifica.
 */
function actualizarCamposDeFila(hoja, filaConIndice, camposAActualizar) {
  Object.keys(camposAActualizar).forEach(function (nombreCampo) {
    const indiceColumna = filaConIndice.encabezados.indexOf(nombreCampo);
    if (indiceColumna === -1) return;
    hoja.getRange(filaConIndice.indiceDeFila, indiceColumna + 1).setValue(camposAActualizar[nombreCampo]);
  });
}

/**
 * Lee la hoja Config y la devuelve como un objeto donde cada clave
 * mapea a un array de valores (separados por coma en el Sheet).
 * Es la única fuente de catálogos editables (tipos de entrenamiento,
 * métodos de pago, etc.) — el front nunca los hardcodea.
 */
function obtenerConfiguracionGeneral() {
  const filasDeConfig = leerHojaComoObjetos(obtenerHojaPorNombre("Config"));
  const configuracion = {};

  filasDeConfig.forEach(function (fila) {
    configuracion[fila.clave] = String(fila.valor)
      .split(",")
      .map(function (valor) { return valor.trim(); })
      .filter(function (valor) { return valor.length > 0; });
  });

  return configuracion;
}
