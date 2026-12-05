# Mapa UAGRM — Sistema de Información Geográfica

Aplicación web de ayuda geográfica para ubicar facultades, módulos, oficinas,
servicios y recorridos del campus de la **UAGRM** (Santa Cruz de la Sierra,
Bolivia). Proyecto final de **Sistemas de Información Geográfica**, capa 7 del
Grupo 18: **Federación Universitaria de Profesores y Asociaciones de Docentes
Facultativos**.

Stack: **Django 5.2 + GeoDjango + DRF + PostGIS 3.5 + Django Channels + Redis +
React 19 + TypeScript + Vite + Leaflet + Three.js**.

![Mapa UAGRM](docs/screenshot-home.png)

| Visor SIG | Recorrido 3D |
| --- | --- |
| ![Visor SIG](docs/screenshot-map.png) | ![Recorrido 3D](docs/screenshot-3d.png) |

| Panel de administración |
| --- |
| ![Panel de administración](docs/screenshot-admin.png) |

## Funcionalidades

- **Visor SIG** con las 22 capas del proyecto, edificios del campus (199
  elementos importados de OSM), zonas de monitoreo y puntos de interés.
- **Búsqueda** por nombre/capa, ficha de edificio con superficie calculada y
  **rutas accesibles** paso a paso con guía por voz.
- **Consultas espaciales reales** en PostGIS: “qué hay a 100/300/500 m”,
  zona de monitoreo que contiene un punto y distancia calculada de una ruta.
- **Posiciones en vivo por WebSocket** (Channels + Redis): los usuarios
  autenticados comparten su ubicación y ven la de los demás en el mapa.
- **Mapas base** OpenStreetMap y satélite Esri; capas activables y simbología
  por capa.
- **Recorrido 3D** del Edificio FUP con el modelo GLB, planos PDF de los tres
  niveles y **recorridos 360°** del campus.
- **Autenticación por token DRF** y **panel de administración** de usuarios,
  roles y capas.
- Datos almacenados en **WGS84 (EPSG:4326)** con índices **GiST**.

## Estructura

```text
orienta-uagrm/
├── backend/                      # API Django + GeoDjango + DRF
│   ├── config/                   # settings, urls, wsgi/asgi
│   ├── apps/
│   │   ├── core/                 # /api/health/
│   │   ├── lugares/              # capas, estilos, zonas, posiciones, rutas, tours
│   │   │   ├── data/             # GeoJSON de edificios y FUP
│   │   │   ├── static/lugares/   # imágenes, GLB y PDF servidos por el backend
│   │   │   └── management/       # seed_sig
│   │   └── usuarios/             # perfiles, auth token, admin de usuarios
│   ├── media/                    # subidas (foto FUP, archivos editables)
│   ├── requirements.txt
│   ├── Dockerfile.dev / .prod
│   └── entrypoint.sh
├── frontend/                     # React + TypeScript + Vite (FSD)
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── app/                  # router, providers, estilos
│   │   ├── pages/                # Inicio, Mapa, Recorrido 3D, Login, Admin
│   │   ├── widgets/              # site-header, map-view, model-viewer, panorama
│   │   ├── entities/             # map, session, admin, health
│   │   └── shared/               # api, config, ui, lib
│   └── Dockerfile.dev / .prod
├── docs/sig/
│   ├── base-de-datos.md          # plan del esquema PostGIS
│   ├── geojson/                  # fuentes de edificios y FUP
│   ├── modelo/                   # GLB de la FUP
│   ├── pdf/                      # planos de la FUP
│   └── ui/                       # referencias de diseño
├── nginx/                        # proxy inverso de producción
├── .env                          # variables reales (no se versiona)
├── .env.sample                   # plantilla
├── docker-compose.dev.yml
└── docker-compose.prod.yml
```

## Inicio rápido

Requisitos: Docker Desktop con Compose v2.

```bash
# 1. Crear el .env (solo la primera vez)
cp .env.sample .env

# 2. Levantar el entorno de desarrollo
docker compose -f docker-compose.dev.yml up --build

# O en segundo plano
docker compose -f docker-compose.dev.yml up --build -d
```

