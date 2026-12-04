"""Configuración Django de Orienta UAGRM (GeoDjango + PostGIS).

Todas las variables se leen del archivo `.env` de la raíz del repositorio.
En Docker, `docker compose` inyecta ese mismo `.env` como variables de entorno;
`load_dotenv` solo se usa para ejecutar el backend sin Docker.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

# Único .env del proyecto: la raíz.
load_dotenv(PROJECT_ROOT / ".env")


def env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


def env_bool(name: str, default: bool = False) -> bool:
    return env(name, str(default)).lower() in {"1", "true", "yes", "on"}


def env_list(name: str, default: str = "") -> list[str]:
    return [item.strip() for item in env(name, default).split(",") if item.strip()]


# ── Seguridad ────────────────────────────────────────────────────────────────
SECRET_KEY = env("DJANGO_SECRET_KEY", "django-insecure-cambia-esta-clave")
DEBUG = env_bool("DJANGO_DEBUG", False)
ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1")

# ── Aplicaciones ─────────────────────────────────────────────────────────────
INSTALLED_APPS = [
    # ASGI/WebSocket: debe ir antes de staticfiles para habilitar runserver ASGI.
    "daphne",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # GIS
    "django.contrib.gis",
    # Terceros
    "corsheaders",
    "rest_framework",
    "rest_framework.authtoken",
    "channels",
    # Apps del proyecto
    "apps.core",
    "apps.lugares",
    "apps.usuarios",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

# WhiteNoise solo se usa en producción (sirve /static/ desde el contenedor).
if not DEBUG:
    MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# ── Base de datos (PostGIS) ──────────────────────────────────────────────────
DATABASES = {
    "default": {
        "ENGINE": "django.contrib.gis.db.backends.postgis",
        "NAME": env("POSTGRES_DB", "orienta_uagrm"),
        "USER": env("POSTGRES_USER", "orienta"),
        "PASSWORD": env("POSTGRES_PASSWORD", ""),
        "HOST": env("POSTGRES_HOST", "localhost"),
        "PORT": env("POSTGRES_PORT", "5432"),
        "CONN_MAX_AGE": int(env("POSTGRES_CONN_MAX_AGE", "60")),
        "OPTIONS": {"connect_timeout": 5},
    }
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ── Internacionalización ─────────────────────────────────────────────────────
LANGUAGE_CODE = env("DJANGO_LANGUAGE_CODE", "es-bo")
TIME_ZONE = env("DJANGO_TIME_ZONE", "America/La_Paz")
USE_I18N = True
USE_TZ = True

# ── Archivos estáticos y media ───────────────────────────────────────────────
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    },
}

if not DEBUG:
    STORAGES["staticfiles"]["BACKEND"] = (
        "whitenoise.storage.CompressedManifestStaticFilesStorage"
    )

# ── API ──────────────────────────────────────────────────────────────────────
SERVICE_NAME = env("SERVICE_NAME", "orienta-uagrm-api")
APP_VERSION = env("APP_VERSION", "0.1.0")

CORS_ALLOWED_ORIGINS = env_list(
    "CORS_ALLOWED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
CSRF_TRUSTED_ORIGINS = env_list(
    "CSRF_TRUSTED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
CORS_ALLOW_CREDENTIALS = True

# En producción (HTTPS) las cookies viajan solo por TLS. En desarrollo HTTP
# se mantienen en False para que el login funcione en localhost.
CSRF_COOKIE_SECURE = env_bool("DJANGO_CSRF_COOKIE_SECURE", not DEBUG)
SESSION_COOKIE_SECURE = env_bool("DJANGO_SESSION_COOKIE_SECURE", not DEBUG)
CSRF_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_SAMESITE = "Lax"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.TokenAuthentication",
        "rest_framework.authentication.SessionAuthentication",
    ],
    # Lectura pública para el visor SIG; las vistas de administración exigen staff.
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 50,
}

if DEBUG:
    REST_FRAMEWORK["DEFAULT_RENDERER_CLASSES"].append(
        "rest_framework.renderers.BrowsableAPIRenderer"
    )

# ── Mapa por defecto (campus central UAGRM, WGS84) ───────────────────────────
MAP_DEFAULT_LAT = float(env("MAP_DEFAULT_LAT", "-17.77738"))
MAP_DEFAULT_LON = float(env("MAP_DEFAULT_LON", "-63.19173"))
MAP_DEFAULT_ZOOM = int(env("MAP_DEFAULT_ZOOM", "16"))

# ── Ruteo peatonal (OSRM, perfil foot) ───────────────────────────────────────
# Servidor público de OpenStreetMap Alemania; se puede apuntar a uno propio.
OSRM_URL = env("OSRM_URL", "https://routing.openstreetmap.de/routed-foot")
OSRM_TIMEOUT = float(env("OSRM_TIMEOUT", "8"))

# ── WebSocket / canales ──────────────────────────────────────────────────────
# En Docker se usa Redis; para ejecutar el backend sin Redis:
#   CHANNEL_LAYER_BACKEND=memory
CHANNEL_LAYER_BACKEND = env("CHANNEL_LAYER_BACKEND", "redis")
REDIS_URL = env("REDIS_URL", "redis://localhost:6379/0")

if CHANNEL_LAYER_BACKEND == "memory":
    CHANNEL_LAYERS = {
        "default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}
    }
else:
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels_redis.core.RedisChannelLayer",
            "CONFIG": {"hosts": [REDIS_URL]},
        }
    }

# Nginx (producción) termina TLS y reenvía X-Forwarded-Proto.
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# ── Logging ──────────────────────────────────────────────────────────────────
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "simple": {"format": "[{asctime}] {levelname} {name}: {message}", "style": "{"},
    },
    "handlers": {
        "console": {"class": "logging.StreamHandler", "formatter": "simple"},
    },
    "root": {"handlers": ["console"], "level": "INFO"},
}
