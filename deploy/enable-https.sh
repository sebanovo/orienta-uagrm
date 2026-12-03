#!/bin/bash
# Activa HTTPS cuando el DNS de orienta.uagrm.sebaces.fyi ya apunta a esta VM.
# Uso: sudo bash /opt/orienta/enable-https.sh
set -euo pipefail

DOMAIN="orienta.uagrm.sebaces.fyi"
EMAIL="${CERTBOT_EMAIL:-crsebastian_el_capo_2016@hotmail.com}"
APP_DIR="/opt/orienta"

cd "$APP_DIR"

if ! getent hosts "$DOMAIN" >/dev/null 2>&1; then
  echo "ERROR: $DOMAIN todavía no resuelve. Crea el registro A y espera la propagación." >&2
  exit 1
fi

echo "== Deteniendo Nginx para liberar el puerto 80 =="
docker compose -f docker-compose.prod.yml stop nginx

echo "== Emitiendo certificado Let's Encrypt =="
certbot certonly --standalone \
  -d "$DOMAIN" \
  --agree-tos \
  --non-interactive \
  -m "$EMAIL"

echo "== Activando configuración HTTPS =="
sed -i 's/^NGINX_CONF=.*/NGINX_CONF=default.conf/' .env
sed -i 's/^DJANGO_CSRF_COOKIE_SECURE=.*/DJANGO_CSRF_COOKIE_SECURE=True/' .env
sed -i 's/^DJANGO_SESSION_COOKIE_SECURE=.*/DJANGO_SESSION_COOKIE_SECURE=True/' .env

docker compose -f docker-compose.prod.yml up -d --force-recreate nginx backend

echo "== Listo: https://$DOMAIN =="
