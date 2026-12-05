#!/bin/sh
# Garantiza el usuario administrador definido en el .env.
#
# Se usa en desarrollo y producción desde entrypoint.sh. Las variables las
# inyecta Docker Compose con `env_file: ./.env`; en ejecución local, Django
# carga el `.env` de la raíz mediante `load_dotenv`.
#
# --reset-password hace que la contraseña del .env sea la fuente de verdad,
# incluso si el administrador ya existía.
set -eu

python manage.py ensure_superuser --reset-password
