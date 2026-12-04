from contextlib import asynccontextmanager
from datetime import date, timedelta
from pathlib import Path
import requests
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import models, schemas
from app.database import engine, get_db, SessionLocal
from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    require_admin,
)
from app.seed import seed_initial_data

STATIC_DIR = Path(__file__).resolve().parent / "static"


def _ensure_schema_columns() -> None:
    """Garantiza compatibilidad si el volumen postgres_data ya existía sin la columna activo."""
    if engine.dialect.name == "postgresql":
        with engine.begin() as conn:
            conn.execute(
                text("ALTER TABLE libros ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;")
            )


@asynccontextmanager
async def lifespan(app: FastAPI):
    models.Base.metadata.create_all(bind=engine)
    _ensure_schema_columns()
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="API - Sistema Integral de Gestión Bibliotecaria",
    description="Proyecto de Tecnologías Computacionales I (LINC49) - UAEM",
    version="2.1.0",
    lifespan=lifespan,
)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/", include_in_schema=False)
def serve_frontend():
    return FileResponse(str(STATIC_DIR / "index.html"))


@app.get("/health")
def health_check():
    return {"status": "ok", "servicio": "biblioteca-api"}


# ==================== AUTENTICACIÓN Y REGISTRO ====================


@app.post("/auth/login", response_model=schemas.TokenResponse)
def login(datos: schemas.LoginRequest, db: Session = Depends(get_db)):
    usuario = db.query(models.Usuario).filter(models.Usuario.email == datos.email.strip().lower()).first()
    if not usuario or not verify_password(datos.password, usuario.password_hash):
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    if not usuario.activo:
        raise HTTPException(status_code=403, detail="Usuario desactivado")

    token = create_access_token(usuario.id, usuario.email, usuario.rol)
    return {"access_token": token, "token_type": "bearer", "usuario": usuario}


@app.post("/auth/register", response_model=schemas.TokenResponse, status_code=201)
def register_lector(datos: schemas.UsuarioRegister, db: Session = Depends(get_db)):
    email_norm = datos.email.strip().lower()
    if db.query(models.Usuario).filter(models.Usuario.email == email_norm).first():
        raise HTTPException(status_code=400, detail="Ya existe una cuenta registrada con ese correo")

    nuevo = models.Usuario(
        nombre=datos.nombre.strip(),
        email=email_norm,
        password_hash=hash_password(datos.password),
        rol="lector",
        activo=True,
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)

    token = create_access_token(nuevo.id, nuevo.email, nuevo.rol)
    return {"access_token": token, "token_type": "bearer", "usuario": nuevo}


@app.get("/auth/me", response_model=schemas.UsuarioOut)
def perfil_actual(usuario: models.Usuario = Depends(get_current_user)):
    return usuario


# ==================== CONSULTA EXTERNA ISBN Y PORTADAS ====================


@app.get("/libros/buscar-isbn/{isbn}")
def buscar_por_isbn(isbn: str):
    """Consulta Open Library (y Google Books como respaldo) para obtener metadatos y portada por ISBN."""
    isbn_limpio = isbn.strip().replace("-", "").replace(" ", "")
    if not isbn_limpio:
        raise HTTPException(status_code=400, detail="ISBN inválido")

    # 1. Open Library Books API + Covers API
    try:
        ol_url = f"https://openlibrary.org/api/books?bibkeys=ISBN:{isbn_limpio}&format=json&jscmd=data"
        ol_res = requests.get(ol_url, timeout=6)
        if ol_res.status_code == 200:
            ol_data = ol_res.json()
            key = f"ISBN:{isbn_limpio}"
            if key in ol_data:
                info = ol_data[key]
                autores = ", ".join([a.get("name", "") for a in info.get("authors", [])]) or "Autor desconocido"
                cover_dict = info.get("cover", {})
                portada = (
                    cover_dict.get("large")
                    or cover_dict.get("medium")
                    or f"https://covers.openlibrary.org/b/isbn/{isbn_limpio}-L.jpg"
                )
                return {
                    "fuente": "Open Library",
                    "isbn": isbn_limpio,
                    "titulo": info.get("title", "Título desconocido"),
                    "autor": autores,
                    "portada_url": portada,
                }
    except requests.RequestException:
        pass

    # 2. Respaldo en Google Books API
    try:
        gb_url = f"https://www.googleapis.com/books/v1/volumes?q=isbn:{isbn_limpio}"
        gb_res = requests.get(gb_url, timeout=6)
        if gb_res.status_code == 200:
            gb_data = gb_res.json()
            if gb_data.get("items"):
                info = gb_data["items"][0]["volumeInfo"]
                autores = ", ".join(info.get("authors", ["Autor desconocido"]))
                portada = info.get("imageLinks", {}).get("thumbnail")
                if portada and portada.startswith("http://"):
                    portada = portada.replace("http://", "https://", 1)
                return {
                    "fuente": "Google Books",
                    "isbn": isbn_limpio,
                    "titulo": info.get("title", "Título desconocido"),
                    "autor": autores,
                    "portada_url": portada,
                }
    except requests.RequestException:
        pass

    raise HTTPException(status_code=404, detail="No se encontró información para ese ISBN")


