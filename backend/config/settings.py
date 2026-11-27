import os
import sys
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent

try:
    from dotenv import load_dotenv

    load_dotenv(BASE_DIR / ".env")
except ImportError:  # pragma: no cover
    pass

# Production par défaut : DEBUG éteint, sauf DJANGO_DEBUG=1 (développement local).
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
TESTING = "test" in sys.argv  # `manage.py test` n'exige ni clé secrète ni hôtes

if DEBUG or TESTING:
    SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "dev-only-not-a-secret")
    ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,testserver").split(",")
else:
    SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "")
    ALLOWED_HOSTS = [h.strip() for h in os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",") if h.strip()]
    if not SECRET_KEY:
        raise ImproperlyConfigured(
            "DJANGO_SECRET_KEY est obligatoire quand DJANGO_DEBUG n'est pas à 1."
        )
    if SECRET_KEY in {"dev-only-not-a-secret", "change-me"}:
        raise ImproperlyConfigured("DJANGO_SECRET_KEY est une valeur d'exemple : génère une vraie clé.")
    if not ALLOWED_HOSTS:
        raise ImproperlyConfigured(
            "DJANGO_ALLOWED_HOSTS est obligatoire quand DJANGO_DEBUG n'est pas à 1."
        )

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "rest_framework",
    "films",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.middleware.common.CommonMiddleware",
]

# Frontend construit (copié dans l'image Docker) servi par whitenoise.
FRONTEND_DIST = Path(os.environ.get("FRONTEND_DIST", BASE_DIR / "frontend_dist"))
if FRONTEND_DIST.is_dir():
    WHITENOISE_ROOT = FRONTEND_DIST
    WHITENOISE_INDEX_FILE = True

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

# Pas de base : rien d'utilisateur n'est stocké côté serveur.
DATABASES = {}

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "DEFAULT_PERMISSION_CLASSES": [],
    "UNAUTHENTICATED_USER": None,
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": [
        "rest_framework.parsers.JSONParser",
        "rest_framework.parsers.MultiPartParser",
    ],
}

# Secret TMDB : variable d'environnement uniquement.
TMDB_TOKEN = os.environ.get("TMDB_TOKEN", "")

# Limitation des imports par adresse (0 = illimité). TRUST_PROXY=1 uniquement derrière un proxy de
# confiance : l'adresse est alors lue dans X-Forwarded-For, sinon elle pourrait être falsifiée.
RATE_IMPORT = int(os.environ.get("RATE_IMPORT", "10"))
RATE_IMPORT_WINDOW = int(os.environ.get("RATE_IMPORT_WINDOW", "600"))
TRUST_PROXY = os.environ.get("TRUST_PROXY", "0") == "1"

# Cache de réponses externes (TMDB, pages Letterboxd) uniquement, durée courte.
POSTER_CACHE_SECONDS = 24 * 3600
LETTERBOXD_CACHE_SECONDS = 10 * 60

REDIS_URL = os.environ.get("REDIS_URL", "")
if REDIS_URL:
    CACHES = {
        "default": {
            "BACKEND": "django_redis.cache.RedisCache",
            "LOCATION": REDIS_URL,
            "OPTIONS": {
                "CLIENT_CLASS": "django_redis.client.DefaultClient",
                "IGNORE_EXCEPTIONS": True,  # serveur utilisable sans Redis
            },
        }
    }
else:
    CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}

DJANGO_REDIS_IGNORE_EXCEPTIONS = True
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
