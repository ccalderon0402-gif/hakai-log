/**
 * components/formulario-pago.js
 * ---------------------------------------------------------------
 * Campos del formulario de un pago. Compartido entre la vista de
 * Pagos del alumno (Etapa 7) y el registro de pagos desde el panel
 * de administrador (Etapa 10).
 *
 * Las opciones de método de pago vienen de la hoja Config — nunca
 * hardcodeadas acá.
 * ---------------------------------------------------------------
 */

export function construirHtmlCamposPago(opcionesConfig, valores = {}) {
  const metodosPago = opcionesConfig.metodos_pago || [];

  return `
    <label class="campo-formulario">
      <span class="campo-formulario__etiqueta">Fecha</span>
      <input type="date" name="fecha" value="${valores.fecha || ""}" required />
    </label>

    <label class="campo-formulario">
      <span class="campo-formulario__etiqueta">Plan comprado</span>
      <input type="text" name="plan_comprado" placeholder="Ej: 20 clases" value="${valores.plan_comprado || ""}" required />
    </label>

    <label class="campo-formulario">
      <span class="campo-formulario__etiqueta">Cantidad de clases</span>
      <input type="number" name="cantidad_clases" min="1" value="${valores.cantidad_clases || ""}" required />
    </label>

    <label class="campo-formulario">
      <span class="campo-formulario__etiqueta">Monto</span>
      <input type="number" name="monto" min="0" value="${valores.monto || ""}" required />
    </label>

    <label class="campo-formulario">
      <span class="campo-formulario__etiqueta">Método de pago</span>
      <select name="metodo_pago" required>
        ${metodosPago.map(function (metodo) {
          const estaSeleccionado = valores.metodo_pago === metodo;
          return `<option value="${metodo}" ${estaSeleccionado ? "selected" : ""}>${metodo}</option>`;
        }).join("")}
      </select>
    </label>

    <label class="campo-formulario">
      <span class="campo-formulario__etiqueta">Observaciones</span>
      <textarea name="observaciones" rows="2">${valores.observaciones || ""}</textarea>
    </label>
  `;
}

export function leerValoresFormularioPago(formulario) {
  return {
    fecha: formulario.fecha.value,
    plan_comprado: formulario.plan_comprado.value,
    cantidad_clases: formulario.cantidad_clases.value,
    monto: formulario.monto.value,
    metodo_pago: formulario.metodo_pago.value,
    observaciones: formulario.observaciones.value,
  };
}
