from rest_framework import serializers

# Modulo de expresiones regulares en Django
import re

from django.db import connection, transaction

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
        allow_blank=True, # Permite que la contraseña esté en blanco para la edición, pero no para la creación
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
        # Para saber si el nombre de usuario existe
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
        
        # Si hay algún usuario que tiene el ci lo guardamos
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
        if not value:  # vacío o None => no se cambia la contraseña
            return value
        return validar_password(value)
    
    # Validación a nivel de objeto: la contraseña solo es obligatoria al crear.
    # La unicidad global de username, email y CI ya se valida en los métodos
    # validate_username, validate_email y validate_ci de este mismo mixin.
    def validate(self, attrs):
        if self.instance is None and not attrs.get('password'):
            raise serializers.ValidationError({
                'password': 'La contraseña es obligatoria al crear el usuario.'
            })
        return attrs

    # Validaciones para la actualización
    @transaction.atomic
    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        rol = validated_data.pop('rol', None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if password:
            instance.set_password(password)

        instance.save()

        # Si se indicó un rol, se cambia la tabla hija correspondiente
        # (Administrador o Editor) manteniendo el mismo usuario base.
        if rol:
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT EXISTS (SELECT 1 FROM usuarios_administrador WHERE usuario_ptr_id = %s)",
                    [instance.pk],
                )
                es_admin = cursor.fetchone()[0]
                cursor.execute(
                    "SELECT EXISTS (SELECT 1 FROM usuarios_editor WHERE usuario_ptr_id = %s)",
                    [instance.pk],
                )
                es_editor = cursor.fetchone()[0]

                if (rol == 'admin' and not es_admin) or (rol == 'editor' and not es_editor):
                    cursor.execute(
                        "DELETE FROM usuarios_administrador WHERE usuario_ptr_id = %s",
                        [instance.pk],
                    )
                    cursor.execute(
                        "DELETE FROM usuarios_editor WHERE usuario_ptr_id = %s",
                        [instance.pk],
                    )
                    tabla = 'usuarios_administrador' if rol == 'admin' else 'usuarios_editor'
                    cursor.execute(
                        f"INSERT INTO {tabla} (usuario_ptr_id) VALUES (%s)",
                        [instance.pk],
                    )

            instance.is_staff = True
            instance.is_superuser = (rol == 'admin')
            instance.save(update_fields=['is_staff', 'is_superuser'])

        return instance

class AdministradorSerializer(UsuarioValidationMixin, serializers.ModelSerializer):

    # Definimos a que modelo hace referencia y los campos que debe mostrarse en el JSON
    class Meta:
        model = Administrador
        fields = ['id', 'username', 'email', 'ci', 'password']
        read_only_fields = ['id']
        extra_kwargs = {
            'password': {'write_only': True, 'required': False, 'allow_blank': True},
        }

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
        fields = ['id', 'username', 'email', 'ci', 'password']
        read_only_fields = ['id']
        extra_kwargs = {
            'password': {'write_only': True, 'required': False, 'allow_blank': True},
        }

    def create(self, validated_data):
        password = validated_data.pop('password')
        editor = Editor(**validated_data)
        editor.set_password(password)
        
        # El editor sí necesita ser staff pero no superusuario, él modifica algunas cosas.
        editor.is_staff = True
        editor.is_superuser = False
        
        editor.save()
        return editor

# Serializador para el alta unificada: recibe el rol y crea un Administrador o un Editor.
class UsuarioCreateSerializer(UsuarioValidationMixin, serializers.ModelSerializer):
    rol = serializers.ChoiceField(
        choices=[('admin', 'Administrador'), ('editor', 'Editor')],
        required=True,
        help_text="Rol del usuario: admin o editor.",
    )

    class Meta:
        model = Usuario
        fields = ['username', 'email', 'ci', 'password', 'rol']
        read_only_fields = ['id']
        extra_kwargs = {
            'password': {'write_only': True, 'required': False, 'allow_blank': True},
        }

    def create(self, validated_data):
        # Separamos el rol y la contraseña para crear el modelo correspondiente.
        rol = validated_data.pop('rol')
        password = validated_data.pop('password')

        modelo = Administrador if rol == 'admin' else Editor
        usuario = modelo(**validated_data)

        # Encriptamos la contraseña y aplicamos los permisos según el rol.
        usuario.set_password(password)
        usuario.is_staff = True
        usuario.is_superuser = (rol == 'admin')

        usuario.save()
        return usuario

# Serializador para listar y editar usuarios. El rol se devuelve como salida
# y también se acepta como entrada para permitir cambiar el rol en la edición.
class UsuarioSerializer(UsuarioValidationMixin, serializers.ModelSerializer):
    rol = serializers.ChoiceField(
        choices=[('admin', 'Administrador'), ('editor', 'Editor')],
        required=False,
    )

    class Meta:
        model = Usuario
        fields = ['id', 'username', 'email', 'ci', 'password', 'rol']
        read_only_fields = ['id']
        extra_kwargs = {
            'password': {'write_only': True, 'required': False, 'allow_blank': True},
        }

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # El queryset unificado puede traer Usuario, Administrador o Editor.
        if isinstance(instance, Administrador) or hasattr(instance, 'administrador'):
            data['rol'] = 'admin'
        elif isinstance(instance, Editor) or hasattr(instance, 'editor'):
            data['rol'] = 'editor'
        else:
            data['rol'] = None
        return data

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