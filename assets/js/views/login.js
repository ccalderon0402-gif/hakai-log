/**
 * views/login.js
 * ---------------------------------------------------------------
 * Vista de inicio de sesión. Es la puerta de entrada de toda la
 * app: valida el formulario, llama a auth.js, y redirige al
 * dashboard si el login es exitoso.
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista, esTextoValido } from "../utils.js";
import { iniciarSesion, redirigirSiYaHaySesion } from "../auth.js";
import { mostrarToast } from "../components/toast.js";
import { navegarA } from "../router.js";
import { RUTA_POR_DEFECTO_CON_SESION } from "../config.js";

export async function renderizarLogin(contenedor) {
  // Si ya hay una sesión activa, no tiene sentido mostrar el login.
  if (redirigirSiYaHaySesion()) return;

  cargarEstilosDeVista("login");

  contenedor.innerHTML = `
    <div class="login-view">

      <div class="login-view__marca">
        <div class="login-view__logo" aria-hidden="true">HF</div>
        <h1 class="login-view__titulo">Hakai <span class="text-accent">Log</span></h1>
        <p class="text-secondary">Tu bitácora personal de entrenamiento</p>
      </div>

      <div class="card login-view__tarjeta">
        <form id="formulario-login" class="login-view__formulario stack" novalidate>
          <label class="campo-formulario">
            <span class="campo-formulario__etiqueta">Usuario</span>
            <input
              type="text"
              id="input-usuario"
              name="usuario"
              autocomplete="username"
              autocapitalize="none"
              required
            />
          </label>

          <label class="campo-formulario">
            <span class="campo-formulario__etiqueta">Contraseña</span>
            <input
              type="password"
              id="input-contrasena"
              name="contrasena"
              autocomplete="current-password"
              required
            />
          </label>

          <p id="mensaje-error-login" class="login-view__error" hidden></p>

          <button type="submit" id="boton-ingresar" class="button button--primary login-view__boton">
            Ingresar
          </button>
        </form>
      </div>

    </div>
  `;

  configurarFormularioDeLogin(contenedor);
}

/** Conecta el submit del formulario con la lógica de autenticación. */
function configurarFormularioDeLogin(contenedor) {
  const formulario = contenedor.querySelector("#formulario-login");
  const botonIngresar = contenedor.querySelector("#boton-ingresar");
  const mensajeError = contenedor.querySelector("#mensaje-error-login");

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    ocultarMensajeDeError(mensajeError);

    const usuario = formulario.usuario.value.trim();
    const contrasena = formulario.contrasena.value;

    if (!esTextoValido(usuario) || !esTextoValido(contrasena)) {
      mostrarMensajeDeError(mensajeError, "Ingresa tu usuario y contraseña.");
      return;
    }

    establecerEstadoDeCarga(botonIngresar, true);

    try {
      await iniciarSesion(usuario, contrasena);
      navegarA(RUTA_POR_DEFECTO_CON_SESION);
    } catch (error) {
      // El backend siempre devuelve el mismo mensaje genérico ante
      // usuario o contraseña incorrectos (ver Auth.gs) — acá solo
      // lo mostramos, no decidimos qué decir.
      mostrarMensajeDeError(mensajeError, error.message);
      mostrarToast(error.message, "error");
    } finally {
      establecerEstadoDeCarga(botonIngresar, false);
    }
  });
}

function mostrarMensajeDeError(elemento, mensaje) {
  elemento.textContent = mensaje;
  elemento.hidden = false;
}

function ocultarMensajeDeError(elemento) {
  elemento.hidden = true;
}

function establecerEstadoDeCarga(boton, estaCargando) {
  boton.disabled = estaCargando;
  boton.textContent = estaCargando ? "Ingresando..." : "Ingresar";
}
