from django.contrib import admin

from .models import PerfilUsuario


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
