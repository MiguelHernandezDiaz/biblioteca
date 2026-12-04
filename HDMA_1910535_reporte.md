# Reporte Técnico: Sistema de Gestión de Biblioteca Contenedorizado

- **Alumno:** Miguel Ángel Hernández Díaz (`HDMA`)
- **Número de cuenta:** `1910535`
- **Unidad de Aprendizaje:** Tecnologías Computacionales I (LINC49) — Facultad de Ingeniería, UAEMex
- **Ciclo:** 2026B
- **Repositorio:** `https://github.com/MiguelHernandezDiaz/biblioteca`

---

## 1. Resumen del Proyecto y Arquitectura

El **Sistema de Gestión de Biblioteca** es una aplicación web multi-contenedor diseñada para administrar el catálogo bibliográfico, usuarios autenticados y el control de préstamos y devoluciones en tiempo real. Además, integra consulta automática de metadatos bibliográficos por código ISBN mediante las APIs públicas de Open Library y Google Books.

### Diagrama de Arquitectura

```mermaid
flowchart LR
    Cliente[Navegador Web / Móvil] -->|HTTP :80| Nginx[Contenedor: biblioteca_nginx<br/>Nginx Alpine Proxy Inverso]
    Nginx -->|HTTP interno :8000| API[Contenedor: biblioteca_api<br/>FastAPI + Uvicorn + UI Estática]
    API -->|TCP :5432 / SQLAlchemy| DB[(Contenedor: biblioteca_db<br/>PostgreSQL 16 Alpine)]
    DB --- Vol[(Volumen Docker:<br/>postgres_data)]
    API -.->|HTTPS REST| Ext[Open Library / Google Books API]
```

### Componentes principales

- **Capa de Entrada (`biblioteca_nginx`):** Servidor Nginx basado en `nginx:alpine` configurado como proxy inverso en el puerto `80`. Recibe todas las peticiones HTTP entrantes, incorpora encabezados de trazabilidad (`X-Real-IP`, `X-Forwarded-For`) y reenvía el tráfico hacia el servicio interno `api` en el puerto `8000`, evitando exponer directamente el servidor de aplicaciones al exterior.
- **Capa de Lógica y Presentación (`biblioteca_api`):** Construida sobre `python:3.12-slim` con FastAPI y Uvicorn. Expone una API RESTful documentada con OpenAPI/Swagger (`/docs`), sirve la interfaz gráfica web en `/` (`/static/index.html`, `styles.css`, `app.js`), gestiona la autenticación con tokens firmados `HMAC-SHA256` y hashes de contraseña `PBKDF2-SHA256`, y realiza la precarga inicial de datos (`seed.py`).
- **Capa de Persistencia (`biblioteca_db`):** Motor relacional PostgreSQL 16 (`postgres:16-alpine`) aislado en la red interna `biblioteca_net`. Almacena las tablas `libros`, `usuarios` y `prestamos` en el volumen nombrado `postgres_data`.

---

## 2. Modelo de Servicio y Despliegue en la Nube

### Clasificación del modelo de servicio en la nube

La solución se diseñó bajo un enfoque híbrido orientado a **CaaS (Containers as a Service)** y **PaaS (Platform as a Service)**:

- **En desarrollo y despliegue con Docker Compose (`compose.yaml`):** Se comporta como una arquitectura **CaaS**, donde cada componente (proxy, aplicación, base de datos) se empaqueta en su propia imagen OCI mediante un `Dockerfile` independiente, garantizando portabilidad entre sistemas operativos (Linux, macOS y Windows).
- **Comparativa con IaaS y SaaS:**
  - **IaaS (Infrastructure as a Service):** Si se desplegara en una máquina virtual (ej. AWS EC2, DigitalOcean Droplet o servidor institucional Debian/Lubuntu), el administrador gestiona el sistema operativo anfitrión y el motor Docker, ejecutando `docker compose up -d`.
  - **CaaS / PaaS gestionado:** Las imágenes generadas pueden desplegarse directamente en servicios como Google Cloud Run, AWS ECS o Azure Container Apps, delegando el escalado y la alta disponibilidad al proveedor mientras se utiliza una base de datos gestionada (Cloud SQL / RDS).

### Estrategia de despliegue, red y persistencia

- **Aislamiento de red:** Todos los contenedores comparten una red bridge privada (`biblioteca_net`). Únicamente el puerto configurado en `NGINX_PORT` (por defecto `80`) se publica hacia el host.
- **Orden de arranque controlado:** El servicio `db` incorpora un `healthcheck` con `pg_isready`. El servicio `api` utiliza `depends_on` con `condition: service_healthy`, evitando fallos de conexión durante la inicialización de PostgreSQL.
- **Gestión de configuración:** Ningún secreto se incluye en las imágenes ni en el control de versiones. Todas las credenciales se inyectan en tiempo de ejecución mediante el archivo `.env` (basado en `.env.example`).

