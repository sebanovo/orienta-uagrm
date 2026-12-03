from django.conf import settings
from django.db import models


class PerfilUsuario(models.Model):
    ROL = [
        ("administrador", "Administrador"),
        ("editor", "Editor de capa"),
        ("consulta", "Consulta"),
    ]

    usuario = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        verbose_name="usuario",
        on_delete=models.CASCADE,
        related_name="perfil",
    )
    rol = models.CharField("rol", max_length=20, choices=ROL, default="consulta")
    capa = models.ForeignKey(
        "lugares.Capa",
        verbose_name="capa asignada",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="usuarios_asignados",
    )
    telefono = models.CharField("teléfono", max_length=40, blank=True)
    activo = models.BooleanField("activo", default=True)
    creado_en = models.DateTimeField("creado en", auto_now_add=True)
    actualizado_en = models.DateTimeField("actualizado en", auto_now=True)

    class Meta:
        db_table = "perfil_usuario"
        verbose_name = "perfil de usuario"
        verbose_name_plural = "perfiles de usuario"
        ordering = ["usuario__first_name", "usuario__last_name"]

    def __str__(self) -> str:
        return f"{self.usuario.get_full_name() or self.usuario.username} ({self.rol})"
