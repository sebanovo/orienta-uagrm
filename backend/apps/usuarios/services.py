"""Casos de uso de autenticación y administración de usuarios."""

from __future__ import annotations

from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from django.utils.text import slugify
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from apps.lugares.models import Capa

from .models import PerfilUsuario

User = get_user_model()

ROLES_VALIDOS = {"administrador", "editor", "consulta"}


def autenticar_usuario(*, email: str, password: str):
    identificador = (email or "").strip()
    username = identificador
    if "@" in identificador:
        encontrado = User.objects.filter(email__iexact=identificador).first()
        if encontrado:
            username = encontrado.username

    user = authenticate(username=username, password=password)
    if not user:
        user = authenticate(email=identificador, password=password)
    if not user:
        raise ValidationError({"detail": "Correo o contraseña incorrectos."})
    if not user.is_active:
        raise PermissionDenied("La cuenta está desactivada.")
    return user


def obtener_token(user) -> Token:
    token, _ = Token.objects.get_or_create(user=user)
    return token


def _username_disponible(email: str) -> str:
    base = slugify(email.split("@")[0]) or "usuario"
    candidato = base
    contador = 1
    while User.objects.filter(username=candidato).exists():
        contador += 1
        candidato = f"{base}{contador}"
    return candidato


@transaction.atomic
def crear_usuario(
    *,
    email: str,
    password: str,
    first_name: str,
    last_name: str = "",
    rol: str = "consulta",
    capa_id: int | None = None,
    telefono: str = "",
):
    email = (email or "").strip().lower()
    if not email:
        raise ValidationError({"email": "El correo es obligatorio."})
    if User.objects.filter(email__iexact=email).exists():
        raise ValidationError({"email": "Ya existe un usuario con ese correo."})
    if rol not in ROLES_VALIDOS:
        raise ValidationError({"rol": "Rol inválido."})

    capa = None
    if capa_id:
        capa = Capa.objects.filter(id=capa_id).first()
        if not capa:
            raise ValidationError({"capa_id": "La capa indicada no existe."})

    user = User.objects.create_user(
        username=_username_disponible(email),
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name,
        is_staff=(rol == "administrador"),
    )
    PerfilUsuario.objects.create(
        usuario=user,
        rol=rol,
        capa=capa,
        telefono=telefono,
        activo=True,
    )
    return user


@transaction.atomic
def actualizar_usuario(*, actor, usuario, datos: dict):
    if actor.pk == usuario.pk and datos.get("activo") is False:
        raise ValidationError({"activo": "No puedes desactivar tu propia cuenta."})

    perfil, _ = PerfilUsuario.objects.get_or_create(usuario=usuario)

    if "first_name" in datos:
        usuario.first_name = datos["first_name"] or ""
    if "last_name" in datos:
        usuario.last_name = datos["last_name"] or ""

    if "rol" in datos:
        rol = datos["rol"]
        if rol not in ROLES_VALIDOS:
            raise ValidationError({"rol": "Rol inválido."})
        perfil.rol = rol
        usuario.is_staff = rol == "administrador" or usuario.is_superuser

    if "capa_id" in datos:
        capa_id = datos["capa_id"]
        if capa_id:
            capa = Capa.objects.filter(id=capa_id).first()
            if not capa:
                raise ValidationError({"capa_id": "La capa indicada no existe."})
            perfil.capa = capa
        else:
            perfil.capa = None

    if "telefono" in datos:
        perfil.telefono = datos["telefono"] or ""

    if "activo" in datos:
        activo = bool(datos["activo"])
        perfil.activo = activo
        usuario.is_active = activo

    usuario.save()
    perfil.save()
    return usuario


def obtener_usuario(usuario_id: int):
    usuario = User.objects.select_related("perfil", "perfil__capa").filter(
        id=usuario_id
    ).first()
    if not usuario:
        raise NotFound("Usuario no encontrado.")
    return usuario
