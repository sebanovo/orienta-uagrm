#!/bin/sh
# Recarga Nginx tras renovar el certificado de orienta.uagrm.sebaces.fyi.
set -eu
cd /opt/orienta
docker compose -f docker-compose.prod.yml exec -T nginx nginx -s reload
