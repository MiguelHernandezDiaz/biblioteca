import os
from sqlalchemy.orm import Session
from app import models
from app.security import hash_password


def seed_initial_data(db: Session) -> None:
    admin_email = os.getenv("ADMIN_EMAIL", "admin@biblioteca.uaemex.mx")
    admin_password = os.getenv("ADMIN_PASSWORD", "Admin2026!")
    lector_email = os.getenv("LECTOR_EMAIL", "lector@biblioteca.uaemex.mx")
    lector_password = os.getenv("LECTOR_PASSWORD", "Lector2026!")

    if not db.query(models.Usuario).filter(models.Usuario.email == admin_email).first():
        db.add(
            models.Usuario(
                nombre="Administrador Biblioteca",
                email=admin_email,
                password_hash=hash_password(admin_password),
                rol="admin",
                activo=True,
            )
        )

    if not db.query(models.Usuario).filter(models.Usuario.email == lector_email).first():
        db.add(
            models.Usuario(
                nombre="Estudiante Lector",
                email=lector_email,
                password_hash=hash_password(lector_password),
                rol="lector",
                activo=True,
            )
        )

    libros_demo = [
        {
            "titulo": "Clean Code",
            "autor": "Robert C. Martin",
            "isbn": "9780132350884",
            "copias_totales": 5,
            "copias_disponibles": 5,
            "portada_url": "https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg",
            "activo": True,
        },
        {
            "titulo": "1984",
            "autor": "George Orwell",
            "isbn": "9780451524935",
            "copias_totales": 3,
            "copias_disponibles": 3,
            "portada_url": "https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg",
            "activo": True,
        },
        {
            "titulo": "Crónica de una muerte anunciada",
            "autor": "Gabriel García Márquez",
            "isbn": "9786070729560",
            "copias_totales": 4,
            "copias_disponibles": 4,
            "portada_url": "https://covers.openlibrary.org/b/isbn/9786070729560-L.jpg",
            "activo": True,
        },
        {
            "titulo": "El Principito",
            "autor": "Antoine de Saint-Exupéry",
            "isbn": "9780156012195",
            "copias_totales": 5,
            "copias_disponibles": 5,
            "portada_url": "https://covers.openlibrary.org/b/isbn/9780156012195-L.jpg",
            "activo": True,
        },
    ]

    for item in libros_demo:
        if not db.query(models.Libro).filter(models.Libro.isbn == item["isbn"]).first():
            db.add(models.Libro(**item))

    db.commit()