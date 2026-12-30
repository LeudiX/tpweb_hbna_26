"""
Configuración de Django para las pruebas automáticas (pytest).

Se importa toda la configuración real del proyecto y solo se sustituyen
los valores que no deben usarse durante las pruebas:
- Base de datos SQLite en memoria: evita crear/conectar a la base PostgreSQL
  local o de producción y protege los datos reales.
- Hasher rápido de contraseñas: acelera las pruebas sin cambiar la lógica.
"""

# Importar todos los ajustes del settings principal
from .settings import *  # noqa: F401,F403

# Base de datos aislada en memoria para cada ejecución de pytest.
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

# En pruebas no necesitamos el hash lento de Django; la lógica de validación
# de contraseñas (mayúscula, número, carácter especial, longitud) no cambia.
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]

# En pruebas el cliente de Django usa el host "testserver".
ALLOWED_HOSTS = ["*"]
