"""Capa HTTP de usuarios y administración."""

from django.contrib.auth import login as django_login
from django.contrib.auth import logout as django_logout
from rest_framework import status
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response

from apps.lugares.selectors import resumen_mapa

from . import selectors, services
from .serializers import (
    ActualizarUsuarioSerializer,
    CrearUsuarioSerializer,
    LoginSerializer,
)


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def login_view(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = services.autenticar_usuario(
        email=serializer.validated_data["email"],
        password=serializer.validated_data["password"],
    )
    token = services.obtener_token(user)
    # La sesión (cookie) autentica el WebSocket; el token autentica la API REST.
    django_login(request._request, user)
    return Response(
        {"token": token.key, "user": selectors.serializar_usuario(user)},
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def me_view(request):
    if not request.user or not request.user.is_authenticated:
        return Response({"user": None})
    return Response({"user": selectors.serializar_usuario(request.user)})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    if request.auth:
        request.auth.delete()
    if request.user and request.user.is_authenticated:
        django_logout(request._request)
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def admin_usuarios_view(request):
    if request.method == "GET":
        usuarios = [
            selectors.serializar_usuario(u)
            for u in selectors.usuarios_con_perfil()
        ]
        return Response({"usuarios": usuarios})

    serializer = CrearUsuarioSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    usuario = services.crear_usuario(**serializer.validated_data)
    return Response(
        selectors.serializar_usuario(usuario), status=status.HTTP_201_CREATED
    )


@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def admin_usuario_detalle_view(request, usuario_id: int):
    usuario = services.obtener_usuario(usuario_id)
    serializer = ActualizarUsuarioSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    usuario = services.actualizar_usuario(
        actor=request.user,
        usuario=usuario,
        datos=serializer.validated_data,
    )
    return Response(selectors.serializar_usuario(usuario))


@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_resumen_view(request):
    return Response(
        {
            "usuarios": selectors.resumen_usuarios(),
            "mapa": resumen_mapa(),
        }
    )
