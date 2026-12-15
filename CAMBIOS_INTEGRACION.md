# Integración Frontend React ↔ Backend NestJS/Prisma/PostgreSQL

Fecha: 15 de diciembre de 2026

## Resumen

Se conectó el frontend React con el backend NestJS del directorio `server/`, usando la base PostgreSQL local configurada en `server/.env` (puerto **5433**). Se amplió el esquema Prisma para conservar el comportamiento y los campos del frontend, se definió CORS en el backend y se sustituyeron las mutaciones locales del frontend por llamadas reales a la API.

Sobre esa base se incorporó la autenticación JWT del commit `2226b91` y el ownership de recursos del commit `0aff243`, adaptados al contrato actual: registro y login reales, sesiones revocables, permisos por rol, recursos asociados al usuario del token y protección de los endpoints según corresponda. El seed deja únicamente la cuenta administradora `admin` / `admin` y las localizaciones base del campus.

## Decisiones principales

- El backend es la fuente de verdad de los datos.
- Se amplió el schema Prisma en lugar de eliminar funcionalidades del frontend.
- El frontend obtiene todos los recursos paginando con `limit=100` y transforma los DTOs a los modelos actuales de `Data`.
- La URL del backend se configura con `VITE_API_URL`; por defecto es `http://localhost:3000`.
- CORS directo desde el backend, sin proxy de Vite.
- El store conserva `data`, `user` y `toast`, y añade `loading`, `error`, `reload`, `mapId`, `login`, `signUp`, `logout` y acciones de mutación.
- El antiguo “restablecer datos” local se sustituyó por una recarga desde el servidor.
- La autorización se aplica en el backend con guards globales y decoradores; el frontend solo oculta o muestra opciones, nunca es la única barrera.
- El `userId`, `organizerId`, `applicantId` y `managerId` de los recursos se toman siempre del token, no del cuerpo de la petición.
- El CRUD completo de usuarios queda restringido a administradores; para el resto se expone un directorio público mínimo (`id`, `name`, `role`, `faculty`).

## Base de datos y Prisma

### `server/prisma/schema.prisma`

- Nuevos enums:
  - `LocationRequestStatus { pending approved rejected }`
  - `ReactionType { positive negative }`
- `Category`: añadidos `icon` y `color`.
- `Location`: añadidos `address`, `hours`, `visits` y `art`.
- `Event`: añadidos `latitude`, `longitude`, `organizer`, `place`, `faculty`, `career`, `positive`, `negative`, `visits` y `art`.
- `User`: añadidos `faculty` y `password` (hash opcional); relación con `sessions`.
- `Session`: nuevo modelo con `id` (UUID de sesión), `userId`, `expiresAt`, `revokedAt` y `createdAt`, indexado por usuario y con borrado en cascada.
- `Reaction`: `type` reemplaza a `validated`.
- `Complaint`: añadido `ignored`.
- `LocationRequest`: añadidos `mapId`, `response` y relación con `Map`.
- Cascadas `onDelete: Cascade` en comentarios, reacciones y denuncias dependientes de eventos.
- Claves foráneas anotadas con `@db.Uuid`.

### Migración y seed

- `server/prisma/migrations/20261214213000_geouci_frontend_contract/migration.sql`
  - Migración generada y aplicada sobre la base local del puerto 5433.
  - Se resolvió previamente la migración fallida y se repararon los tipos UUID/FK necesarios antes de aplicar esta migración.
- `server/prisma/migrations/20261215090000_add_auth_sessions/migration.sql`
  - Añade `users.password` y crea la tabla `sessions`.
  - Aplicada con `bunx prisma migrate deploy`.
- `server/prisma/seed.ts`
  - Datos iniciales: 1 mapa, 7 categorías, 8 localizaciones base del campus y 1 usuario administrador.
  - La cuenta `admin` / `admin` se almacena con hash `scrypt` con sal y rol `manager`.
  - No se crean usuarios, eventos, comentarios, denuncias ni solicitudes adicionales.
  - Ejecutado con `bun run seed`.
- `server/prisma7.config.ts`
  - Configurado `migrations.seed`.
- `server/package.json`
  - Añadido script `seed`: `bun prisma/seed.ts`.
  - Añadido script `create:manager`: `bun scripts/create-manager.ts`.
