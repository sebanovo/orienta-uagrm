from django.conf import settings
from django.contrib import admin
from django.contrib.gis.admin import GISModelAdmin

from .models import PerfilUsuario, PosicionUsuario


@admin.register(PerfilUsuario)
class PerfilUsuarioAdmin(admin.ModelAdmin):
    list_display = ("usuario", "rol", "capa", "activo", "actualizado_en")
    list_filter = ("rol", "activo", "capa")
    search_fields = (
        "usuario__username",
        "usuario__email",
        "usuario__first_name",
        "usuario__last_name",
    )
    list_select_related = ("usuario", "capa")
    autocomplete_fields = ("usuario",)


@admin.register(PosicionUsuario)
class PosicionUsuarioAdmin(GISModelAdmin):
    list_display = ("usuario", "precision_m", "compartiendo", "actualizado_en")
    list_filter = ("compartiendo",)
    search_fields = (
        "usuario__username",
        "usuario__email",
        "usuario__first_name",
        "usuario__last_name",
    )
    list_select_related = ("usuario",)
    readonly_fields = ("actualizado_en",)
    gis_widget_kwargs = {
        "attrs": {
            "default_lat": settings.MAP_DEFAULT_LAT,
            "default_lon": settings.MAP_DEFAULT_LON,
            "default_zoom": settings.MAP_DEFAULT_ZOOM,
        }
    }

