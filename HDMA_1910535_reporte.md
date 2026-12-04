# Reporte Técnico: Sistema Integral de Gestión Bibliotecaria

- **Alumno:** Miguel Ángel Hernández Díaz (`HDMA`)
- **Número de cuenta:** `1910535`
- **Unidad de Aprendizaje:** Tecnologías Computacionales I (LINC49) — Facultad de Ingeniería, UAEMex
- **Ciclo:** 2026B
- **Repositorio:** `https://github.com/MiguelHernandezDiaz/biblioteca`

---

## 1. Especificaciones del Sistema Desarrollado

El **Sistema Integral de Gestión Bibliotecaria** es una aplicación web cliente-servidor diseñada para digitalizar la operación bibliotecaria: registro y autenticación de usuarios, alta de libros con consulta automática de carátulas, control de préstamos y devoluciones en tiempo real con persistencia relacional en PostgreSQL e inspección directa de tablas.

### 1.1 Actores y Control de Acceso Basado en Roles (RBAC)

El sistema implementa dos perfiles operativos validados en el servidor mediante sesiones `HttpOnly`:

- **Administrador (`admin`):** Posee control total sobre la plataforma. Puede dar de alta nuevos libros, editar metadatos, existencias y estado activo de cualquier ejemplar, crear y modificar cuentas de usuario, consultar todos los préstamos activos y auditar directamente las tablas de PostgreSQL desde la pestaña *Inspector*.
- **Lector (`lector`):** Puede crear su propia cuenta con su nombre, correo y contraseña desde el registro público. Una vez autenticado, puede explorar el catálogo de libros con existencias disponibles y sus portadas, solicitar préstamos a su nombre (plazo por defecto de 7 días), consultar exclusivamente sus préstamos activos y registrar su devolución.

### 1.2 Credenciales Iniciales de Prueba

La precarga automática (`datos_iniciales.json`) habilita cuentas iniciales para validar ambos perfiles operativos en el arranque limpio de PostgreSQL:

| Perfil (`rol`) | Correo Electrónico | Contraseña Inicial |
| :--- | :--- | :--- |
| `admin` | `admin@biblioteca.uaemex.mx` | `Admin2026!` |
| `lector` | `lector@biblioteca.uaemex.mx` | `Lector2026!` |

---

## 2. Tecnologías y Arquitectura Utilizadas en el Desarrollo

La aplicación sigue una arquitectura cliente-servidor desacoplada mediante una API REST en formato JSON, desplegada sobre microservicios en contenedores Docker (`api` + `db`).

### 2.1 Diagrama de Arquitectura

```mermaid
flowchart LR
    Cliente[Navegador Web<br/>HTML5 + Tailwind CSS + JS ES6+] -->|HTTP :8000 /api/*| API[Contenedor: biblioteca_api<br/>Python 3.12 · Django 4.2 + DRF]
    API -->|TCP :5432 / Django ORM| DB[(Contenedor: biblioteca_db<br/>PostgreSQL 16 Alpine)]
    DB --- Vol[(Volumen Docker:<br/>postgres_data)]
    Cliente -.->|HTTPS REST| Ext[Open Library API<br/>Books & Covers]
```

> **Nota Arquitectónica:** El contenedor `biblioteca_api` de Django sirve directamente tanto la interfaz HTML inicial (`GET /`) como todos los endpoints de la API REST (`/api/...`) en el puerto `8000`, utilizando `django-cors-headers` para el control de orígenes, simplificando el despliegue a dos servicios sincronizados (`api` + `db`).

### 2.2 Stack Tecnológico Completo

