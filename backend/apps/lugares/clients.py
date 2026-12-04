"""Integraciones externas de la app lugares."""

import json
import urllib.error
import urllib.request

from django.conf import settings


class RuteoNoDisponible(Exception):
    """El servicio de ruteo no respondió o no encontró una ruta."""


def ruta_peatonal_osrm(
    *, origen: tuple[float, float], destino: tuple[float, float]
) -> dict:
    """Pide a OSRM una ruta a pie entre dos puntos (lng, lat) en WGS84.

    Devuelve la primera ruta del servidor: `geometry` (GeoJSON), `distance`,
    `duration` y `legs[0].steps` con las maniobras.
    """
    coordenadas = f"{origen[0]},{origen[1]};{destino[0]},{destino[1]}"
    url = (
        f"{settings.OSRM_URL.rstrip('/')}/route/v1/foot/{coordenadas}"
        "?overview=full&geometries=geojson&steps=true"
    )
    peticion = urllib.request.Request(
        url, headers={"User-Agent": settings.SERVICE_NAME}
    )
    try:
        with urllib.request.urlopen(peticion, timeout=settings.OSRM_TIMEOUT) as r:
            datos = json.load(r)
    except (urllib.error.URLError, TimeoutError, ValueError) as error:
        raise RuteoNoDisponible(str(error)) from error

    if datos.get("code") != "Ok" or not datos.get("routes"):
        raise RuteoNoDisponible(datos.get("message") or datos.get("code", ""))
    return datos["routes"][0]
