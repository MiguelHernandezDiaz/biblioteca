#!/usr/bin/env sh
set -e

echo "Aplicando migraciones de Django..."
python manage.py migrate --noinput

echo "Verificando datos iniciales..."
python manage.py shell << 'EOF'
from django.core.management import call_command
from django.db import connection
from app.models import Usuario

if not Usuario.objects.exists():
    call_command('loaddata', 'datos_iniciales.json')
    if connection.vendor == 'postgresql':
        with connection.cursor() as cursor:
            for table in ('usuarios', 'libros', 'prestamos'):
                cursor.execute(
                    f"SELECT setval(pg_get_serial_sequence('{table}', 'id'), COALESCE(MAX(id), 1)) FROM {table};"
                )
EOF

echo "Iniciando servidor Django en 0.0.0.0:8000..."
exec python manage.py runserver 0.0.0.0:8000
