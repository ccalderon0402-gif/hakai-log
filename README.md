# Hakai Log — Proyecto completo (Etapas 2 a 11)

Bitácora personal de entrenamiento para los alumnos de Hakai Fight.
SPA en HTML/CSS/JS puro, sin frameworks, pensada para GitHub Pages,
con Google Sheets + Google Apps Script como backend.

Todas las etapas del roadmap aprobado en la arquitectura están
implementadas: login, dashboard, registrar clase, historial, pagos,
perfil (con foto real), estadísticas, panel administrador y una PWA
lista para instalarse.

## 1. Poner en marcha el backend (Google Apps Script)

1. Crea un Google Sheet nuevo en tu Drive (vacío, sin nombre especial).
2. Ábrelo → `Extensiones` → `Apps Script`.
3. Borra el `Code.gs` de ejemplo que trae por defecto.
4. Crea, dentro del editor de Apps Script, un archivo por cada `.gs`
   de la carpeta `backend/` de este paquete (`Code.gs`, `Auth.gs`,
   `Usuarios.gs`, `Clases.gs`, `Pagos.gs`, `Archivos.gs`, `Utils.gs`)
   y pega el contenido correspondiente en cada uno.
5. Selecciona la función `configurarHojasDelProyecto` en el
   desplegable de funciones (arriba) y presiona **Ejecutar**. La
   primera vez te va a pedir autorización — acéptala. Esto crea las
   6 hojas (`Usuarios`, `Planes`, `Clases`, `Pagos`, `Sesiones`,
   `Config`) con sus encabezados, y `Config` queda ya poblada con
   los tipos de entrenamiento, métodos de pago y duraciones
   iniciales, editables libremente desde el Sheet.
6. **Crear el primer usuario administrador:** abre `Auth.gs`, edita
   las tres constantes al inicio de `crearUsuarioAdministradorInicial`
   (nombre, usuario y contraseña), selecciónala en el desplegable y
   presiona **Ejecutar**. Revisa en `Usuarios` que se haya creado la
   fila. Cambia la contraseña de ejemplo antes de ejecutar.
7. Deploy → `Nueva implementación` → tipo `Aplicación web` → ejecutar
   como tú, acceso "Cualquier usuario". Copia la URL que te entrega.
8. La primera vez que uses **Registrar clase** o **Pagos**, Apps
   Script te va a pedir autorizar también el acceso a Drive (lo usa
   la subida de foto de perfil) — es normal, acéptalo una sola vez.

## 2. Conectar el front con el backend

Abre `assets/js/config.js` y reemplaza:

```js
export const API_URL = "PENDIENTE_URL_APPS_SCRIPT";
```

por la URL del deploy que copiaste en el paso anterior.

## 3. Probar localmente

Como es una SPA con módulos ES (`type="module"`), hay que servirla
con un servidor local simple, no abrir `index.html` con doble clic:

```bash
cd hakai-log
python3 -m http.server 8080
```

Y abrir `http://localhost:8080`. Con el usuario administrador que
creaste, podés probar el flujo completo: iniciar sesión, registrar
un pago (esto crea tu primer plan), registrar una clase (descuenta
del plan), verla en el historial, editar tu perfil y subir una foto,
ver tus estadísticas, y — si el usuario es admin — entrar al panel
desde el link "Panel administrador →" que aparece en el Dashboard.

## 4. Publicar en GitHub Pages

Sube esta carpeta a un repositorio de GitHub y activa GitHub Pages
apuntando a la raíz del repo. Gracias al router hash-based, no hace
falta ninguna configuración adicional de rutas.

## 5. Pendientes manuales (no de código)

- **Íconos de la PWA:** `manifest.json` referencia
  `assets/img/icons-pwa/icon-192.png` y `icon-512.png`, que todavía
  no existen como archivos reales — hay que generarlos (con el logo
  de Hakai Fight) y colocarlos en esa carpeta para que la instalación
  de la PWA se vea completa.
- **Admin · editar/anular pagos de otros usuarios:** el backend ya
  soporta `adminEditarPago` y `adminAnularPago`, pero no hay una
  pantalla en el panel de administrador para usarlas todavía (el
  admin sí puede *registrar* pagos de cualquier alumno). Es una
  vista corta de agregar si se necesita, reutilizando el patrón de
  la vista de Pagos del alumno (Etapa 7).

## 6. Estructura del proyecto

Ver `hakai-log-arquitectura.md` (el documento de arquitectura
aprobado) para el detalle completo de carpetas, modelo de datos y
decisiones técnicas — incluye una sección "Registro de avance" al
final con todo lo entregado en cada etapa y las pequeñas
desviaciones respecto al diseño original, documentadas a medida que
fueron necesarias (columna `salt` en Usuarios, `id_plan_generado`
en Pagos).
