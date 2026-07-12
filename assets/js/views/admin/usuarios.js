/**
 * views/admin/usuarios.js
 * ---------------------------------------------------------------
 * Panel de administrador: listar, crear y editar usuarios (nunca
 * eliminar — "dar de baja" es marcar activo=false), y ajustar
 * manualmente las clases disponibles del plan activo de un alumno.
 * ---------------------------------------------------------------
 */

import { cargarEstilosDeVista } from "../../utils.js";
import { exigirRolAdministrador } from "../../auth.js";
import { llamarBackend } from "../../api.js";
import { mostrarToast } from "../../components/toast.js";
import { abrirModal, cerrarModal } from "../../components/modal.js";

export async function renderizarAdminUsuarios(contenedor) {
  if (!exigirRolAdministrador()) return;

  cargarEstilosDeVista("admin");

  contenedor.innerHTML = `
    <div class="view-padding stack">
      <h1>Admin · Usuarios</h1>
      <p class="text-secondary">Cargando...</p>
    </div>
  `;

  try {
    const usuarios = await llamarBackend("adminListarUsuarios");
    contenedor.innerHTML = construirHtmlListaUsuarios(usuarios);
    conectarAcciones(contenedor, usuarios);
  } catch (error) {
    contenedor.innerHTML = `
      <div class="view-padding stack">
        <h1>Admin · Usuarios</h1>
        <p class="text-secondary">No pudimos cargar los usuarios.</p>
      </div>
    `;
    mostrarToast(error.message, "error");
  }
}

function construirHtmlListaUsuarios(usuarios) {
  return `
    <div class="view-padding stack">
      <h1>Admin · Usuarios</h1>
      <button id="boton-nuevo-usuario" class="button button--primary">+ Nuevo usuario</button>

      ${usuarios.map(function (usuario, indice) {
        return `
          <div class="card admin-view__fila-usuario">
            <div>
              <p>${usuario.nombre} <span class="text-secondary">(${usuario.usuario})</span></p>
              <span class="badge">${usuario.rol}${usuario.activo ? "" : " · inactivo"}</span>
            </div>
            <button class="button button--ghost" data-indice="${indice}">Editar</button>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function conectarAcciones(contenedor, usuarios) {
  contenedor.querySelector("#boton-nuevo-usuario").addEventListener("click", () => abrirModalNuevoUsuario());

  contenedor.querySelectorAll(".admin-view__fila-usuario button").forEach((boton) => {
    boton.addEventListener("click", () => {
      abrirModalEditarUsuario(usuarios[Number(boton.dataset.indice)]);
    });
  });
}

function abrirModalNuevoUsuario() {
  const overlay = abrirModal(`
    <h2>Nuevo usuario</h2>
    <form id="formulario-nuevo-usuario" class="stack">
      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Nombre</span>
        <input type="text" name="nombre" required />
      </label>
      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Usuario</span>
        <input type="text" name="usuario" required />
      </label>
      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Contraseña inicial</span>
        <input type="password" name="contrasena" required />
      </label>
      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Rol</span>
        <select name="rol">
          <option value="alumno">Alumno</option>
          <option value="admin">Administrador</option>
        </select>
      </label>
      <button type="submit" class="button button--primary">Crear usuario</button>
    </form>
  `);

  overlay.querySelector("#formulario-nuevo-usuario").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const formulario = evento.target;

    try {
      await llamarBackend("adminCrearUsuario", {
        nombre: formulario.nombre.value,
        usuario: formulario.usuario.value,
        contrasena: formulario.contrasena.value,
        rol: formulario.rol.value,
      });
      mostrarToast("Usuario creado");
      cerrarModal();
      renderizarAdminUsuarios(document.getElementById("app"));
    } catch (error) {
      mostrarToast(error.message, "error");
    }
  });
}

function abrirModalEditarUsuario(usuario) {
  const overlay = abrirModal(`
    <h2>Editar usuario</h2>
    <form id="formulario-editar-usuario" class="stack">
      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Nombre</span>
        <input type="text" name="nombre" value="${usuario.nombre}" required />
      </label>
      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Rol</span>
        <select name="rol">
          <option value="alumno" ${usuario.rol === "alumno" ? "selected" : ""}>Alumno</option>
          <option value="admin" ${usuario.rol === "admin" ? "selected" : ""}>Administrador</option>
        </select>
      </label>
      <label class="admin-view__campo-checkbox">
        <input type="checkbox" name="activo" ${usuario.activo ? "checked" : ""} />
        <span>Usuario activo</span>
      </label>
      <label class="campo-formulario">
        <span class="campo-formulario__etiqueta">Ajustar clases compradas del plan activo</span>
        <input type="number" name="clases_compradas" min="0" placeholder="Dejar vacío para no modificar" />
      </label>
      <button type="submit" class="button button--primary">Guardar cambios</button>
    </form>
  `);

  overlay.querySelector("#formulario-editar-usuario").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const formulario = evento.target;

    try {
      await llamarBackend("adminEditarUsuario", {
        id_usuario: usuario.id_usuario,
        nombre: formulario.nombre.value,
        rol: formulario.rol.value,
        activo: formulario.activo.checked,
      });

      if (formulario.clases_compradas.value) {
        await llamarBackend("adminAjustarClasesDisponibles", {
          id_usuario: usuario.id_usuario,
          clases_compradas: Number(formulario.clases_compradas.value),
        });
      }

      mostrarToast("Usuario actualizado");
      cerrarModal();
      renderizarAdminUsuarios(document.getElementById("app"));
    } catch (error) {
      mostrarToast(error.message, "error");
    }
  });
}
