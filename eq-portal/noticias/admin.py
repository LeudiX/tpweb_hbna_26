"""Configuración del panel de administración de noticias."""
from django.contrib import admin

from .models import Evento, Noticia

# Registrar los modelos en el admin para poder gestionarlos desde la interfaz de administración
admin.site.register(Noticia)
admin.site.register(Evento)
