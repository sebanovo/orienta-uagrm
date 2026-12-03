"""Serializers de autenticación y administración de usuarios."""

from rest_framework import serializers

from .models import PerfilUsuario


class LoginSerializer(serializers.Serializer):
    email = serializers.CharField(max_length=150)
    password = serializers.CharField(max_length=128, trim_whitespace=False)


class PerfilSerializer(serializers.ModelSerializer):
    capa = serializers.SerializerMethodField()

    class Meta:
        model = PerfilUsuario
        fields = ["rol", "capa", "telefono", "activo"]

    def get_capa(self, obj):
        if not obj.capa:
            return None
        return {
            "id": obj.capa.id,
            "codigo": obj.capa.codigo,
            "nombre": obj.capa.nombre,
            "color": obj.capa.color,
        }


class UsuarioSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    username = serializers.CharField()
    email = serializers.EmailField()
    nombre = serializers.CharField()
    first_name = serializers.CharField()
    last_name = serializers.CharField()
    is_staff = serializers.BooleanField()
    is_active = serializers.BooleanField()
    rol = serializers.CharField()
    capa = serializers.DictField(allow_null=True)
    telefono = serializers.CharField()
    fecha_registro = serializers.DateTimeField()


class CrearUsuarioSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(min_length=8, max_length=128)
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    rol = serializers.ChoiceField(
        choices=["administrador", "editor", "consulta"], default="consulta"
    )
    capa_id = serializers.IntegerField(required=False, allow_null=True)
    telefono = serializers.CharField(max_length=40, required=False, allow_blank=True)


class ActualizarUsuarioSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150, required=False)
    last_name = serializers.CharField(
        max_length=150, required=False, allow_blank=True
    )
    rol = serializers.ChoiceField(
        choices=["administrador", "editor", "consulta"], required=False
    )
    capa_id = serializers.IntegerField(required=False, allow_null=True)
    telefono = serializers.CharField(max_length=40, required=False, allow_blank=True)
    activo = serializers.BooleanField(required=False)

