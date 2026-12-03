import os
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from rest_framework.authtoken.models import Token

from apps.usuarios.models import PerfilUsuario

User = get_user_model()


class AutenticacionTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="editor",
            email="editor@uagrm.edu.bo",
            password="clave-segura-123",
            first_name="Editor",
            last_name="SIG",
        )
        PerfilUsuario.objects.create(
            usuario=self.user,
            rol="editor",
            activo=True,
        )

    def test_login_por_correo(self):
        response = self.client.post(
            "/api/auth/login/",
            {"email": "editor@uagrm.edu.bo", "password": "clave-segura-123"},
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["token"])
        self.assertEqual(data["user"]["email"], "editor@uagrm.edu.bo")
        self.assertEqual(data["user"]["rol"], "editor")

    def test_me_con_token(self):
        token = Token.objects.create(user=self.user)
        response = self.client.get(
            "/api/auth/me/", HTTP_AUTHORIZATION=f"Token {token.key}"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["user"]["username"], "editor")

    def test_admin_requiere_staff(self):
        token = Token.objects.create(user=self.user)
        response = self.client.get(
            "/api/admin/usuarios/", HTTP_AUTHORIZATION=f"Token {token.key}"
        )
        self.assertEqual(response.status_code, 403)

    def test_admin_puede_listar_y_crear(self):
        admin = User.objects.create_user(
            username="root",
            email="root@uagrm.edu.bo",
            password="clave-admin-123",
            is_staff=True,
        )
        PerfilUsuario.objects.create(usuario=admin, rol="administrador")
        token = Token.objects.create(user=admin)

        listado = self.client.get(
            "/api/admin/usuarios/", HTTP_AUTHORIZATION=f"Token {token.key}"
        )
        self.assertEqual(listado.status_code, 200)
        self.assertGreaterEqual(len(listado.json()["usuarios"]), 2)

        creado = self.client.post(
            "/api/admin/usuarios/",
            {
                "email": "nuevo@uagrm.edu.bo",
                "password": "clave-nueva-123",
                "first_name": "Nuevo",
                "last_name": "Editor",
                "rol": "editor",
            },
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Token {token.key}",
        )
        self.assertEqual(creado.status_code, 201)
        self.assertTrue(User.objects.filter(email="nuevo@uagrm.edu.bo").exists())

    def test_ensure_superuser_desde_entorno(self):
        with patch.dict(
            os.environ,
            {
                "DJANGO_SUPERUSER_USERNAME": "admin-env",
                "DJANGO_SUPERUSER_EMAIL": "admin-env@uagrm.edu.bo",
                "DJANGO_SUPERUSER_PASSWORD": "clave-admin-env",
            },
            clear=False,
        ):
            call_command("ensure_superuser")

        admin = User.objects.get(username="admin-env")
        self.assertTrue(admin.is_staff)
        self.assertTrue(admin.is_superuser)
        self.assertTrue(admin.check_password("clave-admin-env"))
        self.assertTrue(hasattr(admin, "perfil"))
        self.assertEqual(admin.perfil.rol, "administrador")
