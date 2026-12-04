from datetime import date
from typing import Optional
from pydantic import BaseModel, EmailStr, ConfigDict, Field


class LibroBase(BaseModel):
    titulo: str = Field(..., min_length=1)
    autor: str = Field(..., min_length=1)
    isbn: str = Field(..., min_length=4)
    copias_totales: int = Field(default=1, ge=1)
    portada_url: Optional[str] = None


class LibroCreate(LibroBase):
    pass


class LibroOut(LibroBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    copias_disponibles: int


class UsuarioBase(BaseModel):
    nombre: str = Field(..., min_length=2)
    email: EmailStr
    rol: str = "lector"


class UsuarioCreate(UsuarioBase):
    password: str = Field(..., min_length=6)


class UsuarioOut(UsuarioBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    activo: bool


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioOut


class PrestamoCreate(BaseModel):
    libro_id: int
    usuario_id: int
    dias_prestamo: int = Field(default=7, ge=1, le=60)


class PrestamoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    libro_id: int
    usuario_id: int
    fecha_prestamo: date
    fecha_limite: date
    fecha_devolucion: Optional[date] = None