| Servicio | URL |
| --- | --- |
| Aplicación | <http://localhost:5173> |
| Visor SIG | <http://localhost:5173/mapa> |
| Recorrido 3D | <http://localhost:5173/recorrido-3d> |
| Panel admin | <http://localhost:5173/admin> |
| API health | <http://localhost:8000/api/health/> |
| Django admin | <http://localhost:8000/admin/> |
| PostGIS | `localhost:5432` |
| Redis | red interna de Docker (`redis:6379`) |

El backend espera a PostGIS y Redis, aplica migraciones, crea el administrador y
siembra los datos del campus automáticamente.

### Administrador por defecto

Las credenciales se definen **solo en el `.env` de la raíz**:

```env
DJANGO_SUPERUSER_USERNAME=admin
DJANGO_SUPERUSER_EMAIL=admin@uagrm.edu.bo
DJANGO_SUPERUSER_PASSWORD=tu-clave-segura
```

El valor real está en el `.env` local (no se versiona).

El comando `ensure_superuser` se ejecuta en cada arranque mediante
`backend/ensure_admin.sh` y usa las credenciales del `.env`; la contraseña se
sincroniza en cada arranque, por lo que el `.env` es la fuente de verdad. En
desarrollo se crean además 6 usuarios demo (sin contraseña utilizable) para
poblar el panel. En producción `DEBUG=False` y no se crean usuarios demo.

Para forzar la recarga del administrador sin reiniciar todo:

```bash
docker compose -f docker-compose.dev.yml exec backend sh /app/ensure_admin.sh
# o en producción:
docker compose -f docker-compose.prod.yml exec backend sh /app/ensure_admin.sh
```

### Datos y siembra

```bash
# El entrypoint ya ejecuta seed_sig; se puede repetir de forma segura
docker compose -f docker-compose.dev.yml exec backend python manage.py seed_sig

# Recargar los datos espaciales (no borra usuarios)
docker compose -f docker-compose.dev.yml exec backend python manage.py seed_sig --force
```

Fuentes incluidas:

- `uagrm_edificios.geojson`: 264 features OSM; 199 edificios dentro del campus.
- `capa07_fup.geojson`: punto de la Federación Universitaria de Profesores.
- `modelo/edificio_fup_web.glb`: modelo 3D de la FUP.
- `pdf/`: planos del edificio FUP (planta baja y primer piso), `FUP_Planos_Completos.pdf`.

El esquema completo está documentado en
**[docs/sig/base-de-datos.md](docs/sig/base-de-datos.md)**.

## Archivos estáticos y media

Los assets dejaron de estar en `frontend/public` y ahora los sirve el backend:

| Recurso | Ubicación | URL pública |
|---|---|---|
| Fotos del campus/FUP | `backend/apps/lugares/static/lugares/img/` | `/static/lugares/img/...` |
| Modelo GLB | `backend/apps/lugares/static/lugares/modelos/` | `/static/lugares/modelos/edificio_fup_web.glb` |
| Planos PDF | `backend/apps/lugares/static/lugares/planos/` | `/static/lugares/planos/...` |
| Foto editable de la FUP | `backend/media/posiciones/` (`ImageField`) | `/media/posiciones/fup-fachada.jpg` |

- **Desarrollo:** Django sirve `/static/` y `/media/` con `DEBUG=True`; Vite
  proxya ambas rutas hacia `backend:8000`.
- **Producción:** WhiteNoise sirve los estáticos con hash del manifiesto;
  Nginx sirve `/media/` desde el volumen `media_data` compartido con el backend.
- **API:** `GET /api/recursos/` devuelve las URLs vigentes. `Posicion.foto` se
  sube desde el admin y se sirve desde media, sin recompilar el frontend.

```bash
# Ver las URLs actuales que consume el frontend
curl -s http://localhost:5173/api/recursos/ | python -m json.tool
```

