"""Zero-database Django configuration for TypeFoundry — Font Design Studio."""
import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
WORKSPACE_ROOT = BASE_DIR.parent
PROJECTS_ROOT = WORKSPACE_ROOT / "TypeFoundryProjects"

SECRET_KEY = os.environ.get("TYPEFOUNDRY_SECRET_KEY") or secrets.token_urlsafe(48)
DEBUG = os.environ.get("TYPEFOUNDRY_DEBUG", "false").lower() == "true"
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "0.0.0.0"]

# STRICTLY ZERO DATABASE — No ORM, no migrations, no admin, no DB sessions.
DATABASES = {}

INSTALLED_APPS = [
    "django.contrib.staticfiles",
    "studio",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "typefoundry.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [WORKSPACE_ROOT / "dist"],
        "APP_DIRS": True,
        "OPTIONS": {"context_processors": []},
    }
]

STATIC_URL = "/assets/"
STATICFILES_DIRS = [WORKSPACE_ROOT / "dist" / "assets"] if (WORKSPACE_ROOT / "dist" / "assets").exists() else []
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = False
USE_TZ = True