# ==================== LIBROS (LECTURA PÚBLICA / ESCRITURA SOLO ADMIN) ====================


@app.get("/libros/", response_model=list[schemas.LibroOut])
def listar_libros(
    todos: bool = Query(default=False, description="Si es true, incluye libros inactivos o sin copias"),
    db: Session = Depends(get_db),
):
    query = db.query(models.Libro)
    if not todos:
        query = query.filter(models.Libro.activo.is_(True), models.Libro.copias_disponibles > 0)
    return query.order_by(models.Libro.id.asc()).all()


@app.get("/libros/{libro_id}", response_model=schemas.LibroOut)
def obtener_libro(libro_id: int, db: Session = Depends(get_db)):
    libro = db.query(models.Libro).filter(models.Libro.id == libro_id).first()
    if not libro:
        raise HTTPException(status_code=404, detail="Libro no encontrado")
    return libro


@app.post("/libros/", response_model=schemas.LibroOut, status_code=201)
def crear_libro(
    libro: schemas.LibroCreate,
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(require_admin),
):
    isbn_norm = libro.isbn.strip().replace("-", "")
    existente = db.query(models.Libro).filter(models.Libro.isbn == isbn_norm).first()
    if existente:
        raise HTTPException(status_code=400, detail="Ya existe un libro con ese ISBN")

    portada = (libro.portada_url or "").strip() or f"https://covers.openlibrary.org/b/isbn/{isbn_norm}-L.jpg"
    nuevo_libro = models.Libro(
        titulo=libro.titulo.strip(),
        autor=libro.autor.strip(),
        isbn=isbn_norm,
        copias_totales=libro.copias_totales,
        copias_disponibles=libro.copias_totales,
        portada_url=portada,
        activo=True,
    )
    db.add(nuevo_libro)
    db.commit()
    db.refresh(nuevo_libro)
    return nuevo_libro


@app.patch("/libros/{libro_id}", response_model=schemas.LibroOut)
def actualizar_libro(
    libro_id: int,
    cambios: schemas.LibroUpdate,
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(require_admin),
):
    libro = db.query(models.Libro).filter(models.Libro.id == libro_id).first()
    if not libro:
        raise HTTPException(status_code=404, detail="Libro no encontrado")

    if cambios.isbn is not None:
        isbn_norm = cambios.isbn.strip().replace("-", "")
        duplicado = (
            db.query(models.Libro)
            .filter(models.Libro.isbn == isbn_norm, models.Libro.id != libro_id)
            .first()
        )
        if duplicado:
            raise HTTPException(status_code=400, detail="Otro libro ya tiene ese ISBN")
        libro.isbn = isbn_norm

    if cambios.titulo is not None:
        libro.titulo = cambios.titulo.strip()
    if cambios.autor is not None:
        libro.autor = cambios.autor.strip()
    if cambios.portada_url is not None:
        libro.portada_url = cambios.portada_url.strip() or None
    if cambios.activo is not None:
        libro.activo = cambios.activo

    nuevas_totales = cambios.copias_totales if cambios.copias_totales is not None else libro.copias_totales
    nuevas_disp = (
        cambios.copias_disponibles
        if cambios.copias_disponibles is not None
        else min(libro.copias_disponibles, nuevas_totales)
    )
    if nuevas_disp > nuevas_totales:
        raise HTTPException(
            status_code=400,
            detail="Las copias disponibles no pueden superar las copias totales",
        )
    libro.copias_totales = nuevas_totales
    libro.copias_disponibles = nuevas_disp

    db.commit()
    db.refresh(libro)
    return libro


