from rest_framework import serializers

# Modulo de expresiones regulares en Django
import re

from .models import Administrador, Editor, Usuario
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

# Validador de contraseña con expresiones regulares
def validar_password(value):
    if not re.search(r'[A-Z]', value):
        raise serializers.ValidationError(
            "La contraseña debe contener al menos una letra mayúscula."
        )
    if not re.search(r'[0-9]', value):
        raise serializers.ValidationError(
            "La contraseña debe contener al menos un número."
        )
    if not re.search(r'[^A-Za-z0-9]', value):
        raise serializers.ValidationError(
            "La contraseña debe contener al menos un carácter especial."
        )
    if len(value) < 8:
        raise serializers.ValidationError(
            "La contraseña debe tener al menos 8 caracteres."
        )
    return value

# Mixin con las validaciones 
class UsuarioValidationMixin:
    # Declaramos los campos explícitamente para controlar su obligatoriedad
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    ci = serializers.CharField(max_length=11)
    password = serializers.CharField(
        write_only=True,
        required=False,  # En edición puede no enviarse; en creación lo exigimos en validate()
        style={'input_type': 'password'}
    )

    # Validaciones para el campo username
    def validate_username(self, value):
        value = value.strip()
        if len(value) < 4 or len(value) > 150:
            raise serializers.ValidationError(
                "El usuario debe tener entre 4 y 150 caracteres."
            )
        if not re.match(r'^[\w.@+-]+$', value):
            raise serializers.ValidationError(
                "El usuario solo puede contener letras, números y @/./+/-/_."
            )
        # Unicidad global en la tabla Usuario (afecta a Admin y Editor)
        qs = Usuario.objects.filter(username__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                "Ya existe un usuario con ese nombre de usuario."
            )
        return value
    
    # Validaciones para el campo CI
    def validate_ci(self, value):
        value = value.strip()
        if not re.fullmatch(r'\d{11}', value):
            raise serializers.ValidationError(
                "El CI debe tener exactamente 11 dígitos numéricos."
            )
        # El CI es llave primaria: no debe cambiarse en una edición
        if self.instance and value != self.instance.ci:
            raise serializers.ValidationError(
                "El CI es la llave primaria y no se puede modificar."
            )
        qs = Usuario.objects.filter(ci=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                "Ya existe un usuario con ese CI."
            )
        return value

    # Validaciones para el campo email
    def validate_email(self, value):
        value = value.strip().lower()
        qs = Usuario.objects.filter(email__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                "Ya existe un usuario con ese correo electrónico."
            )
        return value

    # Validaciones para el campo password que usa la función creada
    def validate_password(self, value):
        return validar_password(value)
    
    # Validaciones para que la contraseña se obligatoria solo para cuando se el método de creación
    def validate(self, attrs):
        # Al crear, la contraseña es obligatoria
        if self.instance is None and not attrs.get('password'):
            raise serializers.ValidationError(
                {'password': 'La contraseña es obligatoria al crear el usuario.'}
            )
        return attrs

    # Validaciones para la actualización
    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)

        # Recorre los valores actualizados y los guarda en la instancia, sin modificar el ci
        for attr, value in validated_data.items():
            # No permitimos modificar la PK desde el serializer
            if attr != 'ci':
                setattr(instance, attr, value)
        
        # Si la contraseña está siendo actualizada, lo guardamos también en la instancia
        if password:
            instance.set_password(password)
        
        # Guardamos la instancia y la retornamos
        instance.save()
        return instance

class AdministradorSerializer(UsuarioValidationMixin, serializers.ModelSerializer):

    # Definimos a que modelo hace referencia y los campos que debe mostrarse en el JSON
    class Meta:
        model = Administrador
        fields = ['username', 'email', 'ci', 'password']

    # Para guardar cualquier registro con .save(), el la data pasa primero por este método, para luego ir salvar en el modelo
    # Función para crear un nuevo administrador, encriptando la contraseña y guardando la info en la BD
    def create(self, validated_data):
        # Extraemos la contraseña de los datos validados, o sea, de los datos que ya pasaron las validaciones de Django, para que la encripte
        password = validated_data.pop('password')
        
        # Creamos la instancia del administrador con la data recibida que ya es validada por Django auto
        admin = Administrador(**validated_data)
        
        # Encriptamos la contraseña en un hash seguro y la guardamos en el objeto admin
        admin.set_password(password)
        
        # Le damos permisos de staff y superusuario para que pueda entrar al panel /admin
        admin.is_staff = True
        admin.is_superuser = True 
        
        # Guardamos la info en a la BD
        admin.save()
        return admin

class EditorSerializer(UsuarioValidationMixin, serializers.ModelSerializer):

    class Meta:
        model = Editor
        fields = ['username', 'email', 'ci', 'password']

    def create(self, validated_data):
        password = validated_data.pop('password')
        editor = Editor(**validated_data)
        editor.set_password(password)
        
        # El editor sí necesita ser staff pero no superusuario, él modifica algunas cosas.
        editor.is_staff = True
        editor.is_superuser = False
        
        editor.save()
        return editor

# Clase para personalizar el token JWT y agregar información adicional como el rol del usuario (administrador o editor) al token.
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        
        # Agregamos el username al token
        token['username'] = user.username
        
        # Verificamos si es administrador o editor
        if hasattr(user, 'administrador'): # si el usuario tiene la propiedad administrador, es decir, si es un administrador
            token['rol'] = 'admin'
        elif hasattr(user, 'editor'):
            token['rol'] = 'editor'
        else:
            token['rol'] = 'desconocido'

        return token