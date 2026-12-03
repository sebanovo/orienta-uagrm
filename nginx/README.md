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
DJANGO_ALLOWED_HOSTS=tu-dominio-o-ip
CORS_ALLOWED_ORIGINS=https://tu-dominio-o-ip
CSRF_TRUSTED_ORIGINS=https://tu-dominio-o-ip
HTTP_PORT=80
```

## HTTPS

La configuración actual es HTTP. Para agregar TLS, emite un certificado (por
ejemplo con Certbot) y añade un `server` con `listen 443 ssl` en
`default.conf`, más el montaje de los certificados en
`docker-compose.prod.yml`. Recuerda actualizar `CSRF_COOKIE_SECURE` y
`SECURE_SSL_REDIRECT` en ese escenario.

## Archivos

- **`default.conf`** — configuración activa del proxy inverso.
- **`Dockerfile`** — imagen opcional que empaqueta `default.conf`; el compose de
  producción usa `nginx:alpine` y monta el archivo directamente.
