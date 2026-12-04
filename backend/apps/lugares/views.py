"""Capa HTTP del visor SIG. Vistas delgadas: selector → Response."""

import math

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from . import selectors
from .models import Ruta


def _coordenadas(request, prefijo: str = ""):
    try:
        lat = float(request.query_params.get(f"{prefijo}lat", ""))
        lng = float(request.query_params.get(f"{prefijo}lng", ""))
    except (TypeError, ValueError):
        return None, Response(
            {"detail": f"Los parámetros {prefijo}lat y {prefijo}lng son obligatorios."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not (math.isfinite(lat) and math.isfinite(lng)):
        return None, Response(
            {"detail": "Coordenadas inválidas."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return None, Response(
            {"detail": "Coordenadas fuera de rango."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return (lat, lng), None


@api_view(["GET"])
@permission_classes([AllowAny])
def recursos_view(request):
    """URLs de los assets fijos servidos por el backend (static)."""
    return Response(selectors.recursos_publicos())


@api_view(["GET"])
@permission_classes([AllowAny])
def cercanos_view(request):
    """Elementos y posiciones dentro de un radio (metros) de un punto."""
    coordenadas, error = _coordenadas(request)
    if error:
        return error
    lat, lng = coordenadas

    try:
        radio = int(request.query_params.get("radio", "300"))
        limite = int(request.query_params.get("limite", "20"))
    except (TypeError, ValueError):
        return Response(
            {"detail": "radio y limite deben ser enteros."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    radio = max(10, min(radio, 5_000))
    limite = max(1, min(limite, 100))
    categoria = request.query_params.get("categoria") or None

    elementos = selectors.elementos_cercanos(
        lat=lat,
        lng=lng,
        radio_m=radio,
        limite=limite,
        categoria=categoria,
    )
    posiciones = selectors.posiciones_cercanas(
        lat=lat,
        lng=lng,
        radio_m=radio,
        limite=limite,
        categoria=categoria,
    )
    zonas = selectors.zonas_que_contienen(lat=lat, lng=lng)

    return Response(
        {
            "punto": {"lat": lat, "lng": lng},
            "radio_m": radio,
            "total": len(elementos) + len(posiciones),
            "zonas": zonas,
            "elementos": {
                "type": "FeatureCollection",
                "features": elementos,
            },
            "posiciones": {
                "type": "FeatureCollection",
                "features": posiciones,
            },
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def zonas_contiene_view(request):
    coordenadas, error = _coordenadas(request)
    if error:
        return error
    lat, lng = coordenadas
    zonas = selectors.zonas_que_contienen(lat=lat, lng=lng)
    return Response(
        {
            "punto": {"lat": lat, "lng": lng},
            "total": len(zonas),
            "zonas": zonas,
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def ruta_calcular_view(request):
    """Ruta a pie desde la ubicación del usuario (lat/lng) hasta un destino.

    Parámetros: `lat`, `lng` (origen), `destino_lat`, `destino_lng` y
    `destino_nombre` (opcional).
    """
    origen, error = _coordenadas(request)
    if error:
        return error
    destino, error = _coordenadas(request, prefijo="destino_")
    if error:
        return error
    nombre = (request.query_params.get("destino_nombre") or "tu destino")[:120]
    return Response(
        selectors.calcular_ruta_peatonal(
            origen=origen, destino=destino, destino_nombre=nombre
        )
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def ruta_distancia_view(request, slug: str):
    ruta = get_object_or_404(Ruta, slug=slug, activa=True)
    distancia = round(ruta.geom.transform(32720, clone=True).length, 1)
    return Response(
        {
            "slug": ruta.slug,
            "nombre": ruta.nombre,
            "distancia_calculada_m": distancia,
            "duracion_estimada_min": max(1, round(distancia / 75)),
            "accesible": ruta.accesible,
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def mapa_view(request):
    """Payload completo del visor: capas, GeoJSON, rutas, tours y estadísticas."""
    return Response(selectors.mapa_payload())


@api_view(["GET"])
@permission_classes([AllowAny])
def capas_view(request):
    return Response(
        {"capas": [selectors.serializar_capa(c) for c in selectors.capas_publicas()]}
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def estadisticas_view(request):
    return Response(selectors.estadisticas_publicas())


@api_view(["GET"])
@permission_classes([AllowAny])
def ruta_detalle_view(request, slug: str):
    ruta = get_object_or_404(
        Ruta.objects.select_related("origen", "destino").prefetch_related("pasos"),
        slug=slug,
        activa=True,
    )
    return Response(selectors.serializar_ruta(ruta))


@api_view(["GET"])
@permission_classes([AllowAny])
def recorridos_view(request):
    from .models import Recorrido360

    return Response(
        {
            "recorridos": [
                selectors.serializar_recorrido(r)
                for r in Recorrido360.objects.filter(activo=True).order_by("orden")
            ]
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def modelos_view(request):
    from .models import Modelo3D

    return Response(
        {
            "modelos": [
                selectors.serializar_modelo(m)
                for m in Modelo3D.objects.filter(activo=True).order_by("orden")
            ]
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def mapas_base_view(request):
    from .models import MapaBase

    return Response(
        {
            "mapas": [
                selectors.serializar_mapa_base(m)
                for m in MapaBase.objects.filter(activo=True).order_by("orden")
            ]
        }
    )
