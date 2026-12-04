from django.contrib.auth.hashers import check_password, make_password
from django.db import models
from django.utils import timezone


class Usuario(models.Model):
    ROLES = (
        ('admin', 'Administrador'),
        ('lector', 'Lector'),
    )

    nombre = models.CharField(max_length=150)
    email = models.EmailField(unique=True, max_length=254)
    password = models.CharField(max_length=128)
    rol = models.CharField(max_length=20, choices=ROLES, default='lector')
    activo = models.BooleanField(default=True)
    creado_en = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'usuarios'

    def set_password(self, raw_password: str) -> None:
        self.password = make_password(raw_password)

    def verificar_password(self, raw_password: str) -> bool:
        return check_password(raw_password, self.password)

    def __str__(self) -> str:
        return f'{self.nombre} ({self.email})'


class Libro(models.Model):
    titulo = models.CharField(max_length=255)
    autor = models.CharField(max_length=200)
    isbn = models.CharField(max_length=30, unique=True)
    copias_totales = models.PositiveIntegerField(default=1)
    copias_disponibles = models.PositiveIntegerField(default=1)
    portada_url = models.URLField(max_length=500, null=True, blank=True)
    activo = models.BooleanField(default=True)
    creado_en = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = 'libros'

    def __str__(self) -> str:
        return f'{self.titulo} ({self.isbn})'


class Prestamo(models.Model):
    ESTADOS = (
        ('activo', 'Activo'),
        ('devuelto', 'Devuelto'),
    )

    libro = models.ForeignKey(Libro, on_delete=models.CASCADE, related_name='prestamos')
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='prestamos')
    fecha_prestamo = models.DateTimeField(default=timezone.now)
    fecha_limite = models.DateTimeField()
    fecha_devolucion = models.DateTimeField(null=True, blank=True)
    estado = models.CharField(max_length=20, choices=ESTADOS, default='activo')

    class Meta:
        db_table = 'prestamos'

    def __str__(self) -> str:
        return f'Préstamo #{self.id} - {self.libro.titulo}'