## API principal

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health/` | API + PostgreSQL + PostGIS (200/503) |
| GET | `/api/mapa/` | capas, GeoJSON, rutas, tours, modelos y estadísticas |
| GET | `/api/recursos/` | URLs de imágenes, GLB y planos (static/media) |
| GET | `/api/capas/` | catálogo de capas |
| GET | `/api/estadisticas/` | conteos y accesos rápidos |
| GET | `/api/cercanos/?lat=&lng=&radio=300` | elementos y POI dentro de un radio, con distancia en metros |
| GET | `/api/zonas/contiene/?lat=&lng=` | zonas de monitoreo que contienen el punto |
| GET | `/api/rutas/<slug>/distancia/` | longitud calculada de la ruta |
| GET | `/api/rutas/<slug>/` | ruta y pasos |
| GET | `/api/recorridos/` | recorridos 360° |
| GET | `/api/modelos/` | modelos 3D y planos |
| WS | `/ws/posiciones/` | posiciones en vivo (requiere sesión) |
| POST | `/api/auth/login/` | token DRF + usuario |
| GET | `/api/auth/me/` | usuario autenticado |
| POST | `/api/auth/logout/` | invalida el token |
| GET/POST | `/api/admin/usuarios/` | listar/crear usuarios (staff) |
| PATCH | `/api/admin/usuarios/<id>/` | rol, capa, estado (staff) |
| GET | `/api/admin/resumen/` | métricas del panel (staff) |

El frontend usa el proxy `/api` de Vite en desarrollo y de Nginx en producción,
por lo que no hay CORS en el navegador.

## Consultas espaciales

El botón **Consultas espaciales** del visor usa los endpoints de PostGIS:

```bash
# Elementos y POI a 300 m de la FUP (distancias en metros)
curl "http://localhost:8000/api/cercanos/?lat=-17.7744&lng=-63.1925&radio=300"

# Zona que contiene un punto
curl "http://localhost:8000/api/zonas/contiene/?lat=-17.7774&lng=-63.1918"

# Longitud calculada de la ruta
curl "http://localhost:8000/api/rutas/fup/distancia/"
```

`/api/cercanos/` acepta `radio` (10–5000 m), `limite` y `categoria`; devuelve
las features con `properties.distancia_m` y las zonas que contienen el punto.
La consulta se resuelve con `ST_DWithin`/`ST_Distance` usando `geography`, por
lo que el índice GiST se aprovecha y las distancias son reales.

![Consultas espaciales en el visor](docs/screenshot-spatial.png)

## Posiciones en vivo (WebSocket)

El botón **Ubicación en vivo** del mapa:

1. Pide permiso de geolocalización al navegador.
2. Abre `/ws/posiciones/` autenticado con la **cookie de sesión** (no se expone
   el token en la URL).
3. Envía `{lat, lng, precision_m}` cada vez que cambia la posición.
4. Recibe las posiciones de los demás usuarios conectados y las dibuja en el
   mapa (naranja) junto con la propia (azul).

El servidor usa **Django Channels + Redis**. La última posición se conserva en
`posicion_usuario` (PostGIS, Point 4326) mientras el usuario comparte; al
desconectarse se oculta y se avisa al resto. En producción Nginx reenvía
`/ws/` con `Upgrade`/`Connection`; en desarrollo lo hace Vite.

> El navegador solo permite geolocalización en HTTPS o `localhost`. Para
> ejecutar sin Docker/Redis: `CHANNEL_LAYER_BACKEND=memory`.

## Variables de entorno

Hay **un único `.env` en la raíz**. `docker compose` lo usa para interpolación y
`env_file`; Vite lo lee con `envDir: '..'` y, en producción, Compose pasa las
variables `VITE_*` como build args.

| Variable | Uso |
| --- | --- |
| `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS` | Django |
| `DJANGO_SUPERUSER_USERNAME/EMAIL/PASSWORD` | administrador por defecto |
| `POSTGRES_DB/USER/PASSWORD/HOST/PORT` | PostGIS |
| `BACKEND_PORT`, `FRONTEND_PORT`, `HTTP_PORT`, `HTTPS_PORT` | puertos publicados |
| `LETSENCRYPT_DIR` | directorio del host con `live/<dominio>/` montado en Nginx |
| `DOCKERHUB_USERNAME`, `IMAGE_TAG` | imágenes publicadas para producción |
| `NGINX_CONF` | `default.conf` (HTTPS) o `default.http.conf` (bootstrap) |
| `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` | acceso directo a la API |
| `VITE_API_BASE_URL`, `VITE_API_PROXY_TARGET` | API desde el frontend |
| `VITE_HEALTH_POLL_MS` | intervalo de health |
| `VITE_MAP_CENTER_LAT/LNG/ZOOM` | centro del mapa |
| `MAP_DEFAULT_LAT/LON/ZOOM` | centro del admin GeoDjango |
| `REDIS_URL`, `CHANNEL_LAYER_BACKEND` | WebSocket (Redis o `memory` sin Docker) |

## Base de datos

- `zona_monitoreo.geom`: `POLYGON, 4326` con índice **GiST**.
- `posicion.geom`: `POINT, 4326` con índice **GiST**.
- `elemento_mapa.geom`: `GEOMETRY, 4326` (punto, línea, polígono o multipolígono).
- `ruta.geom`: `LINESTRING, 4326`.
- `estilo` + `capa`: capas y simbología.
- `mapa_base`: teselas raster / imágenes de mapa.
- `perfil_usuario`: rol y capa asignada.

Verificación de índices:

```bash
docker compose -f docker-compose.dev.yml exec db \
  sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\d+ zona_monitoreo"'
