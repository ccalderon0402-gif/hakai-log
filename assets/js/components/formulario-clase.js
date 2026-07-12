/**
 * components/formulario-clase.js
 * ---------------------------------------------------------------
 * Campos del formulario de una clase (fecha, hora, tipo, duración,
 * estado de ánimo, notas). Compartido entre "Registrar clase"
 * (Etapa 5) y la edición de clases en "Historial" (Etapa 6) para
 * no duplicar el mismo formulario en dos archivos distintos.
 *
 * Las opciones de tipo de entrenamiento y duración vienen de la
 * hoja Config (ver getConfig en el backend) — nunca hardcodeadas acá.
 * ---------------------------------------------------------------
 */

/** Estados de ánimo: fijos por diseño (van con emoji), no viven en Config. */
const ESTADOS_DE_ANIMO = [
  { valor: "Excelente", etiqueta: "😀 Excelente" },
  { valor: "Bueno", etiqueta: "🙂 Bueno" },
  { valor: "Normal", etiqueta: "😐 Normal" },
  { valor: "Muy pesado", etiqueta: "😵 Muy pesado" },
];

/**
 * Devuelve el HTML de los campos del formulario, pre-cargados con
 * `valores` si se pasan (para el caso de edición).
 */
export function construirHtmlCamposClase(opcionesConfig, valores = {}) {
  const tiposEntrenamiento = opcionesConfig.tipos_entrenamiento || [];
  const duraciones = opcionesConfig.duraciones_clase_minutos || [];

  return `
    <div class="formulario-clase__fila">
      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Fecha</span>
        <input type="date" name="fecha" value="${valores.fecha || ""}" required />
      </label>

      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Hora</span>
        <input type="time" name="hora" value="${valores.hora || ""}" required />
      </label>
    </div>

    <div class="formulario-clase__fila">
      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Tipo</span>
        <select name="tipo_entrenamiento" required>
          ${tiposEntrenamiento.map(function (tipo) {
            const estaSeleccionado = valores.tipo_entrenamiento === tipo;
            return `<option value="${tipo}" ${estaSeleccionado ? "selected" : ""}>${tipo}</option>`;
          }).join("")}
        </select>
      </label>

      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Duración</span>
        <select name="duracion_minutos" required>
          ${duraciones.map(function (duracion) {
            const estaSeleccionada = String(valores.duracion_minutos) === String(duracion);
            return `<option value="${duracion}" ${estaSeleccionada ? "selected" : ""}>${duracion} min</option>`;
          }).join("")}
        </select>
      </label>
    </div>

    <fieldset class="campo-formulario">
      <legend class="campo-formulario__etiqueta">¿Cómo estuvo la clase?</legend>
      <div class="formulario-clase__estados">
        ${ESTADOS_DE_ANIMO.map(function (estado) {
          const estaMarcado = valores.estado_animo === estado.valor;
          return `
            <label class="formulario-clase__estado">
              <input type="radio" name="estado_animo" value="${estado.valor}" ${estaMarcado ? "checked" : ""} required />
              <span>${estado.etiqueta}</span>
            </label>
          `;
        }).join("")}
      </div>
    </fieldset>

    <label class="campo-formulario">
      <span class="campo-formulario__etiqueta">Notas (opcional)</span>
      <textarea name="notas" rows="2">${valores.notas || ""}</textarea>
    </label>
  `;
}

/** Lee los valores actuales de un formulario de clase, listos para enviar al backend. */
export function leerValoresFormularioClase(formulario) {
  const estadoSeleccionado = formulario.querySelector('input[name="estado_animo"]:checked');

  return {
    fecha: formulario.fecha.value,
    hora: formulario.hora.value,
    tipo_entrenamiento: formulario.tipo_entrenamiento.value,
    duracion_minutos: formulario.duracion_minutos.value,
    estado_animo: estadoSeleccionado ? estadoSeleccionado.value : "",
    notas: formulario.notas.value,
  };
}
