import json
import pytest
from rest_framework.test import APIClient
from app.models import Libro, Prestamo, Usuario


@pytest.mark.django_db
def test_frontend_y_registro_lector_con_rbac():
    client = APIClient()

    res_html = client.get('/')
    assert res_html.status_code == 200
    assert 'Sistema Integral de Gestión Bibliotecaria' in res_html.content.decode('utf-8')

    reg_res = client.post(
        '/api/auth/register/',
        data=json.dumps({
            'nombre': 'Lector Prueba',
            'email': 'lector.prueba@uaemex.mx',
            'password': 'ClaveLector2026',
        }),
        content_type='application/json',
    )
    assert reg_res.status_code == 201
    assert reg_res.json()['user']['rol'] == 'lector'

    # Lector no puede acceder a endpoints exclusivos de administrador
    assert client.get('/api/usuarios/').status_code == 403
    assert client.get('/api/sistema/tablas/').status_code == 403
    assert (
        client.post(
            '/api/libros/',
            data=json.dumps({'titulo': 'Restringido', 'autor': 'X', 'isbn': '9999999999', 'copias_totales': 1}),
            content_type='application/json',
        ).status_code
        == 403
    )


@pytest.mark.django_db
def test_flujo_admin_libros_prestamos_y_devolucion():
    admin = Usuario(nombre='Admin Test', email='admin.test@biblioteca.local', rol='admin', activo=True)
    admin.set_password('AdminPass2026!')
    admin.save()

    client = APIClient()
    login_res = client.post(
        '/api/auth/login/',
        data=json.dumps({'email': 'admin.test@biblioteca.local', 'password': 'AdminPass2026!'}),
        content_type='application/json',
    )
    assert login_res.status_code == 200
    assert login_res.json()['ok'] is True

    libro_res = client.post(
        '/api/libros/',
        data=json.dumps({
            'titulo': 'Clean Code',
            'autor': 'Robert C. Martin',
            'isbn': '978-0-13-235088-4',
            'copias_totales': 2,
        }),
        content_type='application/json',
    )
    assert libro_res.status_code == 201
    libro_id = libro_res.json()['id']

    prestamo_res = client.post(
        '/api/prestamos/',
        data=json.dumps({'libro_id': libro_id, 'dias': 7}),
        content_type='application/json',
    )
    assert prestamo_res.status_code == 201
    prestamo_id = prestamo_res.json()['id']

    libro = Libro.objects.get(id=libro_id)
    assert libro.copias_disponibles == 1

    dev_res = client.post(f'/api/prestamos/{prestamo_id}/devolver/')
    assert dev_res.status_code == 200
    libro.refresh_from_db()
    assert libro.copias_disponibles == 2
    assert Prestamo.objects.get(id=prestamo_id).estado == 'devuelto'

    insp_res = client.get('/api/sistema/tablas/')
    assert insp_res.status_code == 200
    assert insp_res.json()['tablas']['libros']['total'] == 1


@pytest.mark.django_db
def test_credenciales_datos_iniciales():
    from django.core.management import call_command

    call_command('loaddata', 'datos_iniciales.json')
    client = APIClient()

    res_admin = client.post(
        '/api/auth/login/',
        data=json.dumps({'email': 'admin@biblioteca.uaemex.mx', 'password': 'Admin2026!'}),
        content_type='application/json',
    )
    assert res_admin.status_code == 200
    assert res_admin.json()['user']['rol'] == 'admin'

    client.post('/api/auth/logout/')

    res_lector = client.post(
        '/api/auth/login/',
        data=json.dumps({'email': 'lector@biblioteca.uaemex.mx', 'password': 'Lector2026!'}),
        content_type='application/json',
    )
    assert res_lector.status_code == 200
    assert res_lector.json()['user']['rol'] == 'lector'

