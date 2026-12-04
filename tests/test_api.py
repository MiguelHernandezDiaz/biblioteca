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
        assert "Sistema de Gestión de Biblioteca" in res_html.text


def test_login_y_flujo_completo_biblioteca():
    with TestClient(app) as tc:
        # 1. Login con usuario de prueba precargado
        login_res = tc.post(
            "/auth/login",
            json={"email": "admin@biblioteca.uaemex.mx", "password": "Admin2026!"},
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        me_res = tc.get("/auth/me", headers=headers)
        assert me_res.status_code == 200
        usuario_id = me_res.json()["id"]

        # 2. Crear un libro nuevo
        libro_res = tc.post(
            "/libros/",
            headers=headers,
            json={
                "titulo": "Diseño de Sistemas Distribuidos",
                "autor": "Martin Kleppmann",
                "isbn": "9781449373320",
                "copias_totales": 2,
            },
        )
        assert libro_res.status_code == 201
        libro_id = libro_res.json()["id"]

        # 3. Registrar préstamo y verificar descuento de inventario
        prestamo_res = tc.post(
            "/prestamos/",
            headers=headers,
            json={"libro_id": libro_id, "usuario_id": usuario_id, "dias_prestamo": 7},
        )
        assert prestamo_res.status_code == 201
        prestamo_id = prestamo_res.json()["id"]

        libro_actualizado = tc.get(f"/libros/{libro_id}").json()
        assert libro_actualizado["copias_disponibles"] == 1

        # 4. Devolver préstamo y verificar restauración de inventario
        dev_res = tc.put(f"/prestamos/{prestamo_id}/devolver", headers=headers)
        assert dev_res.status_code == 200
        libro_restaurado = tc.get(f"/libros/{libro_id}").json()
        assert libro_restaurado["copias_disponibles"] == 2