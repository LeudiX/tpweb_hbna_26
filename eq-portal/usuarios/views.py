from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models.deletion import ProtectedError

# Para especificaciones de drf-spectacular
from drf_spectacular.utils import extend_schema, extend_schema_view

# .directorio significa de la carpeta actual
from .models import Administrador, Editor, Usuario
from .serializers import (
    AdministradorSerializer,
    EditorSerializer,
    UsuarioCreateSerializer,
    UsuarioSerializer,
)
from .permissions import IsAdministrador


@extend_schema_view(
    list=extend_schema(
        summary="Listar administradores",
        description="Devuelve la lista paginada de todos los administradores.",
        tags=["Usuarios - Administradores"],
    ),
    retrieve=extend_schema(
        summary="Obtener administrador por ID",
        tags=["Usuarios - Administradores"],
    ),
    create=extend_schema(
        summary="Crear administrador",
        description="Registra un nuevo administrador con permisos de staff y superusuario.",
        tags=["Usuarios - Administradores"],
    ),
    update=extend_schema(
        summary="Actualizar administrador (completo)",
        tags=["Usuarios - Administradores"],
    ),
    partial_update=extend_schema(
        summary="Actualizar administrador (parcial)",
        description="Modifica solo los campos enviados. La contraseña es opcional.",
        tags=["Usuarios - Administradores"],
    ),
    destroy=extend_schema(
        summary="Eliminar administrador",
        tags=["Usuarios - Administradores"],
    ),
)

