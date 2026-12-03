from django.urls import path

from . import views

app_name = "usuarios"

urlpatterns = [
    path("auth/login/", views.login_view, name="login"),
    path("auth/me/", views.me_view, name="me"),
    path("auth/logout/", views.logout_view, name="logout"),
    path("admin/usuarios/", views.admin_usuarios_view, name="admin-usuarios"),
    path(
        "admin/usuarios/<int:usuario_id>/",
        views.admin_usuario_detalle_view,
        name="admin-usuario-detalle",
    ),
    path("admin/resumen/", views.admin_resumen_view, name="admin-resumen"),
]