- `server/scripts/create-manager.ts` (nuevo)
  - Crea o promueve un administrador desde la línea de comandos con `--email`, `--password`, `--name` y `--lapel`.
  - Si no se indica contraseña, la solicita de forma interactiva.
- `prisma generate` ejecutado para regenerar el cliente.

## Backend NestJS

### DTO y validaciones

Archivos modificados:

- `server/src/auth/dto/auth.dto.ts` (nuevo): `registerSchema` (`name`, `email`, `lapel`, `password` de 8 a 72 caracteres) y `loginSchema` (`identifier` para correo o usuario, `password`).
- `server/src/categories/dto/create-category.dto.ts`: `icon` y `color` opcionales.
- `server/src/locations/dto/create-location.dto.ts`: `address`, `hours`, `visits` y `art` opcionales.
- `server/src/events/dto/create-event.dto.ts`: campos geográficos y de presentación; `its_official` y `outstanding` opcionales. El `organizerId` no se acepta en el alta: sale del token.
- `server/src/events/dto/update-event.dto.ts`: `organizerId` opcional solo para reasignación por parte de un administrador.
- `server/src/users/dto/create-user.dto.ts`: añadidos `faculty` y `password` opcional (mínimo 8 caracteres).
- `server/src/users/dto/update-user.dto.ts`: PATCH parcial sin heredar valores por defecto del alta; `reason_suspension` admite `null`; `password` opcional para resetearla.
- `server/src/reactions/dto/create-reaction.dto.ts`: usa `type` con `ReactionType`; ya no acepta `userId`.
- `server/src/complaints/dto/create-complaint.dto.ts`: añadido `ignored`; ya no acepta `userId`.
- `server/src/comments/dto/create-comment.dto.ts`: ya no acepta `userId`.
- `server/src/locations-request/dto/create-locations-request.dto.ts`: añadidos `mapId` y `response`, entre otros campos del contrato; el `applicantId` sale del token y el `managerId` recibido se descarta.
- `server/src/locations-request/dto/update-locations-request.dto.ts`: PATCH parcial sin aplicar el `status` por defecto del alta.
- `server/src/locations-request/dto/decision-locations-request.dto.ts` (nuevo): DTOs de aprobación y rechazo, sin `managerId`.

### Autenticación, roles y ownership

Archivos nuevos:

- `server/src/auth/auth.module.ts`
  - Configura `JwtModule` con `JWT_SECRET` (obligatorio y de al menos 32 caracteres), `JWT_EXPIRES_IN` (8 horas por defecto), `JWT_ISSUER` y `JWT_AUDIENCE`.
  - Registra `JwtAuthGuard` y `RolesGuard` como guards globales mediante `APP_GUARD`.
- `server/src/auth/auth.service.ts`
  - Registro con comprobación de correo y solapín duplicados; la contraseña se guarda hasheada.
  - Login con verificación de contraseña, rechazo de usuarios suspendidos con `403` y creación de una sesión.
  - El JWT incluye `sub`, `jti`, `email`, `lapel` y `role`; la sesión se guarda en `sessions` con su fecha de caducidad.
  - `getSessionUser` invalida sesiones revocadas, caducadas o pertenecientes a usuarios suspendidos.
  - `logout` marca `revokedAt`, por lo que el token deja de servir aunque no haya expirado.
- `server/src/auth/password.ts`
  - Hash `scrypt` con sal aleatoria y comparación en tiempo constante.
- `server/src/auth/guards/roles.guard.ts`
  - Comprueba el rol del usuario adjunto a la petición.
- `server/src/auth/decorators/`
  - `@Public`: excluye una ruta de la autenticación.
  - `@Roles`: restringe una ruta a los roles indicados.
  - `@CurrentUser`: inyecta el usuario autenticado (o una de sus propiedades, como `sessionId`).
- `server/src/auth/interfaces/authuser.interface.ts`
  - Tipos `AuthUser`, `AuthenticatedUser` y `SessionPayload`.

Endpoints de autenticación:

- `POST /auth/register` (público): crea el usuario con rol `user` y devuelve token y datos de sesión.
- `POST /auth/login` (público): valida credenciales y devuelve `accessToken`, `tokenType`, `expiresIn` y `user`.
- `POST /auth/logout` (autenticado): revoca la sesión actual.
- `GET /auth/me` (autenticado): devuelve el usuario y su sesión.

