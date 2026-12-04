from datetime import date
from typing import Optional, Literal
from pydantic import BaseModel, EmailStr, ConfigDict, Field


class LibroBase(BaseModel):
    titulo: str = Field(..., min_length=1)
    autor: str = Field(..., min_length=1)
    isbn: str = Field(..., min_length=4)
    copias_totales: int = Field(default=1, ge=1)
    portada_url: Optional[str] = None


class LibroCreate(LibroBase):
    pass


class LibroUpdate(BaseModel):
    titulo: Optional[str] = Field(default=None, min_length=1)
    autor: Optional[str] = Field(default=None, min_length=1)
    isbn: Optional[str] = Field(default=None, min_length=4)
    copias_totales: Optional[int] = Field(default=None, ge=0)
    copias_disponibles: Optional[int] = Field(default=None, ge=0)
    portada_url: Optional[str] = None
    activo: Optional[bool] = None


class LibroOut(LibroBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    copias_disponibles: int
    activo: bool


class UsuarioBase(BaseModel):
    nombre: str = Field(..., min_length=2)
    email: EmailStr
    rol: Literal["admin", "lector"] = "lector"


class UsuarioRegister(BaseModel):
    nombre: str = Field(..., min_length=2)
    email: EmailStr
    password: str = Field(..., min_length=4)


class UsuarioCreate(UsuarioBase):
    password: str = Field(..., min_length=4)

class UsuarioLogin(BaseModel):
    email: EmailStr
    password: str

class UsuarioUpdate(BaseModel):
    nombre: Optional[str] = Field(default=None, min_length=2)
    email: Optional[EmailStr] = None
    rol: Optional[Literal["admin", "lector"]] = None
    activo: Optional[bool] = None
    password: Optional[str] = Field(default=None, min_length=4)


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
    usuario_id: Optional[int] = None
    dias_prestamo: int = Field(default=7, ge=1, le=60)


class PrestamoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    libro_id: int
    usuario_id: int
    libro_titulo: Optional[str] = None
    usuario_nombre: Optional[str] = None
    fecha_prestamo: date
    fecha_limite: date
    fecha_devolucion: Optional[date] = None