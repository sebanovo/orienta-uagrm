from django.urls import path

from . import views

app_name = "lugares"

urlpatterns = [
    path("mapa/", views.mapa_view, name="mapa"),
    path("recursos/", views.recursos_view, name="recursos"),
    path("cercanos/", views.cercanos_view, name="cercanos"),
    path("zonas/contiene/", views.zonas_contiene_view, name="zonas-contiene"),
    path("capas/", views.capas_view, name="capas"),
    path("estadisticas/", views.estadisticas_view, name="estadisticas"),
    # Antes de rutas/<slug>/ para que "calcular" no se lea como un slug.
    path("rutas/calcular/", views.ruta_calcular_view, name="ruta-calcular"),
    path("rutas/<slug:slug>/", views.ruta_detalle_view, name="ruta-detalle"),
    path(
        "rutas/<slug:slug>/distancia/",
        views.ruta_distancia_view,
        name="ruta-distancia",
    ),
    path("recorridos/", views.recorridos_view, name="recorridos"),
    path("modelos/", views.modelos_view, name="modelos"),
    path("mapas-base/", views.mapas_base_view, name="mapas-base"),
]
