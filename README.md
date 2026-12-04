# Sistema Integral de Gestión Bibliotecaria — Django + DRF + PostgreSQL + Docker

Proyecto para la unidad de aprendizaje **Tecnologías Computacionales I (LINC49)**, Facultad de Ingeniería, UAEMex (Ciclo 2026B).

## Arquitectura del sistema

- **Backend y Frontend (`api` — Python 3.12 + Django 4.2 + DRF):** Sirve directamente la interfaz web (`app/templates/app/index.html`) en `/` y todos los endpoints de la API REST (`/api/...`) en el puerto `8000`, utilizando `django-cors-headers`, sesiones `HttpOnly` persistidas en `django_session` y hashes `PBKDF2-SHA256`.
- **Base de datos (`db` — PostgreSQL 16 Alpine):** Almacena de forma persistente las tablas `usuarios`, `libros`, `prestamos` y `django_session` mediante volumen nombrado (`postgres_data`), con `healthcheck` mediante `pg_isready`.
- **Datos iniciales (`datos_iniciales.json`):** Precarga automáticamente 4 usuarios, 7 libros y 5 préstamos de ejemplo al arrancar por primera vez si la tabla `usuarios` está vacía.

## Requisitos previos

- Git
- Docker Engine y Docker Compose v2 (`docker compose`)

## Instalación y ejecución desde cero

1. Clonar el repositorio y entrar al directorio del proyecto:
   ```bash
   git clone https://github.com/MiguelHernandezDiaz/biblioteca.git
   cd biblioteca
   ```

2. Crear el archivo de variables de entorno a partir de la plantilla y asignar una contraseña para PostgreSQL y una `SECRET_KEY`:
   ```bash
   cp .env.example .env
   ```

3. Construir las imágenes y levantar los servicios (`db` y `api`):
   ```bash
   docker compose up --build -d
   ```

4. Abrir en el navegador:
   - **Aplicación web:** `http://localhost:8000/`

## Credenciales de acceso inicial

Al iniciar por primera vez con una base de datos limpia se precargan automáticamente las siguientes cuentas de prueba desde `datos_iniciales.json`:

| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| **Administrador** | `admin@biblioteca.uaemex.mx` | `Admin2026!` |
| **Lector** | `lector@biblioteca.uaemex.mx` | `Lector2026!` |

> Si ya habías ejecutado el proyecto previamente con otro volumen de base de datos, reinicia el volumen antes de volver a levantar los contenedores para cargar estos usuarios:
> ```bash
> docker compose down -v --remove-orphans && docker compose up --build -d
> ```

## Ejecución de pruebas automatizadas

Con las imágenes construidas, ejecuta la suite de pruebas con `pytest`:

```bash
docker compose run --rm -e USE_SQLITE=1 api pytest -v
```

## Persistencia de datos y apagado

- Detener los contenedores conservando los datos:
  ```bash
  docker compose down
  ```

- Detener y eliminar también los volúmenes (reinicio limpio):
  ```bash
  docker compose down -v
  ```

## Estructura del proyecto

- `core/` — Configuración principal de Django (`settings.py`, `urls.py`, `wsgi.py`).
- `app/` — Aplicación principal (`models.py`, `serializers.py`, `views.py`, `urls.py`, `migrations/`, `templates/app/index.html`).
- `datos_iniciales.json` — Fixture inicial de usuarios, libros y préstamos.
- `tests/` — Suite de pruebas automatizadas con `pytest` y `APIClient`.
- `scripts/start.sh` — Script de arranque (migraciones, carga inicial y servidor Django).
- `Dockerfile`, `compose.yaml` — Definición multi-contenedor (`api` + `db`).
- `docs/images/` — Capturas de evidencia incluidas en el reporte técnico.
- `HDMA_1910535_reporte.md` — Reporte técnico ilustrado del proyecto.
- `HDMA_1910535_guia.md` — Guía de estudio de la asignatura.
