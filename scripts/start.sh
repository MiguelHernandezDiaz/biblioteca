#!/usr/bin/env sh
set -e

echo "Iniciando servidor FastAPI para Sistema de Gestión de Biblioteca..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