| Capa / Componente | Tecnología / Herramienta | Versión / Detalle | Función Específica en el Proyecto |
| :--- | :--- | :--- | :--- |
| **Lenguaje Backend** | Python | Python 3.12 (slim) | Ejecuta la lógica de negocio, validaciones, serialización y control de transacciones. |
| **Framework Web y API** | Django + DRF | Django 4.2.30 + DRF | Gestiona el enrutamiento URL, ORM relacional, sesiones en base de datos y endpoints REST JSON. |
| **Base de Datos Relacional** | PostgreSQL | PostgreSQL 16 (Alpine) | Almacena de forma persistente `usuarios`, `libros`, `prestamos` y `django_session` con integridad referencial. |
| **Frontend (Estructura)** | HTML5 Semántico | Template único (`app/templates/app/index.html`) | Estructura las vistas de acceso/registro, catálogo con portadas, préstamos, administración, modales e inspector. |
| **Frontend (Estilos)** | Tailwind CSS | v3 (vía CDN) | Interfaz responsiva en tema oscuro (`slate` / `emerald` / `cyan` / `amber`). |
| **Frontend (Lógica)** | JavaScript (ES6+) | Vanilla JS + Fetch API | Controla navegación SPA, peticiones con `credentials: 'same-origin'`, escape XSS y modales de edición. |
| **Servicio Externo** | Open Library API | Books API & Covers API | Consulta metadatos bibliográficos y descarga carátulas oficiales a partir del ISBN. |
| **Orquestación** | Docker + Docker Compose | Compose v2 + `.env` | Orquesta los servicios `api` y `db` en `biblioteca_net` con `healthcheck` y volumen persistente. |

### 2.3 Esquema Relacional de Base de Datos (PostgreSQL)

| Tabla PostgreSQL | Modelo Django | Campos Principales y Restricciones |
| :--- | :--- | :--- |
| `usuarios` | `app.models.Usuario` | `id` (PK, BigAutoField), `nombre` (VARCHAR 150), `email` (VARCHAR 254, UNIQUE), `password` (VARCHAR 128, hash `PBKDF2-SHA256`), `rol` (`'admin'` \| `'lector'`), `activo` (BOOLEAN), `creado_en` (TIMESTAMPTZ). |
| `libros` | `app.models.Libro` | `id` (PK, BigAutoField), `titulo` (VARCHAR 255), `autor` (VARCHAR 200), `isbn` (VARCHAR 30, UNIQUE normalizado), `copias_totales` (INT >= 0), `copias_disponibles` (INT >= 0), `portada_url` (URL / NULL), `activo` (BOOLEAN), `creado_en` (TIMESTAMPTZ). |
| `prestamos` | `app.models.Prestamo` | `id` (PK, BigAutoField), `libro_id` (FK -> `libros.id`, CASCADE), `usuario_id` (FK -> `usuarios.id`, CASCADE), `fecha_prestamo` (TIMESTAMPTZ), `fecha_limite` (TIMESTAMPTZ), `fecha_devolucion` (TIMESTAMPTZ / NULL), `estado` (`'activo'` \| `'devuelto'`). |
| `django_session` | `django.contrib.sessions` | `session_key` (PK), `session_data` (TEXT cifrado con `SECRET_KEY` conteniendo `usuario_id`), `expire_date` (TIMESTAMPTZ). |

### 2.4 Arquitectura de Endpoints de la API REST

| Método | Ruta URL | Acceso | Descripción de la Operación |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Público | Renderiza la interfaz web principal (`app/templates/app/index.html`). |
| `POST` | `/api/auth/login/` | Público | Valida credenciales contra usuarios activos y crea la cookie de sesión `HttpOnly`. |
| `POST` | `/api/auth/register/` | Público | Registra un nuevo usuario con `rol='lector'` y abre sesión automáticamente. |
| `POST` | `/api/auth/logout/` | Autenticado | Elimina la sesión activa del servidor mediante `request.session.flush()`. |
| `GET` | `/api/auth/me/` | Autenticado | Devuelve los datos del usuario autenticado actual o HTTP `401` si no hay sesión. |
| `GET`, `POST` | `/api/libros/` | Autenticado / Admin | `GET` lista libros activos con stock > 0 (o todos con `?todos=1`); `POST` crea un libro nuevo. |
| `PATCH` | `/api/libros/<id>/` | Solo Admin | Actualiza parcialmente datos, existencias, portada o estado de un libro. |
| `GET`, `POST` | `/api/usuarios/` | Solo Admin | `GET` lista todos los usuarios; `POST` crea un usuario con el rol seleccionado. |
| `PATCH` | `/api/usuarios/<id>/` | Solo Admin | Edita datos, rol, estado activo o restablece contraseña de un usuario. |
| `GET`, `POST` | `/api/prestamos/` | Autenticado | `GET` lista préstamos activos (propios para lector, todos para admin); `POST` registra préstamo atómico. |
| `POST` | `/api/prestamos/<id>/devolver/` | Autenticado | Marca un préstamo como devuelto y repone `+1` en `copias_disponibles`. |
| `GET` | `/api/sistema/tablas/` | Solo Admin | Devuelve el volcado estructurado de `usuarios`, `libros` y `prestamos` desde PostgreSQL. |