@app.delete("/libros/{libro_id}", status_code=204)
def eliminar_libro(
    libro_id: int,
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(require_admin),
):
    libro = db.query(models.Libro).filter(models.Libro.id == libro_id).first()
    if not libro:
        raise HTTPException(status_code=404, detail="Libro no encontrado")

    prestamos_activos = (
        db.query(models.Prestamo)
        .filter(models.Prestamo.libro_id == libro_id, models.Prestamo.fecha_devolucion.is_(None))
        .count()
    )
    if prestamos_activos > 0:
        raise HTTPException(
            status_code=400,
            detail="No se puede eliminar un libro con préstamos activos; desactívalo en su lugar.",
        )

    db.delete(libro)
    db.commit()


# ==================== USUARIOS (SOLO ADMIN) ====================


@app.get("/usuarios/", response_model=list[schemas.UsuarioOut])
def listar_usuarios(
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(require_admin),
):
    return db.query(models.Usuario).order_by(models.Usuario.id.asc()).all()


@app.post("/usuarios/", response_model=schemas.UsuarioOut, status_code=201)
def crear_usuario(usuario: schemas.UsuarioCreate, db: Session = Depends(get_db)):
    existente = db.query(models.Usuario).filter(models.Usuario.email == usuario.email).first()
    if existente:
        raise HTTPException(status_code=400, detail="Ya existe un usuario con ese email")

    nuevo_usuario = models.Usuario(
        nombre=usuario.nombre,
        email=usuario.email,
        password=usuario.password,
    )
    db.add(nuevo_usuario)
    db.commit()
    db.refresh(nuevo_usuario)
    return nuevo_usuario


@app.post("/login/")
def iniciar_sesion(credenciales: schemas.UsuarioLogin, db: Session = Depends(get_db)):
    usuario = db.query(models.Usuario).filter(models.Usuario.email == credenciales.email).first()
    if not usuario or usuario.password != credenciales.password:
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    return {"mensaje": "Acceso correcto", "usuario_id": usuario.id, "nombre": usuario.nombre}


@app.patch("/usuarios/{usuario_id}", response_model=schemas.UsuarioOut)
def actualizar_usuario(
    usuario_id: int,
    cambios: schemas.UsuarioUpdate,
    db: Session = Depends(get_db),
    admin_actual: models.Usuario = Depends(require_admin),
):
    usuario = db.query(models.Usuario).filter(models.Usuario.id == usuario_id).first()
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if usuario.id == admin_actual.id:
        if cambios.rol == "lector":
            raise HTTPException(status_code=400, detail="No puedes quitarte el rol de administrador a ti mismo")
        if cambios.activo is False:
            raise HTTPException(status_code=400, detail="No puedes desactivar tu propia cuenta en sesión")

    if cambios.email is not None:
        email_norm = cambios.email.strip().lower()
        dup = (
            db.query(models.Usuario)
            .filter(models.Usuario.email == email_norm, models.Usuario.id != usuario_id)
            .first()
        )
        if dup:
            raise HTTPException(status_code=400, detail="Ese correo ya pertenece a otro usuario")
        usuario.email = email_norm

    if cambios.nombre is not None:
        usuario.nombre = cambios.nombre.strip()
    if cambios.rol is not None:
        usuario.rol = cambios.rol
    if cambios.activo is not None:
        usuario.activo = cambios.activo
    if cambios.password:
        usuario.password_hash = hash_password(cambios.password)

    db.commit()
    db.refresh(usuario)
    return usuario


# ==================== PRÉSTAMOS (LECTOR: PROPIOS / ADMIN: TODOS) ====================


def _serialize_prestamo(p: models.Prestamo) -> dict:
    return {
        "id": p.id,
        "libro_id": p.libro_id,
        "usuario_id": p.usuario_id,
        "libro_titulo": p.libro.titulo if p.libro else None,
        "usuario_nombre": p.usuario.nombre if p.usuario else None,
        "fecha_prestamo": p.fecha_prestamo,
        "fecha_limite": p.fecha_limite,
        "fecha_devolucion": p.fecha_devolucion,
    }


@app.get("/prestamos/", response_model=list[schemas.PrestamoOut])
def listar_prestamos(
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user),
):
    query = db.query(models.Prestamo)
    if current_user.rol != "admin":
        query = query.filter(models.Prestamo.usuario_id == current_user.id)
    prestamos = query.order_by(models.Prestamo.id.desc()).all()
    return [_serialize_prestamo(p) for p in prestamos]