```

## Tests

```bash
# 18 tests: health, PostGIS/GiST, consultas espaciales, WebSocket, auth y admin
docker compose -f docker-compose.dev.yml exec backend \
  python manage.py test apps.core apps.lugares apps.usuarios -v 2
```

## Producción

El despliegue actual está documentado en [deploy/README.md](deploy/README.md):

```text
https://orienta.uagrm.sebaces.fyi
```

Pasos resumidos (guía completa en [nginx/HTTPS.md](nginx/HTTPS.md)):

```bash
# 1. DNS: A orienta.uagrm.sebaces.fyi -> IP pública del servidor
# 2. Emitir el certificado con el puerto 80 libre
docker compose -f docker-compose.prod.yml stop nginx
sudo certbot certonly --standalone -d orienta.uagrm.sebaces.fyi

# 3. Levantar el despliegue
docker compose -f docker-compose.prod.yml up -d --build
```

El compose monta `/etc/letsencrypt` y `./nginx/certbot-www` en Nginx y publica
`HTTP_PORT` (80) y `HTTPS_PORT` (443). HTTP redirige a HTTPS salvo los retos
ACME. Antes de desplegar revisa `.env`:
```env
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,backend,orienta.uagrm.sebaces.fyi
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,https://orienta.uagrm.sebaces.fyi
CSRF_TRUSTED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,https://orienta.uagrm.sebaces.fyi
HTTP_PORT=80
HTTPS_PORT=443
```

**Daphne** sirve HTTP y WebSocket (ASGI), WhiteNoise los estáticos y Nginx el
borde HTTPS/WSS, incluido `/media/` desde el volumen compartido. La base de
datos y Redis no se publican al host. Con `DJANGO_DEBUG=False`, Django marca las
cookies de sesión/CSRF como `Secure`; no uses HTTP para el login en producción.

## Capa del Grupo 18

La capa **7 — FUP y Asociaciones Docentes** está priorizada en el mapa, la ficha
lateral, la ruta de ejemplo y el recorrido 3D/planos del Edificio FUP. El resto
de las 22 capas puede activarse desde el visor y administrarse desde el panel.

## Créditos

Proyecto académico de la Universidad Autónoma Gabriel René Moreno (UAGRM).
Datos geográficos: © OpenStreetMap contributors (ODbL). Fotografías y modelo 3D
proporcionados por el equipo del proyecto.
