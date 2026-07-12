/**
 * components/modal.js
 * ---------------------------------------------------------------
 * Modal genérico tipo "sheet" (sube desde abajo en mobile, se
 * centra en desktop — ver components.css y breakpoints.css).
 * Se usa, por ejemplo, para ver/editar el detalle de una clase
 * en el Historial, sin salir de la vista actual.
 * ---------------------------------------------------------------
 */

const ID_OVERLAY_ACTIVO = "modal-overlay-activo";

/**
 * Abre un modal con el HTML dado. Devuelve el elemento overlay
 * para que quien lo abrió pueda buscar elementos dentro (formularios,
 * botones) y conectarles sus propios event listeners.
 */
export function abrirModal(htmlDeContenido) {
  cerrarModal(); // Por seguridad, nunca dos modales abiertos a la vez.

  const overlay = document.createElement("div");
  overlay.id = ID_OVERLAY_ACTIVO;
  overlay.className = "modal-overlay";
  overlay.innerHTML = `<div class="modal-content">${htmlDeContenido}</div>`;

  // Cerrar al hacer clic fuera del contenido (en el fondo oscuro).
  overlay.addEventListener("click", (evento) => {
    if (evento.target === overlay) cerrarModal();
  });

  document.body.appendChild(overlay);
  return overlay;
}

export function cerrarModal() {
  const overlayExistente = document.getElementById(ID_OVERLAY_ACTIVO);
  if (overlayExistente) overlayExistente.remove();
}
