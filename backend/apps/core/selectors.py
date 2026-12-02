"""Selectors del núcleo: consultas de solo lectura reutilizables.

La comprobación de salud usa SQL directo a propósito: así también verifica
la conexión y que la extensión PostGIS esté disponible, sin depender del ORM
ni de modelos espaciales.
"""

from __future__ import annotations

import time

from django.conf import settings
from django.db import DatabaseError, connection
from django.utils import timezone


def database_health() -> dict:
    """Comprueba la conexión a PostgreSQL y mide la latencia."""
    started = time.perf_counter()
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")
        cursor.fetchone()
    latency_ms = round((time.perf_counter() - started) * 1000, 2)
    return {"status": "ok", "latency_ms": latency_ms}


def postgis_health() -> dict:
    """Devuelve la versión de PostGIS instalada en la base de datos."""
    with connection.cursor() as cursor:
        cursor.execute("SELECT PostGIS_Version()")
        row = cursor.fetchone()
    return {"status": "ok", "version": row[0] if row else "desconocida"}


def health_snapshot() -> dict:
    """Reporte completo de salud del servicio.

    Si la base de datos falla, el reporte queda en estado `degraded`
    (la capa HTTP lo traduce a 503).
    """
    checks: dict[str, dict] = {}
    status = "ok"

    try:
        checks["database"] = database_health()
    except DatabaseError as exc:
        checks["database"] = {
            "status": "error",
            "error": str(exc).strip()[:300],
        }
        checks["postgis"] = {"status": "unknown"}
        status = "degraded"
    else:
        try:
            checks["postgis"] = postgis_health()
        except DatabaseError as exc:
            checks["postgis"] = {
                "status": "error",
                "error": str(exc).strip()[:300],
            }
            status = "degraded"

    return {
        "status": status,
        "service": settings.SERVICE_NAME,
        "version": settings.APP_VERSION,
        "timestamp": timezone.now().isoformat(),
        "checks": checks,
    }
