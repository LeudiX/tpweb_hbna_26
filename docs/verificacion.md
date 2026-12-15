# Cobertura y verificación

## Cobertura de los requisitos funcionales

| Requisitos                    | Implementación                                                            |
| ----------------------------- | ------------------------------------------------------------------------- |
| RF1–4 · Eventos               | Crear, listar, modificar los propios y eliminar con confirmación          |
| RF5 · Autenticar              | Acceso real con JWT, registro, error de credenciales y cuenta suspendida  |
| RF6 · Solicitar localización  | Formulario, validación, confirmación y seguimiento del estado             |
| RF7 · Listar localizaciones   | Menú, catálogo y administración                                           |
| RF8–11 · Categorías           | Listar, crear, modificar y eliminar con bloqueo de asociaciones           |
| RF12 · Denunciar              | Motivo obligatorio; revisión privada del administrador                    |
| RF13 · Reaccionar             | Validación binaria y única selección vigente; bloqueo en evento propio    |
| RF14–17 · Comentarios         | Crear, listar, editar y eliminar según autor o rol                        |
| RF18 · Mapa                   | OpenStreetMap con Leaflet, marcadores diferenciados y vista del campus    |
| RF19–20 · Detalles            | Ventanas de localización y evento sobre el mapa                           |
| RF21–22 · Rutas               | Recorrido estimado hacia lugar o evento con origen seleccionable          |
| RF23–24 · Navegación del mapa | Zoom, arrastre y gestos de Leaflet                                        |
| RF25–27 · Localizaciones      | Crear, eliminar una o varias y modificar                                  |
| RF28–29 · Usuarios            | Listar, buscar y suspender o desbloquear con confirmación                 |
| RF30 · Destacados             | Destacar y retirar destacado; prioridad en el catálogo                    |
| RF31–33 · Solicitudes         | Listar, aprobar con incorporación al mapa y rechazar con motivo           |
| RF34 · Estadísticas           | Cantidades, categoría, ordenación y listados de visitas                   |
| RF35–36 · Búsqueda            | Nombre y descripción en mapa, eventos y lugares, con estado vacío         |
| RF37 · Tipo de localización   | Oficial o comunitaria desde la gestión o aprobación                       |

## Arquitectura verificada

- Frontend React 19 con Vite, React Router y Leaflet.
- Backend NestJS con Prisma y PostgreSQL.
- Autenticación JWT con sesiones revocables almacenadas en la base de datos.
- Contraseñas protegidas con `scrypt` y sal.
- Guards globales de autenticación y roles.
- Ownership de eventos, comentarios, reacciones, denuncias y solicitudes.
- CORS configurado para el origen de Vite y la cabecera `Authorization`.

## Comprobaciones realizadas

- Compilación de TypeScript y Vite para producción.
- Pruebas del frontend: **9/9**.
- Pruebas del backend: **62/62** en 27 archivos.
- Carga del mapa y de los datos desde PostgreSQL, también sin sesión.
- Login con `admin` y con correo, cierre de sesión y revocación del token.
- Registro desde la interfaz y persistencia de la sesión al recargar.
- Permisos por rol y protección de los endpoints de administración.
- Ownership de recursos y asignación de identificadores desde el token.
- Directorio público sin correo ni solapín.
- Creación, edición y eliminación de eventos, comentarios, reacciones y denuncias.
- Aprobación y rechazo de solicitudes, incluida la doble aprobación.
- Creación, edición y eliminación de categorías y localizaciones.
- Suspensión, desbloqueo y promoción de usuarios desde administración.
- Preflight CORS con `Authorization`.

## Capturas

- [Mapa en móvil](capturas/mapa-movil.jpg)
- [Controles del mapa en móvil](capturas/controles-mapa-movil.jpg)
- [Mapa en escritorio](capturas/mapa-escritorio.jpg)

## Datos iniciales

El seed crea un mapa, las categorías base, ocho localizaciones del campus y la cuenta administradora `admin` / `admin`. No se cargan usuarios, eventos, comentarios, denuncias ni solicitudes de prueba. La contraseña de la cuenta administradora debe cambiarse antes de un despliegue real.
