from django.conf import settings
from django.contrib import admin
from django.contrib.gis.admin import GISModelAdmin

from .models import Lugar


@admin.register(Lugar)
class LugarAdmin(GISModelAdmin):
    """Admin con mapa para digitalizar puntos, líneas y polígonos."""

    list_display = (
        "nombre",
        "capa",
        "grupo",
        "tipo_geometria",
        "area_m2",
        "activo",
    )
    list_filter = ("capa", "grupo", "activo")
    search_fields = ("nombre", "descripcion")
    readonly_fields = (
        "tipo_geometria",
        "area_m2",
        "creado_en",
        "actualizado_en",
    )
    gis_widget_kwargs = {
        "attrs": {
            "default_lat": settings.MAP_DEFAULT_LAT,
            "default_lon": settings.MAP_DEFAULT_LON,
            "default_zoom": settings.MAP_DEFAULT_ZOOM,
        },
    }
