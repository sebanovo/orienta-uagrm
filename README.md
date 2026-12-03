# Orienta UAGRM — SIG universitario

Aplicación web de ayuda geográfica para ubicar facultades, módulos, oficinas y
servicios del campus de la **UAGRM** (Santa Cruz de la Sierra, Bolivia).
Proyecto final de **Sistemas de Información Geográfica**.

Stack: **Django (GeoDjango) + Django REST Framework + PostGIS + React/TypeScript
+ Vite + Leaflet**. Toda la geometría se almacena en **WGS84 (EPSG:4326)**.

![Pantalla principal de Orienta UAGRM](docs/screenshot-home.png)

## Estructura

```text
orienta-uagrm/
├── backend/                    # API Django + GeoDjango + DRF
│   ├── config/                 # settings, urls, wsgi/asgi
│   ├── apps/
│   │   ├── core/               # ruta /api/health/ (view + selector)
│   │   └── lugares/            # modelo espacial Lugar + admin con mapa
│   ├── requirements.txt
│   ├── Dockerfile.dev
│   └── Dockerfile.prod
├── frontend/                   # React + TypeScript + Vite + Leaflet (FSD)
│   ├── src/
│   │   ├── app/                # bootstrap, rutas, layout y estilos globales
│   │   ├── pages/              # home, mapa, recorrido, login, en-desarrollo, no-encontrada
│   │   ├── widgets/            # site-header, hero-campus, visor-mapa, panel-visor…
│   │   ├── features/           # buscar-lugar, filtrar-capas, navegar-ruta, iniciar-sesion
│   │   ├── entities/           # edificio, ruta, recorrido, sesion, categoria…
│   │   └── shared/             # ui, lib, http, config
│   ├── Dockerfile.dev
│   └── Dockerfile.prod
├── nginx/                      # proxy inverso de producción
├── .env                        # variables reales (dev)
├── .env.sample                 # plantilla
├── docker-compose.dev.yml
├── docker-compose.prod.yml
└── README.md
```

## Requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) con Compose v2
- Opcional para desarrollo sin Docker: Node.js 20.19+ y Python 3.12+ con GDAL/GEOS

## Inicio rápido (Docker)

```bash
# 1. Variables de entorno (solo la primera vez)
cp .env.sample .env

# 2. Levantar todo
docker compose -f docker-compose.dev.yml up --build

# O en segundo plano
docker compose -f docker-compose.dev.yml up --build -d
```

> En esta copia ya existe un `.env` de desarrollo. Si cambias
> `POSTGRES_PASSWORD` después de crear el volumen de la base de datos, tendrás
> que recrearlo con `docker compose -f docker-compose.dev.yml down -v`.

| Servicio | URL |
| --- | --- |
| Frontend | <http://localhost:5173> |
| API (health) | <http://localhost:8000/api/health/> |
| Admin de Django | <http://localhost:8000/admin/> |
| PostGIS | `localhost:5432` (usuario/clave del `.env`) |

El backend aplica las migraciones automáticamente al iniciar y espera a que
PostGIS esté saludable (`depends_on: condition: service_healthy`).

### Usuario administrador

```bash
docker compose -f docker-compose.dev.yml exec backend python manage.py createsuperuser
```

### Comandos útiles

```bash
# Logs
docker compose -f docker-compose.dev.yml logs -f backend frontend

# Tests del backend (crean su propia base de datos PostGIS)
docker compose -f docker-compose.dev.yml exec backend python manage.py test

# Migraciones nuevas
docker compose -f docker-compose.dev.yml exec backend python manage.py makemigrations

# Detener
docker compose -f docker-compose.dev.yml down

# Detener y borrar la base de datos (reset)
docker compose -f docker-compose.dev.yml down -v
```

## Ruta de salud y conexión con el frontend

`GET /api/health/` comprueba la API, PostgreSQL y la extensión PostGIS.
Responde `200` si todo está operativo y `503` si algo está degradado.

