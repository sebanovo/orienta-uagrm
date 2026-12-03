"""Crea/garantiza el administrador por defecto usando variables de entorno.

Idempotente: si el usuario ya existe no cambia su contraseña, solo asegura los
permisos de staff/superusuario y su perfil. Las credenciales se definen en el
`.env` de la raíz:

    DJANGO_SUPERUSER_USERNAME=admin
    DJANGO_SUPERUSER_EMAIL=admin@uagrm.edu.bo
    DJANGO_SUPERUSER_PASSWORD=...
"""

import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from apps.usuarios.models import PerfilUsuario

User = get_user_model()


class Command(BaseCommand):
    help = "Crea el superusuario administrador definido en las variables de entorno."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset-password",
            action="store_true",
            help="Actualiza la contraseña del administrador con la del entorno.",
        )

    def handle(self, *args, **options):
        username = os.getenv("DJANGO_SUPERUSER_USERNAME", "").strip()
        email = os.getenv("DJANGO_SUPERUSER_EMAIL", "").strip()
        password = os.getenv("DJANGO_SUPERUSER_PASSWORD", "")
        first_name = os.getenv("DJANGO_SUPERUSER_FIRST_NAME", "Administrador").strip()
        last_name = os.getenv("DJANGO_SUPERUSER_LAST_NAME", "SIG UAGRM").strip()

        if not username or not email or not password:
            self.stdout.write(
                self.style.WARNING(
                    "DJANGO_SUPERUSER_USERNAME/EMAIL/PASSWORD no están definidos; "
                    "se omite la creación del administrador."
                )
            )
            return

        user = User.objects.filter(username=username).first()
        if not user and email:
            user = User.objects.filter(email__iexact=email).first()

        created = user is None
        if created:
            user = User(username=username, email=email)

        user.email = user.email or email
        user.first_name = user.first_name or first_name
        user.last_name = user.last_name or last_name
        user.is_staff = True
        user.is_superuser = True
        user.is_active = True
        if created or options["reset_password"]:
            user.set_password(password)
        user.save()

        perfil, _ = PerfilUsuario.objects.get_or_create(
            usuario=user,
            defaults={"rol": "administrador", "activo": True},
        )
        perfil.rol = "administrador"
        perfil.activo = True
        perfil.save(update_fields=["rol", "activo"])

        accion = "creado" if created else "verificado"
        self.stdout.write(
            self.style.SUCCESS(
                f"Administrador {accion}: {user.username} <{user.email}>"
            )
        )