---

## 3. Flujo Operativo de la Aplicación y Evidencia Visual

### Flujo 1: Pantalla de Acceso — Inicio de Sesión y Registro Público

- **Acción ejecutada:** Visualización de la pantalla inicial en `http://localhost:8000/` mostrando las pestañas *Iniciar Sesión* y *Crear Cuenta*, realizando el acceso como `admin@biblioteca.uaemex.mx` (contraseña `Admin2026!`) y como `lector@biblioteca.uaemex.mx` (contraseña `Lector2026!`), además del registro público de un nuevo lector.
- **Resultado esperado en interfaz:** Al registrar una cuenta nueva se valida la confirmación de contraseña e ingresa automáticamente con rol `(lector)`; al entrar como administrador se habilitan las 4 pestañas de navegación.
- **Comportamiento técnico / API:** Peticiones `POST /api/auth/register/` y `POST /api/auth/login/` con almacenamiento de contraseña cifrada `PBKDF2-SHA256` y emisión de cookie `sessionid`.

![Pantalla de Inicio de Sesión](docs/images/01_login.png)

![Formulario de Registro Público de Lector](docs/images/03_registro_lector.png)

![Barra de Navegación Completa para Administrador](docs/images/02_navegacion_admin.png)

---

### Flujo 2: Panel de Administración — Alta de Libros con Open Library por ISBN

- **Acción ejecutada:** En la pestaña *Administración*, ingreso de un ISBN válido y clic en *Buscar ISBN* antes de guardar el ejemplar.
- **Resultado esperado en interfaz:** El sistema consulta Open Library, autocompleta título, autor y URL de carátula, y muestra la vista previa de la portada en el formulario.
- **Comportamiento técnico / API:** Consulta asíncrona a `https://openlibrary.org/api/books` y vinculación de imagen desde `https://covers.openlibrary.org/b/isbn/<ISBN>-L.jpg` mediante `POST /api/libros/`.

![Alta de Libros con Open Library por ISBN](docs/images/04_admin_alta_libro_isbn.png)

---

### Flujo 3: Catálogo Disponible con Portadas Reales y Disponibilidad

- **Acción ejecutada:** Navegación a la pestaña *Catálogo Disponible* tras la precarga inicial o alta de ejemplares.
- **Resultado esperado en interfaz:** Cada libro se presenta en una tarjeta con su carátula obtenida de Open Library, título, autor, ISBN, etiqueta de copias disponibles y botón *Solicitar Préstamo* (con respaldo visual si carece de portada).
- **Comportamiento técnico / API:** `GET /api/libros/` filtra exclusivamente registros con `activo=True` y `copias_disponibles > 0`.

![Catálogo Disponible con Portadas Reales](docs/images/05_catalogo_disponible.png)

---

### Flujo 4: Administración — Edición de Libros e Inventario y Gestión de Usuarios

- **Acción ejecutada:** Revisión de las tablas *Inventario y Edición de Libros* y *Gestión y Edición de Usuarios* y apertura de los modales de edición para actualizar existencias, datos bibliográficos, roles o contraseñas.
- **Resultado esperado en interfaz:** Los cambios guardados se reflejan de inmediato en las tablas sin recargar el navegador, manteniendo protegida la cuenta del administrador en sesión.
- **Comportamiento técnico / API:** Peticiones `PATCH /api/libros/<id>/` y `PATCH /api/usuarios/<id>/` con serialización parcial en Django REST Framework.

![Inventario y Edición de Libros](docs/images/06_admin_inventario_libros.png)

![Gestión y Edición de Usuarios](docs/images/07_admin_gestion_usuarios.png)

---

### Flujo 5: Solicitud de Préstamo y Devolución de Ejemplares (Flujo del Lector)

- **Acción ejecutada:** Un usuario solicita un libro desde el catálogo, revisa la pestaña *Préstamos Activos* y pulsa *Devolver Libro*.
- **Resultado esperado en interfaz:** Al prestar, el stock disminuye (y si llega a `0` desaparece del catálogo disponible); en *Préstamos Activos* aparece el registro con su fecha límite y al devolver se restaura el stock.
- **Comportamiento técnico / API:** `POST /api/prestamos/` y `POST /api/prestamos/<id>/devolver/` ejecutados con `transaction.atomic()` y bloqueo `select_for_update()` en PostgreSQL.

