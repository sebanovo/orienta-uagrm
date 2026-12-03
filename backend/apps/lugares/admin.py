from django.conf import settings
from django.contrib import admin
from django.contrib.gis.admin import GISModelAdmin

from .models import (
    Capa,
    ElementoMapa,
    Estilo,
    MapaBase,
    Modelo3D,
    PasoRuta,
    Posicion,
    Recorrido360,
    Ruta,
    ZonaMonitoreo,
)

MAP_WIDGET = {
    "attrs": {
        "default_lat": settings.MAP_DEFAULT_LAT,
        "default_lon": settings.MAP_DEFAULT_LON,
        "default_zoom": settings.MAP_DEFAULT_ZOOM,
    }
}


@admin.register(Estilo)
class EstiloAdmin(admin.ModelAdmin):
    list_display = ("nombre", "color", "color_relleno", "grosor", "patron")
    search_fields = ("nombre",)


@admin.register(Capa)
class CapaAdmin(admin.ModelAdmin):
    list_display = ("codigo", "nombre", "tipo_geometria", "grupo", "activa", "orden")
    list_filter = ("activa", "publica", "tipo_geometria")
    search_fields = ("codigo", "nombre", "slug")
    prepopulated_fields = {"slug": ("nombre",)}


@admin.register(MapaBase)
class MapaBaseAdmin(admin.ModelAdmin):
    list_display = ("nombre", "tipo", "por_defecto", "activo", "orden")
    list_filter = ("tipo", "activo", "por_defecto")


@admin.register(ZonaMonitoreo)
class ZonaMonitoreoAdmin(GISModelAdmin):
    list_display = ("nombre", "codigo", "tipo", "area_m2", "activa")
    list_filter = ("tipo", "activa")
    search_fields = ("nombre", "codigo")
    readonly_fields = ("area_m2", "creado_en", "actualizado_en")
    gis_widget_kwargs = MAP_WIDGET


@admin.register(Posicion)
class PosicionAdmin(GISModelAdmin):
    list_display = (
        "nombre",
        "codigo",
        "categoria",
        "capa",
        "es_actual",
        "activa",
    )
    list_filter = ("categoria", "activa", "es_actual", "capa")
    search_fields = ("nombre", "codigo", "descripcion")
    list_select_related = ("capa",)
    gis_widget_kwargs = MAP_WIDGET


@admin.register(ElementoMapa)
class ElementoMapaAdmin(GISModelAdmin):
    list_display = (
        "nombre",
        "categoria",
        "capa",
        "tipo_geometria",
        "area_m2",
        "longitud_m",
        "activo",
    )
    list_filter = ("capa", "categoria", "activo", "fuente")
    search_fields = ("nombre", "codigo_externo", "descripcion")
    list_select_related = ("capa", "estilo")
    readonly_fields = ("area_m2", "longitud_m", "creado_en", "actualizado_en")
    gis_widget_kwargs = MAP_WIDGET


class PasoRutaInline(admin.TabularInline):
    model = PasoRuta
    extra = 0
    fields = ("orden", "tipo", "instruccion", "distancia_m")


@admin.register(Ruta)
class RutaAdmin(GISModelAdmin):
    list_display = (
        "nombre",
        "slug",
        "origen",
        "destino",
        "distancia_m",
        "duracion_min",
        "accesible",
        "activa",
    )
    list_filter = ("accesible", "activa")
    search_fields = ("nombre", "slug")
    inlines = [PasoRutaInline]
    gis_widget_kwargs = MAP_WIDGET


@admin.register(Recorrido360)
class Recorrido360Admin(GISModelAdmin):
    list_display = ("nombre", "categoria", "puntos", "activo", "orden")
    list_filter = ("categoria", "activo")
    search_fields = ("nombre", "slug")
    gis_widget_kwargs = MAP_WIDGET


@admin.register(Modelo3D)
class Modelo3DAdmin(GISModelAdmin):
    list_display = ("nombre", "slug", "activo", "orden")
    list_filter = ("activo",)
    search_fields = ("nombre", "slug")
    gis_widget_kwargs = MAP_WIDGET
