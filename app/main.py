from contextlib import asynccontextmanager
from datetime import date, timedelta
from pathlib import Path
import requests
from fastapi import FastAPI, Depends, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from app import models, schemas
from app.database import engine, get_db, SessionLocal
from app.security import hash_password, verify_password, create_access_token, get_current_user
from app.seed import seed_initial_data

STATIC_DIR = Path(__file__).resolve().parent / "static"


@asynccontextmanager
async def lifespan(app: FastAPI):
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="API - Sistema de Gestión de Biblioteca",
    description="Proyecto de Tecnologías Computacionales I (LINC49) - UAEM",
    version="2.0.0",
    lifespan=lifespan,
)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/", include_in_schema=False)
def serve_frontend():
    return FileResponse(str(STATIC_DIR / "index.html"))


@app.get("/health")
def health_check():
    return {"status": "ok", "servicio": "biblioteca-api"}


# ==================== AUTENTICACIÓN ====================


@app.post("/auth/login", response_model=schemas.TokenResponse)
def login(datos: schemas.LoginRequest, db: Session = Depends(get_db)):
    usuario = db.query(models.Usuario).filter(models.Usuario.email == datos.email).first()
    if not usuario or not verify_password(datos.password, usuario.password_hash):
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    if not usuario.activo:
        raise HTTPException(status_code=403, detail="Usuario desactivado")

    token = create_access_token(usuario.id, usuario.email, usuario.rol)
    return {"access_token": token, "token_type": "bearer", "usuario": usuario}


@app.get("/auth/me", response_model=schemas.UsuarioOut)
def perfil_actual(usuario: models.Usuario = Depends(get_current_user)):
    return usuario


# ==================== CONSULTA EXTERNA ISBN ====================


@app.get("/libros/buscar-isbn/{isbn}")
def buscar_por_isbn(isbn: str):
    """Consulta Open Library y usa Google Books como respaldo para obtener metadatos por ISBN."""
    isbn_limpio = isbn.strip().replace("-", "")

    # 1. Intentar en Open Library
    try:
        ol_url = f"https://openlibrary.org:{isbn_limpio}&format=json&jscmd=data"
        ol_res = requests.get(ol_url, timeout=5)
        if ol_res.status_code == 200:
            ol_data = ol_res.json()
            key = f"ISBN:{isbn_limpio}"
            if key in ol_data:
                info = ol_data[key]
                autores = ", ".join([a.get("name", "") for a in info.get("authors", [])]) or "Autor desconocido"
                portada = info.get("cover", {}).get("medium")
                return {
                    "fuente": "Open Library",
                    "isbn": isbn_limpio,
                    "titulo": info.get("title", "Título desconocido"),
                    "autor": autores,
                    "portada_url": portada,
                }
    except requests.RequestException:
        pass

    # 2. Respaldo en Google Books
    try:
        gb_url = f"https://googleapis.com:{isbn_limpio}"
        gb_res = requests.get(gb_url, timeout=5)
        if gb_res.status_code == 200:
            gb_data = gb_res.json()
            if gb_data.get("items"):
                info = gb_data["items"][0]["volumeInfo"]
                autores = ", ".join(info.get("authors", ["Autor desconocido"]))
                portada = info.get("imageLinks", {}).get("thumbnail")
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


# ==================== LIBROS ====================


@app.post("/libros/", response_model=schemas.LibroOut, status_code=201)
def crear_libro(
    libro: schemas.LibroCreate,
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(get_current_user),
):
    existente = db.query(models.Libro).filter(models.Libro.isbn == libro.isbn).first()
    if existente:
        raise HTTPException(status_code=400, detail="Ya existe un libro con ese ISBN")

    nuevo_libro = models.Libro(
        titulo=libro.titulo,
        autor=libro.autor,
        isbn=libro.isbn,
        copias_totales=libro.copias_totales,
        copias_disponibles=libro.copias_totales,
        portada_url=libro.portada_url,
    )
    db.add(nuevo_libro)
    db.commit()
    db.refresh(nuevo_libro)
    return nuevo_libro