Rutas públicas:

- `GET /`
- `POST /auth/register` y `POST /auth/login`
- `GET` de `categories`, `maps`, `locations`, `events`, `comments` y `reactions`
- `GET /users/directory`

El resto de rutas requiere token. Las mutaciones de eventos, comentarios, reacciones, denuncias y solicitudes admiten `user` y `manager`; el CRUD de usuarios, categorías, localizaciones, mapas y la consulta de denuncias quedan solo para `manager`.

Ownership:

- `server/src/common/helpers/ownership.helpers.ts` (nuevo): `isManager` y `assertOwner`, que permite la acción al propietario o a un administrador y lanza `403` en caso contrario.
- `server/src/events/events.service.ts`: el organizador del alta sale del token; un usuario normal no puede reasignarlo, mientras que un administrador sí puede hacerlo en un PATCH.
- `server/src/comments/comments.service.ts`: el autor sale del token y editar/eliminar valida propiedad.
- `server/src/complaints/complaints.service.ts`: la denuncia se asigna al usuario del token y su descarte queda para administradores.
- `server/src/reactions/reactions.service.ts`: la reacción se asigna al usuario del token y solo él puede cambiarla o eliminarla.
- `server/src/locations-request/locations-request.service.ts`: el solicitante sale del token; los usuarios normales solo ven sus solicitudes y los administradores ven todas. `approve` y `reject` usan el administrador del token y ya no aceptan `managerId` desde el cuerpo.
- `server/src/users/users.service.ts`: hashea las contraseñas del alta/edición, omite `password` en las respuestas y expone `findDirectory`, que solo devuelve `id`, `name`, `role` y `faculty`.

Configuración:

- `server/src/app.module.ts`: añadidos `ConfigModule` y `AuthModule`.
- `server/src/main.ts`: Swagger con autenticación Bearer.
- `server/.env` y `server/.env.example`: documentadas `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_ISSUER` y `JWT_AUDIENCE`.

### Lógica de servicios y controladores

- `server/src/reactions/reactions.service.ts`
  - Alta, cambio y eliminación de reacciones dentro de transacciones.
  - Validación de existencia del evento, prohibición de validar el evento propio y rechazo de reacciones duplicadas.
  - Actualización de contadores `positive`/`negative` del evento.
- `server/src/complaints/complaints.service.ts`
  - Valida que el evento denunciado exista.
  - Impide denunciar el propio evento.
- `server/src/comments/comments.service.ts`
  - Al editar un comentario actualiza `edited_at`.
- `server/src/locations-request/locations-request.service.ts`
  - Métodos transaccionales `approve` y `reject`.
  - `approve` crea la localización y actualiza la solicitud con administrador, respuesta, ubicación creada y fecha de cierre.
  - `reject` guarda el motivo, administrador y fecha de cierre.
  - Comprobación de que el usuario que decide tenga rol de administrador y que la solicitud siga pendiente.
- `server/src/locations-request/locations-request.controller.ts`
  - Nuevas rutas:
    - `POST /locations-request/:id/approve`
    - `POST /locations-request/:id/reject`
- `server/test/validation.spec.ts`
  - Actualizado para incluir `mapId` obligatorio en la validación de eventos.

### CORS y configuración

- `server/src/main.ts`
  - `app.enableCors(...)` con métodos `GET, POST, PATCH, DELETE, OPTIONS`.
  - Cabeceras permitidas: `Content-Type` y `Authorization`, necesarias para el token Bearer.
  - Orígenes por defecto:
    - `http://localhost:5173`
    - `http://127.0.0.1:5173`
    - `http://localhost:4173`
    - `http://127.0.0.1:4173`
  - Configurable mediante `CORS_ORIGIN` (lista separada por comas; si se define, reemplaza los valores por defecto).
- `server/.env.example`
  - Documentada la variable `CORS_ORIGIN`.

## Frontend React

### Capa de acceso a la API

Archivos nuevos:

- `src/api/client.ts`
  - URL base `API_URL` obtenida de `VITE_API_URL`.
  - Clase `ApiError`, objeto `api` y helper `getAll` para recorrer páginas con `limit=100`.
  - Token guardado en `sessionStorage` bajo `geouci-token`, con helpers `getAuthToken`, `setAuthToken` y `clearAuthToken`.
  - Cabecera `Authorization: Bearer <token>` añadida automáticamente cuando hay sesión.