# views here.
class AdministradorViewSet(viewsets.ModelViewSet):

    #View que muestra todos los datos de los administradores, es decir la query que se ejecuta para devolver info
    queryset = Administrador.objects.all()

    # Le dice que serializer estaremos usando
    serializer_class = AdministradorSerializer

    # Le decimos a Djanog que para poder acceder a la info debe tener un token, es decir que estén en el sistema y con los privilegios
    permission_classes = [IsAdministrador] # para poder acceder a la clase se necesita el permiso de IsAdministrador, es decir que el usuario debe ser un administrador para poder acceder a la info de los administradores.

    @extend_schema(
        summary="Eliminar administradores en masa",
        description="Recibe una lista de IDs en `ids` y elimina los administradores correspondientes.",
        tags=["Usuarios - Administradores"],
        request={
            "application/json": {
                "type": "object",
                "properties": {
                    "ids": {
                        "type": "array",
                        "items": {"type": "integer"},
                    }
                },
                "required": ["ids"],
            }
        },
        responses={200: {"description": "Cantidad de administradores eliminados."}},
    )

    # Nuevo endpoint para la eliminación en conjunto
    @action(detail=False, methods=["post"], url_path="bulk-delete")
    def bulk_delete(self, request):
        
        ids = request.data.get("ids", [])

        if not ids:

            # Si no se envían los ids se muestra un mensaje de error y el status code es 400
            return Response(
                {"detail": "No se enviaron ids."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Si el id actual se encuentra en los ids enviados, lo guardamos
        qs = self.get_queryset().filter(id__in=ids)

        # Conteo de todos los usuarios que vamos a eliminar
        count = qs.count()

        # Borramos al registro actual
        try:
            qs.delete()
        
        # Si el usuario tiene datos relacionados como noticias o eventos, no lo eliminamos y mostramos este error
        except ProtectedError:
            return Response(
                {"detail": "No se pueden eliminar algunos usuarios porque tienen datos relacionados."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # La response si todo va bien muestra la cantidad de usuarios eliminados y el status code será 200
        return Response({"deleted": count}, status=status.HTTP_200_OK)

@extend_schema_view(
    list=extend_schema(
        summary="Listar editores",
        description="Devuelve la lista paginada de todos los editores.",
        tags=["Usuarios - Editores"],
    ),
    retrieve=extend_schema(
        summary="Obtener editor por ID",
        tags=["Usuarios - Editores"],
    ),
    create=extend_schema(
        summary="Crear editor",
        description="Registra un nuevo editor con permisos de staff (sin superusuario).",
        tags=["Usuarios - Editores"],
    ),
    update=extend_schema(
        summary="Actualizar editor (completo)",
        tags=["Usuarios - Editores"],
    ),
    partial_update=extend_schema(
        summary="Actualizar editor (parcial)",
        description="Modifica solo los campos enviados. La contraseña es opcional.",
        tags=["Usuarios - Editores"],
    ),
    destroy=extend_schema(
        summary="Eliminar editor",
        tags=["Usuarios - Editores"],
    ),
)

class EditorViewSet(viewsets.ModelViewSet):
    queryset = Editor.objects.all()
    serializer_class = EditorSerializer
    permission_classes = [IsAdministrador] 

    @extend_schema(
        summary="Eliminar editores en masa",
        description="Recibe una lista de IDs en `ids` y elimina los editores correspondientes.",
        tags=["Usuarios - Editores"],
        request={
            "application/json": {
                "type": "object",
                "properties": {
                    "ids": {
                        "type": "array",
                        "items": {"type": "integer"},
                    }
                },
                "required": ["ids"],
            }
        },
        responses={200: {"description": "Cantidad de editores eliminados."}},
    )

    @action(detail=False, methods=["post"], url_path="bulk-delete")
    def bulk_delete(self, request):
        ids = request.data.get("ids", [])
        if not ids:
            return Response(
                {"detail": "No se enviaron ids."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        qs = self.get_queryset().filter(id__in=ids)
        count = qs.count()

        try:
            qs.delete()
        except ProtectedError:
            return Response(
                {"detail": "No se pueden eliminar algunos usuarios porque tienen datos relacionados."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({"deleted": count}, status=status.HTTP_200_OK)

# API unificada de usuarios: permite listar, crear, editar y eliminar admins y editores.
# Solo los administradores pueden acceder a esta API.
class UsuarioViewSet(viewsets.ModelViewSet):
    queryset = Usuario.objects.all()
    permission_classes = [IsAdministrador]

    def get_queryset(self):
        # El queryset se basa en Usuario para que el borrado también elimine el registro hijo.
        qs = Usuario.objects.all().order_by('id')

        rol = self.request.query_params.get('rol')
        if rol == 'admin':
            qs = qs.filter(pk__in=Administrador.objects.values('pk'))
        elif rol == 'editor':
            qs = qs.filter(pk__in=Editor.objects.values('pk'))

        return qs

    def get_serializer_class(self):
        # El alta necesita el campo rol; el listado/edición usa el serializador unificado.
        if self.action == 'create':
            return UsuarioCreateSerializer
        return UsuarioSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        usuario = serializer.save()
        datos = UsuarioSerializer(usuario, context=self.get_serializer_context()).data

        # Devolvemos la representación unificada con el rol incluido.
        return Response(datos, status=status.HTTP_201_CREATED)

    @extend_schema(
        summary="Eliminar usuarios en masa",
        description="Recibe una lista de IDs en `ids` y elimina los usuarios correspondientes.",
        tags=["Usuarios"],
        request={
            "application/json": {
                "type": "object",
                "properties": {
                    "ids": {
                        "type": "array",
                        "items": {"type": "integer"},
                    }
                },
                "required": ["ids"],
            }
        },
        responses={200: {"description": "Cantidad de usuarios eliminados."}},
    )
    @action(detail=False, methods=["post"], url_path="bulk-delete")
    def bulk_delete(self, request):
        ids = request.data.get("ids", [])

        if not ids:
            return Response(
                {"detail": "No se enviaron ids."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        qs = Usuario.objects.filter(id__in=ids)
        count = qs.count()

        try:
            qs.delete()
        except ProtectedError:
            return Response(
                {"detail": "No se pueden eliminar algunos usuarios porque tienen datos relacionados."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({"deleted": count}, status=status.HTTP_200_OK)
