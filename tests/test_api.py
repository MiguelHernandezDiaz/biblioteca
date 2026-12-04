import os
from pathlib import Path

TEST_DB = Path("test_biblioteca.db")
TEST_DB.unlink(missing_ok=True)
os.environ["DATABASE_URL"] = f"sqlite:///./{TEST_DB}"

import pytest
from fastapi.testclient import TestClient
from app.main import app


@pytest.fixture(scope="module", autouse=True)
def limpiar_bd_pruebas():
    yield
    TEST_DB.unlink(missing_ok=True)


def test_health_y_frontend():
    with TestClient(app) as tc:
        res_health = tc.get("/health")
        assert res_health.status_code == 200
        assert res_health.json()["status"] == "ok"

        res_html = tc.get("/")
        assert res_html.status_code == 200
        assert "Sistema Integral de Gestión Bibliotecaria" in res_html.text


def test_rbac_lector_restringido_y_prestamo_propio():
    with TestClient(app) as tc:
        # 1. Registro público de un nuevo lector
        reg_res = tc.post(
            "/auth/register",
            json={
                "nombre": "Lector Prueba",
                "email": "nuevo.lector@uaemex.mx",
                "password": "ClaveLector2026",
            },
        )
        assert reg_res.status_code == 201
        assert reg_res.json()["usuario"]["rol"] == "lector"
        headers_lector = {"Authorization": f"Bearer {reg_res.json()['access_token']}"}

        # 2. Lector NO puede crear, editar ni eliminar libros
        assert (
            tc.post(
                "/libros/",
                headers=headers_lector,
                json={"titulo": "No Permitido", "autor": "X", "isbn": "9999999999", "copias_totales": 1},
            ).status_code
            == 403
        )
        assert tc.patch("/libros/1", headers=headers_lector, json={"titulo": "Hack"}).status_code == 403
        assert tc.delete("/libros/1", headers=headers_lector).status_code == 403

        # 3. Lector NO puede listar usuarios ni inspeccionar BD
        assert tc.get("/usuarios/", headers=headers_lector).status_code == 403
        assert tc.get("/sistema/tablas", headers=headers_lector).status_code == 403

        # 4. Lector SÍ puede solicitar y devolver su propio préstamo
        prestamo_res = tc.post("/prestamos/", headers=headers_lector, json={"libro_id": 1, "dias_prestamo": 7})
        assert prestamo_res.status_code == 201
        prestamo_id = prestamo_res.json()["id"]

        dev_res = tc.put(f"/prestamos/{prestamo_id}/devolver", headers=headers_lector)
        assert dev_res.status_code == 200


def test_admin_flujo_completo_libros_usuarios_y_auditoria():
    with TestClient(app) as tc:
        login_res = tc.post(
            "/auth/login",
            json={"email": "admin@biblioteca.uaemex.mx", "password": "Admin2026!"},
        )
        assert login_res.status_code == 200
        headers_admin = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        # Crear libro con portada
        libro_res = tc.post(
            "/libros/",
            headers=headers_admin,
            json={
                "titulo": "Diseño de Sistemas Distribuidos",
                "autor": "Martin Kleppmann",
                "isbn": "9781449373320",
                "copias_totales": 2,
                "portada_url": "https://covers.openlibrary.org/b/isbn/9781449373320-L.jpg",
            },
        )
        assert libro_res.status_code == 201
        libro_id = libro_res.json()["id"]

        # Editar libro
        edit_res = tc.patch(f"/libros/{libro_id}", headers=headers_admin, json={"copias_totales": 3, "copias_disponibles": 3})
        assert edit_res.status_code == 200
        assert edit_res.json()["copias_totales"] == 3

        # Inspeccionar tablas PostgreSQL
        insp_res = tc.get("/sistema/tablas", headers=headers_admin)
        assert insp_res.status_code == 200
        assert "libros" in insp_res.json()

        # Eliminar libro sin préstamos activos
        del_res = tc.delete(f"/libros/{libro_id}", headers=headers_admin)
        assert del_res.status_code == 204