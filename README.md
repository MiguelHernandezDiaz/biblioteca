# Sistema de Gestión de Biblioteca — API y Aplicación Web con Docker

Proyecto para la unidad de aprendizaje **Tecnologías Computacionales I (LINC49)**, Facultad de Ingeniería, UAEM (Ciclo 2026B).

## Arquitectura del sistema

- **Proxy Inverso (`nginx`):** Punto único de entrada en el puerto `80`. Enruta el tráfico HTTP hacia la API.
- **Backend y Frontend (`api`):** Aplicación desarrollada en Python 3.12 con FastAPI, Uvicorn, SQLAlchemy y una interfaz web HTML/CSS/JS servida en `/`.
- **Base de datos (`db`):** PostgreSQL 16 con almacenamiento persistente mediante volumen nombrado (`postgres_data`).

## Requisitos previos

- Git
- Docker Engine y Docker Compose v2 (`docker compose`)

## Instalación y ejecución desde cero

1. Clonar el repositorio y entrar al directorio del proyecto:
   ```bash
   git clone https://github.com
   cd biblioteca-api
   ```

2. Crear el archivo de variables de entorno a partir de la plantilla:
   ```bash
   cp .env.example .env
   ```

3. Construir las imágenes y levantar todos los servicios:
   ```bash
   docker compose up --build -d
   ```

4. Abrir en el navegador:
   - **Interfaz web principal:** `http://localhost/`
   - **Documentación interactiva (Swagger UI):** `http://localhost/docs`

## Usuarios y contraseñas de prueba

Al iniciar por primera vez, el sistema carga automáticamente los siguientes usuarios en la base de datos PostgreSQL (definidos en `.env.example`):

| Rol | Correo electrónico | Contraseña |
| :--- | :--- | :--- |
| Administrador | `admin@biblioteca.uaemex.mx` | `Admin2026!` |
| Lector | `lector@biblioteca.uaemex.mx` | `Lector2026!` |

## Ejecución de pruebas automatizadas

Con los contenedores levantados, ejecuta la suite de pruebas con `pytest`:

```bash
docker compose exec api pytest -v
```

## Persistencia de datos y apagado

- Detener los contenedores conservando los datos:
  ```bash
  docker compose down
  ```
  *(Al volver a ejecutar `docker compose up -d`, todos los libros, usuarios y préstamos registrados permanecen intactos en el volumen `postgres_data`).*

- Detener y eliminar también los volúmenes (reinicio limpio):
  ```bash
  docker compose down -v
  ```
