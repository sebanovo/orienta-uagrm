"""Rutas raíz del backend de Orienta UAGRM."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("apps.core.urls")),
    path("api/", include("apps.lugares.urls")),
    path("api/", include("apps.usuarios.urls")),
]

# En desarrollo Django sirve las subidas de media. En producción lo hace Nginx
# desde el volumen media_data (ver docker-compose.prod.yml).
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

