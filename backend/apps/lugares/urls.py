from django.urls import path

from . import views

app_name = "lugares"

urlpatterns = [
    path("mapa/", views.mapa_view, name="mapa"),
    path("recursos/", views.recursos_view, name="recursos"),
    path("capas/", views.capas_view, name="capas"),
    path("estadisticas/", views.estadisticas_view, name="estadisticas"),
    path("rutas/<slug:slug>/", views.ruta_detalle_view, name="ruta-detalle"),
    path("recorridos/", views.recorridos_view, name="recorridos"),
    path("modelos/", views.modelos_view, name="modelos"),
    path("mapas-base/", views.mapas_base_view, name="mapas-base"),
]