@app.post("/prestamos/", response_model=schemas.PrestamoOut, status_code=201)
def crear_prestamo(
    prestamo: schemas.PrestamoCreate,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user),
):
    # Un lector solo puede solicitar préstamos a su propio nombre
    if current_user.rol != "admin":
        if prestamo.usuario_id is not None and prestamo.usuario_id != current_user.id:
            raise HTTPException(
                status_code=403,
                detail="Un lector solo puede solicitar préstamos para su propia cuenta",
            )
        target_user_id = current_user.id
    else:
        target_user_id = prestamo.usuario_id or current_user.id

    libro_q = db.query(models.Libro).filter(models.Libro.id == prestamo.libro_id)
    if engine.dialect.name == "postgresql":
        libro_q = libro_q.with_for_update()
    libro = libro_q.first()

    if not libro or not libro.activo:
        raise HTTPException(status_code=404, detail="Libro no encontrado o inactivo")
    if libro.copias_disponibles <= 0:
        raise HTTPException(status_code=400, detail="No hay copias disponibles de este libro")

    usuario = db.query(models.Usuario).filter(models.Usuario.id == target_user_id).first()
    if not usuario or not usuario.activo:
        raise HTTPException(status_code=404, detail="Usuario no encontrado o inactivo")

    ya_prestado = (
        db.query(models.Prestamo)
        .filter(
            models.Prestamo.libro_id == libro.id,
            models.Prestamo.usuario_id == usuario.id,
            models.Prestamo.fecha_devolucion.is_(None),
        )
        .first()
    )
    if ya_prestado:
        raise HTTPException(status_code=400, detail="Ya tienes un préstamo activo de este ejemplar")

    hoy = date.today()
    nuevo_prestamo = models.Prestamo(
        libro_id=libro.id,
        usuario_id=usuario.id,
        fecha_prestamo=hoy,
        fecha_limite=hoy + timedelta(days=prestamo.dias_prestamo),
    )
    libro.copias_disponibles -= 1

    db.add(nuevo_prestamo)
    db.commit()
    db.refresh(nuevo_prestamo)
    return _serialize_prestamo(nuevo_prestamo)


@app.put("/prestamos/{prestamo_id}/devolver", response_model=schemas.PrestamoOut)
@app.post("/prestamos/{prestamo_id}/devolver", response_model=schemas.PrestamoOut)
def devolver_libro(
    prestamo_id: int,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user),
):
    prestamo = db.query(models.Prestamo).filter(models.Prestamo.id == prestamo_id).first()
    if not prestamo:
        raise HTTPException(status_code=404, detail="Préstamo no encontrado")
    if current_user.rol != "admin" and prestamo.usuario_id != current_user.id:
        raise HTTPException(status_code=403, detail="No puedes devolver préstamos de otro usuario")
    if prestamo.fecha_devolucion is not None:
        raise HTTPException(status_code=400, detail="Este préstamo ya fue devuelto")

    prestamo.fecha_devolucion = date.today()
    libro = db.query(models.Libro).filter(models.Libro.id == prestamo.libro_id).first()
    if libro and libro.copias_disponibles < libro.copias_totales:
        libro.copias_disponibles += 1

    db.commit()
    db.refresh(prestamo)
    return _serialize_prestamo(prestamo)


# ==================== INSPECTOR POSTGRESQL (SOLO ADMIN) ====================


@app.get("/sistema/tablas")
def inspeccionar_tablas(
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(require_admin),
):
    usuarios = db.query(models.Usuario).order_by(models.Usuario.id.asc()).all()
    libros = db.query(models.Libro).order_by(models.Libro.id.asc()).all()
    prestamos = db.query(models.Prestamo).order_by(models.Prestamo.id.asc()).all()

    return {
        "usuarios": [
            {
                "id": u.id,
                "nombre": u.nombre,
                "email": u.email,
                "rol": u.rol,
                "activo": u.activo,
            }
            for u in usuarios
        ],
        "libros": [
            {
                "id": l.id,
                "titulo": l.titulo,
                "autor": l.autor,
                "isbn": l.isbn,
                "copias_totales": l.copias_totales,
                "copias_disponibles": l.copias_disponibles,
                "portada_url": l.portada_url,
                "activo": l.activo,
            }
            for l in libros
        ],
        "prestamos": [
            {
                "id": p.id,
                "libro_id": p.libro_id,
                "usuario_id": p.usuario_id,
                "fecha_prestamo": str(p.fecha_prestamo),
                "fecha_limite": str(p.fecha_limite),
                "fecha_devolucion": str(p.fecha_devolucion) if p.fecha_devolucion else None,
                "estado": "devuelto" if p.fecha_devolucion else "activo",
            }
            for p in prestamos
        ],
    }