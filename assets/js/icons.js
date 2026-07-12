/**
 * icons.js
 * ---------------------------------------------------------------
 * Set único de íconos de toda la aplicación (Sprint 2.1 — pulido
 * premium). Un solo estilo: trazo 1.75px, sin relleno, esquinas
 * redondeadas — para que ninguna pantalla "se sienta de otra app".
 *
 * Antes estaban duplicados como strings SVG sueltos en navbar.js
 * y dashboard.js; centralizarlos acá es lo que garantiza que un
 * cambio de estilo futuro solo se haga en un lugar.
 * ---------------------------------------------------------------
 */

const TRAZO = 'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';

export const ICONOS = {
  inicio: (t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5a1 1 0 0 0 1 1H9a1 1 0 0 0 1-1V15a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4.5a1 1 0 0 0 1 1h2.5a1 1 0 0 0 1-1V10"/></svg>`,

  historial: (t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.2 2"/></svg>`,

  pagos: (t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/><path d="M6 14.5h4"/></svg>`,

  perfil: (t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><circle cx="12" cy="8.2" r="3.7"/><path d="M4.5 20c0-4.14 3.36-7.5 7.5-7.5s7.5 3.36 7.5 7.5"/></svg>`,

  clase: (t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M3.5 9.5h17"/><path d="M8 3v3M16 3v3"/><path d="M9 14.5l2 2 4-4"/></svg>`,

  mas: (t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>`,

  fuego: (t = 20) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><path d="M12 21c4 0 6.5-2.5 6.5-6 0-2.8-1.6-4.3-2.6-5.9-.2 1.4-1 2.4-1.9 2.4-1.3 0-1.5-1.6-1.3-2.9.3-2-1-3.9-2.7-4.6.4 1.7-.2 3-1.3 4.2C7 10.1 5.5 12 5.5 15c0 3.5 2.5 6 6.5 6Z"/></svg>`,

  tendencia: (t = 20) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><path d="M3 16.5 9 10l4 4 8-8.5"/><path d="M15 5.5h6V11.5"/></svg>`,

  camara: (t = 20) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><path d="M4 8.5a1.5 1.5 0 0 1 1.5-1.5h1.6l1-1.6h7.8l1 1.6h1.6A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5v-9Z"/><circle cx="12" cy="13" r="3.3"/></svg>`,

  flecha: (t = 18) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" ${TRAZO}><path d="M9 5l7 7-7 7"/></svg>`,
};