- `src/api/types.ts`
  - DTOs y payloads de todos los recursos del backend.
  - Añadidos `ApiAuthUser`, `ApiDirectoryUser`, `ApiLoginResponse` y `RegisterPayload`.
  - Eliminados los IDs de usuario de los payloads de creación: los asigna el backend desde el token.
- `src/api/mappers.ts`
  - Funciones `mapCategory`, `mapLocation`, `mapUser`, `mapEvent`, `mapComment`, `mapComplaint`, `mapRequest`.
  - Añadidas `mapAuthUser` y `mapDirectoryUser`.
  - `votesByEvent` para reconstruir los votos desde `/reactions`.
  - `emptyData` para el estado inicial.
- `src/vite-env.d.ts`
  - Tipado de `VITE_API_URL`.
- `.env.example`
  - `VITE_API_URL=http://localhost:3000`.

### Store conectado al servidor

- `src/store.tsx`
  - Arranque con `GET /auth/me` cuando existe un token en `sessionStorage`; si el token no es válido se limpia la sesión.
  - `login(email, password)`, `signUp(payload)` y `logout()` reales contra la API; el registro y el login guardan el token y cargan los datos.
  - Carga paralela desde la API de:
    - `/categories`
    - `/maps`
    - `/locations`
    - `/events`
    - `/comments`
    - `/reactions`
  - Carga condicional según la sesión:
    - Invitados y usuarios normales usan `/users/directory`; los administradores usan `/users`.
    - `/complaints` solo se solicita a administradores.
    - `/locations-request` solo se solicita con sesión; el backend devuelve las propias para usuarios normales y todas para administradores.
  - Estado de `loading`, `error`, `reload` y `mapId`.
  - Acciones implementadas con peticiones reales y recarga posterior:
    - Eventos: crear, actualizar, destacar y eliminar.
    - Votos: crear, cambiar de tipo y eliminar.
    - Comentarios: crear, editar y eliminar.
    - Denuncias: crear y descartar.
    - Solicitudes: crear, aprobar y rechazar.
    - Categorías: crear, actualizar y eliminar.
    - Localizaciones: crear, actualizar y eliminar.
    - Usuarios: promover, bloquear y desbloquear.
  - Los errores de la API se muestran mediante el sistema de `toast`; un `401` en una acción limpia el token, cierra la sesión local y recarga los datos públicos.
  - No se guarda estado de negocio en `localStorage`; el token de sesión se conserva en `sessionStorage`.

### Pantallas y componentes

- `src/App.tsx`
  - Compuerta de carga inicial con indicador de carga.
  - Pantalla de error con botón “Reintentar conexión”.
  - El menú muestra “Iniciar sesión” solo para invitados y “Cerrar sesión” para usuarios autenticados; el cierre llama a la API y navega a `/acceso`.
- `src/pages.tsx`
  - Login real con usuario o correo y contraseña, mensajes de error del backend y estado de envío.
  - Formulario de registro con nombre, correo, solapín y contraseña, con alternancia entre “Iniciar sesión” y “Crear cuenta”.
  - `RequireUser` redirige a `/acceso` si no hay sesión y reserva las pantallas de administración a administradores.
  - Perfil: datos del servidor, recarga y cierre de sesión real.
  - Votar, comentar, editar/eliminar comentarios, denunciar y eliminar eventos conectados al store.
- `src/validation.ts`
  - `loginSchema` actualizado para aceptar usuario o correo y contraseña.
  - `registerSchema` (nuevo): nombre, correo válido, solapín y contraseña de 8 a 72 caracteres.
- `src/forms.tsx`
  - `EventForm` crea y edita eventos mediante la API.
  - `RequestForm` crea solicitudes mediante la API.
  - Conversión de fechas ISO del backend a `datetime-local` en edición.
- `src/admin.tsx`
  - Categorías, localizaciones, eventos, denuncias, usuarios y solicitudes usan las acciones del store.
  - Aprobación/rechazo de solicitudes con confirmación y motivo cuando corresponde.
  - Textos actualizados para indicar que los datos provienen del servidor.
- `src/model.ts`
  - Añadido helper `toDateTimeLocal`.
