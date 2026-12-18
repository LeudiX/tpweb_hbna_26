from pathlib import Path
import os
import dj_database_url
from dotenv import load_dotenv

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# Cargar variables de entorno (para local) desde la carpeta raíz al archivo .env
load_dotenv(os.path.join(BASE_DIR, '.env'))

# SECURITY WARNING: keep the secret key used in production secret!
# En Vercel, esto se leerá de las Environment Variables
SECRET_KEY = os.getenv('SECRET_KEY', 'django-insecure-3fm%%w8758o%$**xz8fobm#ch9w&6&pshqtk*pk%0k+w+8)7d)')

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = True
# os.getenv('DEBUG', 'False') == 'True'

# ALLOWED_HOSTS configurado dinámicamente:
# Lee desde variable de entorno o usa fallback con subdominios de Vercel y localhost
raw_hosts = os.getenv("ALLOWED_HOSTS", "")
ALLOWED_HOSTS = [
    host.strip()
    for host in raw_hosts.split(",")
    if host.strip()
] or [
    ".vercel.app",
    "localhost",
    "127.0.0.1",
]

CSRF_TRUSTED_ORIGINS = ['https://*.vercel.app', 'https://fti-hvr5q14v3-jmugarte04-4427s-projects.vercel.app']

CORS_ALLOW_METHODS = [
    "DELETE",
    "GET",
    "OPTIONS",
    "PATCH",
    "POST",
    "PUT",
]

# Application definition
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework', 
    'usuarios',
    'noticias',
    'stats',
    'institucional',
    'drf_spectacular',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware', # WhiteNoise para archivos estáticos
    'corsheaders.middleware.CorsMiddleware', 
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'backend_portal.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'backend_portal.wsgi.application'

# Database - Configuración para Supabase / Local
# Toma la variable de entorno con nombre DATABASE_URL
DATABASE_URL = os.getenv('DATABASE_URL')

# Si DATABASE_URL es la que está configurada aplicamos la lógica esta
if DATABASE_URL:
    # Producción / Supabase / cuando DATABASE_URL está definida
    DATABASES = {
        'default': dj_database_url.config(
            default=DATABASE_URL,
            conn_max_age=0,
            ssl_require=True
        )
    }
else:
    # Desarrollo local con PostgreSQL (cuando DATABASE_URL está comentada)
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': os.getenv('DB_NAME', 'portal_fti_db'),
            'USER': os.getenv('DB_USER', 'jmugarte'),
            'PASSWORD': os.getenv('DB_PASSWORD', ''),
            'HOST': os.getenv('DB_HOST', 'localhost'),
            'PORT': os.getenv('DB_PORT', '5432'),
        }
    }

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Internationalization
LANGUAGE_CODE = 'es'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
STATIC_URL = '/static/'
STATIC_ROOT = os.path.join(BASE_DIR, 'staticfiles')

STATICFILES_DIRS = [
    os.path.join(BASE_DIR, 'static'),
]

# Configuración de WhiteNoise para producción (Django 4.2+)
STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}

# Email (Usando consola para evitar bloqueos en producción por ahora)
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'

# CORS (Permitir localhost y cualquier dominio de Vercel)
CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https://.*\.vercel\.app$",
]

# Usuario personalizado, es decir, que no se usa el modelo por defecto de Django, sino uno propio definido en la app 'usuarios'.
AUTH_USER_MODEL = 'usuarios.Usuario'

# Configuración de la API REST Framework
# REST Framework con Simple JWT para los tokens de autenticación, los permisos con IsAuthenticated y la paginación de resultados con PageNumberPagination 6.
REST_FRAMEWORK = {

    # Config de Rest para el TOKEN
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],

    # Config de Rest para los permisos que se deben tener para acceder a la API
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],

    # Config de Rest para la paginación
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 6,  

    # Config de rest para drf-spectacular
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
}

# Configuraciones para dfr-spectacular
SPECTACULAR_SETTINGS = {
    "TITLE": "Portal FTI API",
    "DESCRIPTION": "Documentación de la API del Portal Web de la Facultad de Tecnologías Interactivas de la Universidad de las Ciencias Informáticas.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    # Evita warnings de operaciones duplicadas si tienes varios serializers
    "COMPONENT_SPLIT_REQUEST": True,
}

# JWT
from datetime import timedelta
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60), # Token de acceso válido por 60 minutos
    'REFRESH_TOKEN_LIFETIME': timedelta(days=1), # Token de refresco válido por 1 día
    'ROTATE_REFRESH_TOKENS': False, # No rotar tokens de refresco
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': False, 
    'USER_ID_FIELD': 'id',
    'USER_ID_CLAIM': 'user_id',    
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'VERIFYING_KEY': None,
    'AUDIENCE': None,
    'ISSUER': None,
    'JWK_URL': None,
    'LEEWAY': 0,
    'AUTH_HEADER_TYPES': ('Bearer',), # Tipos de encabezado de autenticación permitidos Bearer
    'AUTH_HEADER_NAME': 'HTTP_AUTHORIZATION',
    'USER_AUTHENTICATION_RULE': 'rest_framework_simplejwt.authentication.default_user_authentication_rule',
}

# Archivos multimedia (Para desarrollo local)
MEDIA_URL = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media') # Desde el directorio raíz del proyecto, se crea la carpeta 'media' para almacenar los archivos subidos por los usuarios.

SESSION_COOKIE_SAMESITE = 'None'
CSRF_COOKIE_SAMESITE = 'None'
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

