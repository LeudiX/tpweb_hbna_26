"""Serializers de la app noticias."""
from rest_framework import serializers

from usuarios.models import Usuario

from .models import Evento, Noticia


class UsuarioBasicoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Usuario
        fields = ["id", "username", "first_name", "last_name"]

class NoticiaSerializer(serializers.ModelSerializer):
    """Convierte una noticia a JSON y valida los datos recibidos."""
    autor_detalle = UsuarioBasicoSerializer(source="autor", read_only=True)

    class Meta:
        model = Noticia
        fields = ["id", "titulo", "imagen", "contenido", "fecha", "autor", "autor_detalle"]

        """Para que el campp autor no sea requerido y 
        si el usuario que hace la noticia no ingresa valor, 
        lo ponga a él auto"""
        extra_kwargs = {"autor": {"required": False}}


class EventoSerializer(serializers.ModelSerializer):
    """Convierte un evento a JSON y valida los datos recibidos."""
    encargado_detalle = UsuarioBasicoSerializer(source="encargado", read_only=True)

    class Meta:
        model = Evento
        fields = [
            "id",
            "titulo",
            "fecha_evento",
            "objetivo",
            "lugar",
            "encargado",
            "encargado_detalle",
        ]
        extra_kwargs = {"encargado": {"required": False}}