@app.get("/libros/", response_model=list[schemas.LibroOut])
def listar_libros(db: Session = Depends(get_db)):
    return db.query(models.Libro).order_by(models.Libro.id.asc()).all()


@app.get("/libros/{libro_id}", response_model=schemas.LibroOut)
def obtener_libro(libro_id: int, db: Session = Depends(get_db)):
    libro = db.query(models.Libro).filter(models.Libro.id == libro_id).first()
    if not libro:
        raise HTTPException(status_code=404, detail="Libro no encontrado")
    return libro


@app.delete("/libros/{libro_id}", status_code=204)
def eliminar_libro(
    libro_id: int,
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(get_current_user),
):
    libro = db.query(models.Libro).filter(models.Libro.id == libro_id).first()
    if not libro:
        raise HTTPException(status_code=404, detail="Libro no encontrado")
    db.delete(libro)
    db.commit()


# ==================== USUARIOS ====================


@app.post("/usuarios/", response_model=schemas.UsuarioOut, status_code=201)
def crear_usuario(
    usuario: schemas.UsuarioCreate,
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(get_current_user),
):
    existente = db.query(models.Usuario).filter(models.Usuario.email == usuario.email).first()
    if existente:
        raise HTTPException(status_code=400, detail="Ya existe un usuario con ese email")

    nuevo_usuario = models.Usuario(
        nombre=usuario.nombre,
        email=usuario.email,
        password_hash=hash_password(usuario.password),
        rol=usuario.rol,
        activo=True,
    )
    db.add(nuevo_usuario)
    db.commit()
    db.refresh(nuevo_usuario)
    return nuevo_usuario


@app.get("/usuarios/", response_model=list[schemas.UsuarioOut])
def listar_usuarios(
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(get_current_user),
):
    return db.query(models.Usuario).order_by(models.Usuario.id.asc()).all()


# ==================== PRÉSTAMOS ====================


@app.post("/prestamos/", response_model=schemas.PrestamoOut, status_code=201)
def crear_prestamo(
    prestamo: schemas.PrestamoCreate,
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(get_current_user),
):
    libro = db.query(models.Libro).filter(models.Libro.id == prestamo.libro_id).first()
    if not libro:
        raise HTTPException(status_code=404, detail="Libro no encontrado")
    if libro.copias_disponibles <= 0:
        raise HTTPException(status_code=400, detail="No hay copias disponibles de este libro")

    usuario = db.query(models.Usuario).filter(models.Usuario.id == prestamo.usuario_id).first()
    if not usuario or not usuario.activo:
        raise HTTPException(status_code=404, detail="Usuario no encontrado o inactivo")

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
    return nuevo_prestamo


@app.put("/prestamos/{prestamo_id}/devolver", response_model=schemas.PrestamoOut)
def devolver_libro(
    prestamo_id: int,
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(get_current_user),
):
    prestamo = db.query(models.Prestamo).filter(models.Prestamo.id == prestamo_id).first()
    if not prestamo:
        raise HTTPException(status_code=404, detail="Préstamo no encontrado")
    if prestamo.fecha_devolucion is not None:
        raise HTTPException(status_code=400, detail="Este préstamo ya fue devuelto")

    prestamo.fecha_devolucion = date.today()
    libro = db.query(models.Libro).filter(models.Libro.id == prestamo.libro_id).first()
    if libro:
        libro.copias_disponibles += 1

    db.commit()
    db.refresh(prestamo)
    return prestamo


@app.get("/prestamos/", response_model=list[schemas.PrestamoOut])
def listar_prestamos(
    db: Session = Depends(get_db),
    _: models.Usuario = Depends(get_current_user),
):
    return db.query(models.Prestamo).order_by(models.Prestamo.id.desc()).all()
