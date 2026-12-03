"""Capa HTTP del visor SIG. Vistas delgadas: selector → Response."""

from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from . import selectors
from .models import Ruta


@api_view(["GET"])
@permission_classes([AllowAny])
def recursos_view(request):
    """URLs de los assets fijos servidos por el backend (static)."""
    return Response(selectors.recursos_publicos())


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
