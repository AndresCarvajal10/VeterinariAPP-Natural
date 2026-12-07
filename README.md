# VeterinariAPP-Natural · Vetalia

Frontend de **Vetalia**, un portal web para una clínica veterinaria. Tiene dos áreas según el rol del usuario:

- **Portal de tutores** (rol `CLIENTE`): los dueños de las mascotas reservan y gestionan citas, administran sus mascotas, consultan la historia clínica y reciben notificaciones.
- **Área del personal** (roles `VETERINARIO` y `ADMIN`): agenda de citas, registro de la atención clínica, gestión de tutores, del equipo y de los horarios, reportes y avisos.

El frontend consume una API REST desarrollada en paralelo con Spring Boot y PostgreSQL (repositorio aparte del backend).

---

## Tabla de contenido

1. [Descripción de las vistas](#1-descripción-de-las-vistas)
2. [Requerimientos por vista](#2-requerimientos-por-vista)
3. [Características de las partes del sistema](#3-características-de-las-partes-del-sistema)
4. [Puesta en funcionamiento](#4-puesta-en-funcionamiento)
5. [Gestión del código con Git](#5-gestión-del-código-con-git)

---

## 1. Descripción de las vistas

### 1.1 Vistas públicas y de cuenta

| Ruta | Vista | Descripción |
|---|---|---|
| `/acceso` | **Iniciar sesión** | Formulario de correo/usuario y contraseña con la opción "Recordarme". Según el rol, lleva al portal del tutor (`/inicio`) o al panel del personal (`/personal/panel`). Si la sesión caducó, muestra un aviso. |
| `/registro` | **Registro de tutor** | Alta de un nuevo tutor (nombre, apellido, dirección, teléfono, correo y contraseña). Al terminar, inicia sesión automáticamente. |
| `/cambiar-contrasena` | **Cambiar contraseña** | Disponible para cualquier rol. Es obligatoria cuando el usuario entra con una contraseña temporal entregada por la clínica. |

### 1.2 Portal del tutor (rol CLIENTE)

| Ruta | Vista | Descripción |
|---|---|---|
| `/inicio` | **Inicio** | Resumen del tutor: próxima cita, otras citas en el calendario, estado de sus mascotas, recordatorios de cuidados (vacunas) y accesos rápidos ("¿Qué necesitas hoy?"). |
| `/mis-citas` | **Mis citas** | Listado de las citas del tutor por estado (próximas, pasadas, canceladas). Desde aquí se reprograma o se cancela una cita indicando el motivo. |
| `/reservar` | **Reservar cita** | Flujo de reserva: mascota, servicio, veterinario, día (tira de fechas) y hora libre, con un resumen antes de confirmar. |
| `/mis-citas/:id/modificar` | **Reprogramar cita** | Reutiliza el formulario de reserva para cambiar fecha, hora y/o veterinario de una cita pendiente. |
| `/mis-mascotas` | **Mis mascotas** | Listado de mascotas (activas e inactivas) con alta y edición mediante un diálogo. |
| `/mis-mascotas/:id` | **Historia clínica de la mascota** | Atenciones, tratamientos y vacunas de la mascota, de la más reciente a la más antigua. Solo lectura. |
| `/notificaciones` | **Notificaciones** | Bandeja de avisos (citas creadas, canceladas y reprogramadas, y recordatorios de cuidados), con marcado como leído y preferencias de aviso por tipo. |
| `/mi-perfil` | **Mi perfil** | Consulta y edición de los datos de contacto del tutor. |

### 1.3 Área del personal (roles VETERINARIO y ADMIN)

| Ruta | Vista | Descripción |
|---|---|---|
| `/personal/panel` | **Panel principal** | Resumen del día: citas por estado, acciones rápidas, citas pendientes de hoy, "Ahora en recepción" (siguiente paciente) y, para el administrador, "Tu equipo hoy". |
| `/personal/agenda` | **Agenda de citas** | Citas del día de un veterinario con tira semanal. Permite cambiar el estado de la cita y acceder a la atención clínica. El administrador elige el veterinario. |
| `/personal/atencion/:id` | **Registrar atención** | Registro de la atención clínica de una cita (diagnóstico, tratamientos y vacunas), con la historia previa de la mascota en un panel lateral. |
| `/personal/citas/nueva` | **Nueva cita (recepción)** | Agendar una cita en nombre de un tutor: búsqueda del tutor, mascota, veterinario, servicio, fecha y hora. |
| `/personal/tutores` | **Tutores** | Búsqueda y listado de los propietarios, con la opción de ver los inactivos y de registrar un nuevo tutor. |
| `/personal/tutores/:id` | **Ficha del tutor** | Datos de contacto, estado (activar/desactivar), mascotas del tutor, restablecimiento de contraseña y acceso a "Nueva cita". |
| `/personal/mascotas/:id` | **Historia clínica (personal)** | La misma historia clínica del tutor, en la versión del personal. |
| `/personal/equipo` | **Equipo** (solo ADMIN) | Veterinarios de la clínica: alta con usuario y contraseña inicial, edición y activación/desactivación. |
| `/personal/reportes` | **Reportes** | Indicadores por periodo: citas por estado, atenciones por veterinario y mascotas atendidas, con exportación a CSV. |
| `/personal/avisos` | **Avisos** | Bandeja de notificaciones del personal (cambios en las citas de su agenda). |
| `/personal/horarios` | **Horarios de atención** | Horario semanal de la clínica y de cada veterinario, y duración de las citas. De aquí salen las horas libres que se ofrecen al reservar. |

---

## 2. Requerimientos por vista

### Iniciar sesión (`/acceso`)
- RF: autenticar al usuario con `POST /integrador/login` y guardar el token JWT.
- El correo se envía como `username` (en minúsculas); los usuarios del personal pueden usar un usuario sin `@`.
- "Recordarme": guarda la sesión en `localStorage`; si no se marca, en `sessionStorage`.
- Redirigir según el rol: `CLIENTE` → `/inicio`; `VETERINARIO`/`ADMIN` → `/personal/panel`.
- Si el backend indica `cambiarPassword`, obligar a pasar por `/cambiar-contrasena`.

### Registro (`/registro`)
- Campos obligatorios: nombre, apellido, dirección, teléfono, correo y contraseña.
- Validaciones: correo válido de máximo 50 caracteres; contraseña de 8 a 72 caracteres con al menos una mayúscula y un número.
- Tras registrar (`POST /integrador/register`), iniciar sesión automáticamente.

### Cambiar contraseña (`/cambiar-contrasena`)
- Accesible para todos los roles con sesión iniciada.
- Mientras la contraseña sea temporal, es la única ruta permitida.
- Misma regla de contraseña que en el registro.

### Inicio (`/inicio`)
- Mostrar la próxima cita y las demás citas pendientes del tutor.
- Mostrar el estado de las mascotas y los recordatorios de vacunas próximas.
- Accesos rápidos a reservar, citas y mascotas; mensajes de "sin datos" y opción de reintentar si falla la carga.

### Mis citas (`/mis-citas`)
- Listar las citas del tutor (`GET /agendaCita/list`) agrupadas por estado.
- Solo las citas pendientes (Programada, Confirmada, Reprogramada) con fecha de hoy o posterior se pueden reprogramar o cancelar.
- Cancelar exige un motivo (predefinido o texto libre), que luego se muestra en la tarjeta de la cita cancelada.

### Reservar / Reprogramar cita (`/reservar`, `/mis-citas/:id/modificar`)
- Elegir mascota activa, servicio, veterinario, día y hora.
- Las horas libres vienen de `GET /agendaCita/availability` (sin horas ocupadas ni pasadas); al cambiar de veterinario o de día se borra la hora elegida.
- Mostrar un resumen de la reserva antes de confirmar.
- Al reprogramar solo se puede cambiar fecha, hora y veterinario; dejar el veterinario vacío mantiene el actual.

### Mis mascotas (`/mis-mascotas`)
- Listar las mascotas activas e inactivas del tutor.
- Crear y editar mascotas mediante un diálogo con validación de campos.

### Historia clínica (`/mis-mascotas/:id` y `/personal/mascotas/:id`)
- Mostrar atenciones, tratamientos y vacunas (`GET /clinicalHistory/pets/{id}`), de lo más reciente a lo más antiguo.
- Solo lectura para el tutor (los registros clínicos solo los crea el veterinario).
- Si la mascota pertenece a otro cliente (HTTP 403), mostrar un mensaje sin opción de reintento.

### Notificaciones (`/notificaciones`) y Avisos (`/personal/avisos`)
- Cargar la bandeja guardada (`GET /notifications`) con el contador de no leídas.
- Marcar una o todas como leídas.
- Recibir avisos en tiempo real por SSE (cita creada, cancelada o reprogramada), mostrar un aviso emergente y refrescar citas y agenda.
- Configurar las preferencias de aviso por tipo (`GET/PUT /notifications/preferences`).

### Mi perfil (`/mi-perfil`)
- Consultar y editar los datos de contacto (`PUT /clients/{id}`).
- El correo es de solo lectura porque es el usuario de acceso.
- Al guardar, actualizar los datos de la cabecera y de la sesión.

### Panel principal (`/personal/panel`)
- Indicadores de citas del día por estado y acciones rápidas.
- Lista de citas pendientes de hoy y la siguiente en recepción.
- Para ADMIN: resumen de la agenda de cada veterinario activo.

### Agenda de citas (`/personal/agenda`)
- Citas del día por veterinario (`GET /agendaCita/veterinarian`) con tira semanal y filtro por fecha (`?fecha=YYYY-MM-DD`).
- Cambiar el estado de la cita (`PATCH /agendaCita/{id}/status`) respetando las transiciones permitidas.
- El ADMIN debe elegir el veterinario; el VETERINARIO ve su propia agenda.

### Registrar atención (`/personal/atencion/:id`)
- Solo el veterinario asignado, para citas pendientes con fecha de hoy o anterior.
- Guardar la atención y luego cada tratamiento/vacuna; si alguno falla, solo se reintentan los pendientes.
- Diálogo de confirmación: los registros clínicos no se pueden editar ni borrar.

### Nueva cita – recepción (`/personal/citas/nueva`)
- Buscar al tutor (`GET /clients?q=`), elegir una de sus mascotas activas, veterinario, servicio, fecha y hora libre.
- Admite el tutor preseleccionado (`?tutor=id`) cuando se abre desde su ficha.
- Al terminar, volver a la agenda del día y del veterinario de la cita.

### Tutores y ficha del tutor (`/personal/tutores`, `/personal/tutores/:id`)
- Buscar y listar tutores, con opción de incluir inactivos.
- Registrar un tutor nuevo con contraseña temporal (`POST /clients`), que se muestra una sola vez con botón de copiar.
- Restablecer la contraseña (`POST /clients/{id}/password/reset`).
- Activar/desactivar tutores (solo ADMIN) y gestionar sus mascotas.

### Equipo (`/personal/equipo`, solo ADMIN)
- Listar veterinarios (con opción de incluir inactivos).
- Dar de alta un veterinario con usuario y contraseña inicial (escrita o generada), editar sus datos (teléfono obligatorio) y activarlo/desactivarlo.
- Cualquier otro rol es redirigido a la agenda.

### Reportes (`/personal/reportes`)
- Periodos predefinidos o personalizados (máximo 366 días).
- Indicadores, citas por estado, atenciones por veterinario y tabla de mascotas atendidas.
- El VETERINARIO ve solo sus datos; el ADMIN puede filtrar por veterinario.
- Exportación a CSV compatible con Excel (separador `;` y BOM).

### Horarios de atención (`/personal/horarios`)
- Franjas semanales de la clínica o de un veterinario (`GET/PUT /schedules`).
- El horario de un veterinario reemplaza al de la clínica solo en los días que tienen franjas.
- El ADMIN edita (valida que inicio < fin y que no haya solapamientos) y define la duración de la cita (5–240 minutos); el veterinario solo consulta.

---

## 3. Características de las partes del sistema

### 3.1 Arquitectura general

```
┌─────────────────────────┐   HTTP/JSON + JWT    ┌──────────────────────────┐      ┌──────────────┐
│  Frontend (este repo)   │ ───────────────────▶ │  Backend API REST        │ ───▶ │  PostgreSQL  │
│  React 19 + TypeScript  │ ◀─────────────────── │  Spring Boot (:8080)     │      │              │
│  Vite (:5173)           │   SSE (tiempo real)  │  rutas /integrador/...   │      │              │
└─────────────────────────┘                      └──────────────────────────┘      └──────────────┘
```

### 3.2 Tecnologías del frontend

| Componente | Tecnología |
|---|---|
| Librería de UI | React 19 |
| Lenguaje | TypeScript 6 |
| Empaquetador y servidor de desarrollo | Vite 8 |
| Enrutamiento | React Router DOM 7 |
| Estilos | CSS Modules + variables CSS (design tokens) |
| Calidad de código | ESLint 10 (typescript-eslint, react-hooks, react-refresh) |
| Gestor de paquetes | pnpm |

### 3.3 Estructura de carpetas

```
src/
├── app/               # Router, protección de rutas por rol y contextos globales
│   ├── router.tsx         # Tabla única de rutas
│   ├── RequireAuth.tsx    # Guarda de rutas privadas por rol
│   ├── SessionContext.tsx # Usuario, rol y cierre de sesión
│   ├── AppDataContext.tsx # Mascotas, citas y notificaciones del tutor
│   └── InboxContext.tsx   # Bandeja de avisos y canal SSE
├── components/
│   ├── layout/        # Estructuras de página: AuthLayout, AppShell (tutor), StaffShell (personal)
│   └── ui/            # Componentes reutilizables: Button, TextField, Select, Tabs, Badge, Dialog…
├── features/          # Una carpeta por funcionalidad (páginas, estilos y llamadas a la API)
│   ├── auth/              # Acceso, registro y cambio de contraseña
│   ├── home/              # Inicio del tutor
│   ├── appointments/      # Citas: listado, reserva, reprogramación y cancelación
│   ├── pets/              # Mascotas
│   ├── history/           # Historia clínica
│   ├── notifications/     # Notificaciones y preferencias
│   ├── profile/           # Perfil del tutor
│   └── staff/             # Todas las vistas del personal
├── lib/               # Cliente HTTP (api.ts) y manejo de la sesión (session.ts)
├── data/              # Datos de ejemplo que la API aún no ofrece (clínica y catálogo de servicios)
├── styles/            # tokens.css y global.css
├── types/             # Tipos compartidos
└── utils/             # Utilidades de fechas y texto
```

### 3.4 Partes principales

- **Autenticación y sesión:** inicio de sesión con JWT, almacenamiento en `localStorage` o `sessionStorage`, cierre automático y aviso cuando el token caduca (HTTP 401) y cambio obligatorio de contraseña temporal.
- **Control de acceso por rol:** `RequireAuth` solo deja entrar a los roles permitidos en cada área; un rol equivocado se redirige a su propia página de inicio.
- **Cliente de la API (`lib/api.ts`):** añade el token Bearer, interpreta el sobre de respuesta `{ responseCode, responseDesc, responseObj }` (éxito cuando `responseCode === "0000"`) y convierte los errores en mensajes comprensibles.
- **Notificaciones en tiempo real:** canal SSE (`/integrador/notifications/connection`) que muestra avisos emergentes y refresca la información de citas y agenda.
- **Agenda y disponibilidad:** las horas libres se calculan en el backend a partir de los horarios de la clínica y de cada veterinario.
- **Historia clínica:** registro por parte del veterinario y consulta de solo lectura para el tutor.
- **Reportes:** indicadores y gráficas de barras con exportación a CSV.
- **Interfaz:** diseño basado en el prototipo de Figma, componentes accesibles (etiquetas, `aria-invalid`, `aria-describedby`) y formularios con validación propia.

### 3.5 Backend (repositorio aparte)

- API REST en **Spring Boot**, puerto `8080`, todas las rutas bajo `/integrador/...`.
- Base de datos **PostgreSQL** (debe estar en marcha para que el backend arranque).
- Seguridad con JWT y tres roles: `ADMIN`, `VETERINARIO` y `CLIENTE`.

---

## 4. Puesta en funcionamiento

### 4.1 Requisitos previos

- [Node.js](https://nodejs.org/) 20 o superior (recomendado 22 LTS).
- [pnpm](https://pnpm.io/) (`npm install -g pnpm` o `corepack enable`).
- Git.
- Para usar la aplicación con datos reales: el **backend** de Spring Boot en ejecución en `http://localhost:8080` con su base de datos **PostgreSQL**.

### 4.2 Pasos

1. **Clonar el repositorio**

   ```bash
   git clone https://github.com/AndresCarvajal10/VeterinariAPP-Natural.git
   cd VeterinariAPP-Natural
   ```

2. **Instalar las dependencias**

   ```bash
   pnpm install
   ```

3. **Levantar el backend** (en su propio repositorio): iniciar PostgreSQL, ejecutar los scripts SQL del backend (incluidos `CIT-06` a `CIT-09` y `DEV_usuarios_veterinarios.sql`) y arrancar la API en el puerto `8080`.

4. **Iniciar el frontend en modo desarrollo**

   ```bash
   pnpm dev
   ```

   Abrir `http://localhost:5173`. En desarrollo, Vite reenvía las llamadas a `/integrador` hacia `http://localhost:8080` (ver `vite.config.ts`), así que no hace falta configurar CORS.

5. **Ingresar a la aplicación**
   - Tutor: crear una cuenta en `/registro`.
   - Veterinarios de prueba: `laura.gomez` / `carlos.perez`.
   - Administrador de prueba: `demo`.

   (Las contraseñas de estos usuarios están en los scripts SQL del backend.)

### 4.3 Compilar para producción

```bash
# Indicar la URL del backend en producción
echo "VITE_API_URL=https://api.mi-dominio.com" > .env.production.local

pnpm build     # Verifica los tipos (tsc -b) y genera la carpeta dist/
pnpm preview   # Sirve la versión compilada para revisarla
```

### 4.4 Scripts disponibles

| Comando | Descripción |
|---|---|
| `pnpm dev` | Servidor de desarrollo con recarga en caliente |
| `pnpm build` | Verificación de tipos y compilación de producción en `dist/` |
| `pnpm lint` | Análisis estático con ESLint |
| `pnpm preview` | Sirve la compilación de producción |

---

## 5. Gestión del código con Git

- **Ramas:** `master` (rama principal) y `development` (integración). Las funcionalidades se desarrollan en ramas de tarea (por ejemplo `VET-40-Crear-el-flujo-de-pantallas-de-acuerdo-al-prototipo-de-figma`) y se integran mediante *pull requests*.
- **Convención de commits:** [Conventional Commits](https://www.conventionalcommits.org/es/) (`feat:`, `refactor:`, `fix:`…).
- **Historial:** puede consultarse en la pestaña *Commits* de GitHub o con:

  ```bash
  git log --oneline --graph --all
  ```