---

## 3. Decisiones Técnicas y de Diseño

- **FastAPI + Pydantic v2:** Se eligió FastAPI por su alto rendimiento sobre ASGI, tipado estático en Python 3.12, validación automática de esquemas de entrada/salida y generación nativa de documentación interactiva en `/docs`.
- **Nginx como Proxy Inverso frente a Uvicorn:** Uvicorn está optimizado para ejecutar código asíncrono en Python, mientras que Nginx gestiona eficientemente conexiones concurrentes, tiempos de espera y enrutamiento HTTP en el puerto estándar `80`.
- **Autenticación con librería estándar de Python (`hashlib` + `hmac`):** Para evitar conflictos de compilación de extensiones C en imágenes `python:3.12-slim` y mantener trazabilidad total del código de seguridad, se implementó derivado de claves `PBKDF2-HMAC-SHA256` con sal aleatoria de 128 bits por usuario y tokens firmados con `HMAC-SHA256`.
- **Doble fuente de consulta ISBN:** El endpoint `GET /libros/buscar-isbn/{isbn}` consulta primero la API abierta de Open Library y, en caso de no encontrar registro, consulta automáticamente Google Books API con un tiempo límite (`timeout=5s`) para evitar bloqueos.
- **Integración Continua con GitHub Actions:** Se configuró `.github/workflows/ci.yml` para validar automáticamente en cada `push` que no exista ningún archivo `.env` en el repositorio, verificar la sintaxis de `compose.yaml`, construir las imágenes y ejecutar la suite de pruebas `pytest`.

---

## 4. Pruebas Realizadas

### 4.1 Pruebas automatizadas unitarias y de integración (`pytest`)

Se implementó la suite `tests/test_api.py` utilizando `TestClient` de FastAPI. Las pruebas verifican:

1. Disponibilidad del endpoint de salud (`/health`) y renderizado de la interfaz web con sus estilos (`/`, `/static/styles.css`).
2. Inicio de sesión (`POST /auth/login`) con las credenciales precargadas y generación de token Bearer.
3. Creación de libros (`POST /libros/`), validación de ISBN único, registro de préstamos (`POST /prestamos/`) con decremento automático de `copias_disponibles`, y devolución (`PUT /prestamos/{id}/devolver`) con restauración de inventario.

Comando de ejecución:

```bash
docker compose exec api pytest -v
```

### 4.2 Pruebas de persistencia y despliegue limpio

- **Clonado en directorio vacío:** Se verificó que tras clonar el repositorio, ejecutar `cp .env.example .env` y correr `docker compose up --build -d`, los tres contenedores (`biblioteca_db`, `biblioteca_api`, `biblioteca_nginx`) alcanzan estado `healthy` / `running`.
- **Persistencia ante reinicio de contenedores:** Tras registrar nuevos libros y préstamos desde la interfaz web, se ejecutó `docker compose down` seguido de `docker compose up -d`. Al consultar `GET /libros/` y `GET /prestamos/`, los registros persistieron íntegros gracias al volumen `postgres_data`.

---

## 5. Referencias

- FastAPI Documentation. (2026). *FastAPI Framework, high performance, easy to learn, fast to code, ready for production*. https://tiangolo.com
- Docker Inc. (2026). *Compose file reference and multi-container applications*. https://docker.com
- PostgreSQL Global Development Group. (2026). *PostgreSQL 16 Documentation*. https://postgresql.org
- Nginx Documentation. (2026). *NGINX Reverse Proxy*. https://nginx.com
- Internet Archive. (2026). *Open Library Books API*. https://openlibrary.org

---

## 6. Declaración de Código de Terceros

De acuerdo con las políticas de integridad académica de la asignatura, se declaran los componentes externos y herramientas empleadas en el proyecto:

- **Bibliotecas y software de código abierto:** FastAPI, Uvicorn, SQLAlchemy, Pydantic, Psycopg2, Requests, Pytest y HTTPX (Python); imágenes oficiales `python:3.12-slim`, `nginx:alpine` y `postgres:16-alpine` en Docker Hub.
- **Servicios externos consumidos vía HTTP:** Open Library API (`openlibrary.org`) y Google Books API (`googleapis.com`) para autocompletado de metadatos por ISBN.
- **Herramientas de asistencia:** Se utilizó asistencia de modelos de lenguaje (Claude y Gemini) como apoyo durante el desarrollo para la depuración de errores de Docker/Nginx, estructuración de plantillas iniciales y revisión de configuración. Todo el código integrado fue revisado, probado y comprendido por el autor para su sustentación técnica.