```json
{
  "status": "ok",
  "service": "orienta-uagrm-api",
  "version": "0.1.0",
  "timestamp": "2026-12-02T22:05:26.000000+00:00",
  "checks": {
    "database": { "status": "ok", "latency_ms": 1.42 },
    "postgis": { "status": "ok", "version": "3.5.2 ..." }
  }
}
```

El frontend consulta esa ruta cada 15 segundos (`VITE_HEALTH_POLL_MS`) a través
de la instancia de Axios en `src/shared/api/http.ts` y muestra el resultado en el
widget **Estado del sistema** (hoy sin uso en pantalla). En desarrollo, Vite hace proxy de `/api` hacia el
contenedor `backend`; en producción, Nginx hace el mismo trabajo. Por eso la app
usa base relativa `/api` y no necesita CORS.

## Variables de entorno

Hay **un único `.env` en la raíz**, consumido por `docker compose` (interpolación
y `env_file`) y por Vite (`envDir: '..'`). No crees `.env` dentro de `backend/`
ni de `frontend/`.

| Variable | Uso |
| --- | --- |
| `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS` | Django |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | PostGIS |
| `POSTGRES_HOST`, `POSTGRES_PORT` | conexión (Docker fuerza `db:5432`) |
| `BACKEND_PORT`, `FRONTEND_PORT`, `HTTP_PORT` | puertos publicados |
| `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` | acceso directo a la API |
| `VITE_API_BASE_URL`, `VITE_API_PROXY_TARGET` | API desde el frontend |
| `VITE_HEALTH_POLL_MS` | intervalo de consulta del health |
| `VITE_MAP_CENTER_LAT/LNG/ZOOM` | centro inicial del mapa |
| `MAP_DEFAULT_LAT/LON/ZOOM` | centro del mapa del admin |

`VITE_API_PROXY_TARGET` vale `http://localhost:8000` en local y
`docker-compose.dev.yml` lo sobreescribe con `http://backend:8000` dentro de Docker.

## Desarrollo sin Docker

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173, lee ../.env

# Calidad
npm run lint
npm run typecheck
npm test
npm run build
```

El backend local necesita GDAL/GEOS/PROJ instalados (GeoDjango). Por eso se
recomienda Docker; si ya los tienes:

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Con la base de datos en Docker pero el backend local:

```bash
docker compose -f docker-compose.dev.yml up -d db
```

## Producción

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

Antes de desplegar, edita `.env`: clave secreta segura, `DJANGO_ALLOWED_HOSTS`
con tu dominio/IP, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` y `HTTP_PORT`.
Gunicorn sirve la API y WhiteNoise los estáticos; Nginx es el borde y publica el
frontend compilado.

## Modelo espacial inicial

`apps/lugares/models.py` define `Lugar`:

- `geom = GeometryField(srid=4326)` → acepta **punto, línea o polígono**.
- `capa`, `grupo` (por defecto `G18`), `nombre`, `descripcion`, `activo`.
- `tipo_geometria` y `area_m2`: el área se calcula reproyectando a UTM 20S
  (EPSG:32720), porque en grados no es métrica.

En `/admin/` el modelo se edita con un mapa (`GISModelAdmin`) para digitalizar
las capas del proyecto.

## Capa del Grupo 18

El grupo 18 tiene asignada la capa **7 — Federación Universitaria de Profesores y
Asociaciones de Docentes Facultativos**. El visor `/mapa` la muestra con
datos de ejemplo de `frontend/public/data/`; los reales se cargarán desde el
admin o vía API en la siguiente iteración.

## Siguientes pasos sugeridos

1. Digitalizar las capas en el admin (o importar GeoJSON/Shapefile) y cargar los
   atributos en `Lugar`.
2. Exponer `GET /api/lugares/` (GeoJSON) y consultas espaciales como
   “lugares dentro de un radio” con `DWithin`.
3. Añadir búsqueda por nombre/capa y panel de detalle con área calculada.
4. Autenticación para edición y despliegue con HTTPS.

## Licencia / autoría

Proyecto académico de la Universidad Autónoma Gabriel René Moreno (UAGRM).
