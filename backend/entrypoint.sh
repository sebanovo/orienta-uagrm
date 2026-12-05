#!/bin/sh
# Espera a que PostGIS acepte conexiones, aplica migraciones y arranca el proceso.
# Se ejecuta tanto en desarrollo (runserver ASGI) como en producción (Daphne).
set -e

echo "[entrypoint] esperando a PostgreSQL/PostGIS..."

python - <<'PY'
import os
import sys
import time

import psycopg

params = {
    "host": os.environ.get("POSTGRES_HOST", "db"),
    "port": os.environ.get("POSTGRES_PORT", "5432"),
    "dbname": os.environ.get("POSTGRES_DB", "orienta_uagrm"),
    "user": os.environ.get("POSTGRES_USER", "orienta"),
    "password": os.environ.get("POSTGRES_PASSWORD", ""),
    "connect_timeout": 3,
}

deadline = time.monotonic() + 60
while True:
    try:
        with psycopg.connect(**params):
            print("[entrypoint] base de datos disponible")
            break
    except psycopg.OperationalError as exc:
        if time.monotonic() >= deadline:
            print(f"[entrypoint] no se pudo conectar: {exc}", file=sys.stderr)
            sys.exit(1)
        time.sleep(2)
PY

python manage.py migrate --noinput
echo "[entrypoint] garantizando administrador desde .env..."
sh /app/ensure_admin.sh
python manage.py seed_sig

exec "$@"
