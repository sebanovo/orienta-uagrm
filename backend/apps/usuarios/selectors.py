"""Selectors de usuarios: lecturas reutilizables."""

from __future__ import annotations

from django.contrib.auth import get_user_model
from django.db.models import Count

from .models import PerfilUsuario

User = get_user_model()


def serializar_usuario(user) -> dict:
    perfil = getattr(user, "perfil", None)
    rol = (
        perfil.rol
        if perfil
        else ("administrador" if user.is_superuser else "consulta")
    )
    capa = perfil.capa if perfil else None
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "nombre": user.get_full_name() or user.username,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "is_staff": user.is_staff,
        "is_active": user.is_active,
        "rol": rol,
        "capa": (
            {
                "id": capa.id,
                "codigo": capa.codigo,
                "nombre": capa.nombre,
                "color": capa.color,
            }
            if capa
            else None
        ),
        "telefono": perfil.telefono if perfil else "",
        "fecha_registro": user.date_joined,
    }


def usuarios_con_perfil():
    return User.objects.select_related("perfil", "perfil__capa").order_by(
        "first_name", "username"
    )


def resumen_usuarios() -> dict:
    total = User.objects.count()
    activos = User.objects.filter(is_active=True).count()
    administradores = User.objects.filter(
        is_active=True, is_staff=True
    ).count()
    editores = PerfilUsuario.objects.filter(
        rol="editor", activo=True, usuario__is_active=True
    ).count()
    return {
        "total": total,
        "activos": activos,
        "administradores": administradores,
        "editores": editores,
        "roles": {
            "administrador": administradores,
            "editor": editores,
            "consulta": max(total - administradores - editores, 0),
        },
    }


def usuarios_por_rol() -> list[dict]:
    return list(
        PerfilUsuario.objects.values("rol")
        .annotate(total=Count("id"))
        .order_by("rol")
    )