![Tarjeta de Solicitud de Préstamo](docs/images/08_solicitar_prestamo.png)

![Listado de Préstamos Activos y Devolución](docs/images/09_prestamos_activos.png)

---

### Flujo 6: Inspector de Base de Datos PostgreSQL (Auditoría Administrativa)

- **Acción ejecutada:** Acceso a la pestaña *Inspector* como administrador, alternando entre las tablas `prestamos`, `libros` y `usuarios`, y utilizando el buscador en tiempo real.
- **Resultado esperado en interfaz:** Se despliegan en formato tabular los registros reales persistidos en PostgreSQL, incluyendo estados `'activo'`/`'devuelto'`, fechas de devolución y URLs de portada.
- **Comportamiento técnico / API:** `GET /api/sistema/tablas/` consulta los modelos ORM ordenados por ID y devuelve el conteo total por tabla en formato JSON.

![Inspector PostgreSQL — Tabla prestamos](docs/images/10_inspector_prestamos.png)

![Inspector PostgreSQL — Tabla libros](docs/images/11_inspector_libros.png)

![Inspector PostgreSQL — Tabla usuarios](docs/images/12_inspector_usuarios.png)

---

## 4. Decisiones Técnicas y Modelo de Seguridad

- **Transacciones atómicas y control de concurrencia:** Las operaciones de préstamo y devolución en `app/views.py` se ejecutan dentro de `transaction.atomic()` con `select_for_update()`, evitando condiciones de carrera cuando varios usuarios solicitan la última copia disponible simultáneamente.
- **Seguridad de contraseñas y sesiones:** Las contraseñas utilizan `make_password` / `check_password` con algoritmo `PBKDF2-SHA256` de Django (`600,000` iteraciones en `datos_iniciales.json`), y las sesiones se almacenan en PostgreSQL (`django_session`) con cookie `HttpOnly`.
- **Control de arranque en Docker Compose:** El contenedor `api` espera mediante `depends_on` (`condition: service_healthy`) a que `pg_isready` confirme disponibilidad de PostgreSQL; `scripts/start.sh` aplica migraciones, carga `datos_iniciales.json` si la base está vacía y sincroniza las secuencias autoincrementales de PostgreSQL.
- **Integración Continua con GitHub Actions:** `.github/workflows/ci.yml` verifica que no exista ningún archivo `.env` en el repositorio, valida `compose.yaml`, construye la imagen Docker de la API y ejecuta la suite `pytest`.

---

## 5. Pruebas Realizadas

Se implementó la suite `tests/test_api.py` utilizando `APIClient` de Django REST Framework para validar:

1. Entrega de la interfaz HTML principal en `GET /` y registro público de lectores (`POST /api/auth/register/`).
2. Restricción de acceso RBAC (`403 Forbidden`) cuando un lector intenta crear libros, listar usuarios o consultar el inspector.
3. Inicio de sesión como administrador, alta de libro con normalización de ISBN, registro de préstamo con decremento de `copias_disponibles`, devolución con restauración de inventario y consulta de `/api/sistema/tablas/`.

Comando de ejecución:

```bash
docker compose run --rm -e USE_SQLITE=1 api pytest -v
```

---

## 6. Referencias y Declaración de Código de Terceros

- Django Software Foundation. (2026). *Django 4.2 Documentation*. https://docs.djangoproject.com
- Encode OSS. (2026). *Django REST Framework*. https://www.django-rest-framework.org
- Docker Inc. (2026). *Compose file reference and multi-container applications*. https://docs.docker.com
- PostgreSQL Global Development Group. (2026). *PostgreSQL 16 Documentation*. https://www.postgresql.org
- Internet Archive. (2026). *Open Library Books API & Covers API*. https://openlibrary.org

### Declaración de Código de Terceros

- **Bibliotecas y software de código abierto:** Django, Django REST Framework, django-cors-headers, Psycopg2, Pytest y pytest-django (Python); Tailwind CSS v3 vía CDN; imágenes oficiales `python:3.12-slim` y `postgres:16-alpine`.
- **Herramientas de asistencia:** Se utilizó asistencia de modelos de lenguaje durante el desarrollo para la depuración de contenedores Docker, estructuración de plantillas iniciales y documentación técnica, siendo todo el código revisado y validado por el autor.
