from django.utils import timezone
from rest_framework import serializers

from .models import Noticia, Evento
from usuarios.models import Usuario


class UsuarioBasicoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Usuario
        fields = ['ci', 'username', 'first_name', 'last_name']


class NoticiaSerializer(serializers.ModelSerializer):
    autor_detalle = UsuarioBasicoSerializer(source='autor', read_only=True)

    # Lo declaramos explícitamente para poder validar tamaño y tipo.
    # required=False porque en edición puede no enviarse una nueva imagen.
    imagen = serializers.ImageField(required=False)

    class Meta:
        model = Noticia
        fields = ['id', 'titulo', 'imagen', 'contenido', 'fecha', 'autor', 'autor_detalle']

        # El autor se asigna en la vista con perform_create.
        # read_only evita que un cliente envíe otro autor en el JSON.
        extra_kwargs = {
            'autor': {'read_only': True},
        }

    def validate_titulo(self, value):
        value = value.strip()
        if len(value) < 5:
            raise serializers.ValidationError(
                "El título debe tener al menos 5 caracteres."
            )
        return value

    def validate_contenido(self, value):
        value = value.strip()
        if len(value) < 20:
            raise serializers.ValidationError(
                "El contenido debe tener al menos 20 caracteres."
            )
        return value

    def validate_fecha(self, value):
        if value > timezone.now().date():
            raise serializers.ValidationError(
                "La fecha de la noticia no puede ser futura."
            )
        return value

    def validate_imagen(self, value):
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError(
                "La imagen no puede superar los 5 MB."
            )
        if not value.content_type.startswith('image/'):
            raise serializers.ValidationError(
                "El archivo debe ser una imagen válida."
            )
        return value

    # Se aplica solo cuando se está creando la noticia
    def validate(self, attrs):
        # Al crear, la imagen es obligatoria.
        if self.instance is None and not attrs.get('imagen'):
            raise serializers.ValidationError(
                {'imagen': 'La imagen es obligatoria al crear una noticia.'}
            )
        return attrs


class EventoSerializer(serializers.ModelSerializer):
    encargado_detalle = UsuarioBasicoSerializer(source='encargado', read_only=True)

    class Meta:
        model = Evento
        fields = ['id', 'titulo', 'fecha_evento', 'objetivo', 'lugar', 'encargado', 'encargado_detalle']
        read_only_fields = ['id', 'encargado']

        extra_kwargs = {
            'encargado': {'read_only': True},
        }

    def validate_titulo(self, value):
        value = value.strip()
        if len(value) < 5:
            raise serializers.ValidationError(
                "El título debe tener al menos 5 caracteres."
            )
        return value

    def validate_fecha_evento(self, value):
        if value < timezone.now().date():
            raise serializers.ValidationError(
                "La fecha del evento no puede ser pasada."
            )
        return value

    def validate_lugar(self, value):
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError(
                "El lugar debe tener al menos 3 caracteres."
            )
        return value

    def validate_objetivo(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError(
                "El objetivo debe tener al menos 10 caracteres."
            )
        return value