- `src/main.tsx`
  - `BrowserRouter` con `basename` derivado de `import.meta.env.BASE_URL`, para funcionar bajo `/Geo-UCI/`.
- `src/Map.tsx`
  - La imagen `campus.svg` se carga usando `BASE_URL`, corrigiendo el 404 bajo `/Geo-UCI/`.

## Verificación realizada

### Build y pruebas automatizadas

- Frontend:
  - `bun run build` — correcto.
  - `bun run test` — **9/9** pruebas superadas.
- Backend:
  - `bun run build` — correcto.
  - `bun run test` — **62/62** pruebas superadas en 27 archivos, incluidas las de hash de contraseñas, sesiones, guards y permisos.

### Pruebas funcionales de extremo a extremo

Se levantaron backend y Vite y se verificó en navegador y mediante llamadas directas a la API:

- Carga del mapa y datos reales desde PostgreSQL, también sin sesión.
- Endpoints públicos y protegidos: `GET /categories` y `GET /users/directory` sin token; `GET /users` responde `401` sin token.
- El directorio público no expone correo ni solapín.
- Login real con la cuenta administradora y con una cuenta registrada.
- Contraseña incorrecta devuelve `401` y una cuenta suspendida devuelve `403`.
- Registro desde la UI con un usuario nuevo, inicio de sesión automático y persistencia de la sesión al recargar.
- Logout desde el perfil y desde el menú; el token revocado deja de servir en `/auth/me`.
- Permisos por rol: un usuario normal no lista usuarios, no ve denuncias y no puede aprobar solicitudes; el administrador sí.
- Ownership: un usuario no puede editar el evento ni el comentario de otra persona, y solo ve sus propias solicitudes.
- Los IDs de organizador, autor, denunciante, solicitante y administrador se toman del token aunque el cuerpo envíe otro valor.
- Aprobar dos veces una solicitud devuelve `400`.
- CORS con cabecera `Authorization` y preflight `OPTIONS` permitidos para el origen de Vite.
- Crear, editar y eliminar eventos.
- Crear, cambiar y eliminar reacciones, comprobando contadores del evento.
- Crear, editar y eliminar comentarios.
- Crear denuncias y descartarlas desde administración.
- Crear solicitudes, aprobarlas y rechazarlas desde el panel de administración.
- Crear, editar y eliminar categorías.
- Crear, editar y eliminar localizaciones.
- Bloquear, desbloquear y promover usuarios, verificando que un PATCH no reinicie rol ni estado.
- Recargar datos desde el perfil.
- CORS permitido para `http://localhost:5173` y para `http://127.0.0.1:5173`; un origen externo no configurado no recibe cabecera de origen permitido.

Al finalizar las pruebas, la base de datos se restauró al estado inicial del seed y los servidores de prueba se detuvieron.

## Estado final del repositorio

- Sin commit realizado.
- `tsconfig.tsbuildinfo` restaurado a su versión del repositorio.
- Los cambios pendientes ajenos a esta tarea no se tocaron:
  - Eliminaciones en `eq-geouci/server/**`.
  - Lockfiles sin trackear (`bun.lock`, `server/bun.lock`).

## Cómo ejecutar localmente

Backend:

```bash
cd server
bun run start:dev
```

Frontend:

```bash
bun run dev
```

Abrir:

```text
http://localhost:5173/Geo-UCI/
```

Si el backend no está en `http://localhost:3000`, crear `.env` en la raíz con:

```env
VITE_API_URL=http://localhost:3000
```

### Cuenta administradora

Tras ejecutar `bun run seed` en `server/`:

| Perfil | Usuario | Contraseña |
| --- | --- | --- |
| Administrador | `admin` o `admin@uci.cu` | `admin` |

La cuenta tiene rol `manager` y acceso a todas las pantallas de administración. También se puede crear una cuenta nueva desde el formulario de registro.

> Cambia la contraseña de `admin` antes de desplegar la aplicación en un entorno real.

### Crear un administrador adicional

Desde `server/`:

```bash
bun run create:manager -- --email admin2@uci.cu --password "una-clave-segura"
```

Si se omite `--password`, el script la solicita de forma interactiva. El secreto JWT y su caducidad se configuran en `server/.env` con `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_ISSUER` y `JWT_AUDIENCE`; `JWT_SECRET` debe tener al menos 32 caracteres y no debe reutilizarse el valor de desarrollo en producción.
