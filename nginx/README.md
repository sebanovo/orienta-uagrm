# Nginx de borde (producción)

Punto de entrada del despliegue de `orienta-uagrm`. La configuración activa es
[`default.conf`](default.conf); el compose de producción la monta en el
contenedor `orienta-uagrm-nginx` (`nginx:alpine`).

## Rutas

| Ruta | Destino |
| --- | --- |
| `/` | `frontend:5173` (SPA React compilada) |
| `/api/` | `backend:8000` (Django REST) |
| `/admin/` | `backend:8000` (admin de Django) |
| `/static/` | `backend:8000` (WhiteNoise) |
| `/media/` | volumen `media_data` (alias) |
| `/ws/` | `backend:8000` (WebSocket/Channels) |

El frontend y el backend **no** publican puertos al host en producción; solo el
borde publica `HTTP_PORT` (80 por defecto). La base de datos tampoco se publica.

## Uso

```bash
# Desde la raíz del repositorio
docker compose -f docker-compose.prod.yml up -d --build

# Logs del borde
docker compose -f docker-compose.prod.yml logs -f nginx
```

Antes de desplegar, ajusta en `.env`:

```env
DJANGO_ALLOWED_HOSTS=orienta.uagrm.sebaces.fyi
CORS_ALLOWED_ORIGINS=https://orienta.uagrm.sebaces.fyi
CSRF_TRUSTED_ORIGINS=https://orienta.uagrm.sebaces.fyi
HTTP_PORT=80
HTTPS_PORT=443
```

El dominio real y los pasos de Certbot están en [`HTTPS.md`](HTTPS.md).

## HTTPS

El despliegue usa **`https://orienta.uagrm.sebaces.fyi`** con certificado de
Let's Encrypt. El certificado se emite en el host y el contenedor lo monta
desde `/etc/letsencrypt`; la guía completa está en [`HTTPS.md`](HTTPS.md).

Resumen:

```bash
# 1. DNS: A orienta.uagrm.sebaces.fyi -> IP del servidor
# 2. Emitir certificado con el puerto 80 libre
docker compose -f docker-compose.prod.yml stop nginx
sudo certbot certonly --standalone -d orienta.uagrm.sebaces.fyi

# 3. Levantar HTTPS
docker compose -f docker-compose.prod.yml up -d --build
```

Nginx publica `HTTP_PORT` (80) y `HTTPS_PORT` (443) y redirige HTTP a HTTPS
excepto `/.well-known/acme-challenge/`.

## Archivos

- **`default.conf`** — configuración activa del proxy inverso con TLS.
- **`default.http.conf`** — bootstrap HTTP sin TLS (solo antes del certificado).
- **`HTTPS.md`** — emisión, renovación y verificación del certificado.
- **`certbot-www/`** — webroot ACME compartido con Certbot.
- **`Dockerfile`** — imagen opcional que empaqueta `default.conf`; el compose de
  producción usa `nginx:alpine` y monta el archivo directamente.
