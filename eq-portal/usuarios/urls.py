from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AdministradorViewSet, EditorViewSet

# Creamos un router para registrar las vistas de los administradores y editores, lo que nos permite generar automáticamente las rutas para las operaciones CRUD (Create, Read, Update, Delete) en la API.
router = DefaultRouter()

# Registramos las vistas de los administradores y editores en el router, lo que nos permite acceder a sus endpoints a través de las rutas generadas automáticamente.
router.register(r'administradores', AdministradorViewSet)
router.register(r'editores', EditorViewSet)

# Definimos las rutas de la API, incluyendo las rutas generadas automáticamente por el router para los administradores y editores.
urlpatterns = [
    path('', include(router.urls)),
]