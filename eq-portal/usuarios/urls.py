from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import UsuarioViewSet

# Creamos un router para la API unificada de usuarios, lo que nos permite generar automáticamente las rutas CRUD.
router = DefaultRouter()

# Registramos la vista unificada de usuarios, que incluye administradores y editores.
router.register(r'usuarios', UsuarioViewSet)

# Definimos las rutas de la API unificada de usuarios.
urlpatterns = [
    path('', include(router.urls)),
]