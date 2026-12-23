from rest_framework import viewsets, permissions, status
from .models import Noticia, Evento
from .serializers import NoticiaSerializer, EventoSerializer
from usuarios.permissions import IsAdminOEditor
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models.deletion import ProtectedError

from drf_spectacular.utils import extend_schema, extend_schema_view

@extend_schema_view(
    list=extend_schema(
        summary="Listar noticias",
        description="Devuelve la lista paginada de noticias publicadas.",
        tags=["Noticias"],
    ),
    retrieve=extend_schema(
        summary="Obtener noticia por ID",
        tags=["Noticias"],
    ),
    create=extend_schema(
        summary="Crear noticia",
        description="Publica una nueva noticia. Requiere título, contenido, fecha e imagen.",
        tags=["Noticias"],
    ),
    update=extend_schema(
        summary="Actualizar noticia (completo)",
        tags=["Noticias"],
    ),
    partial_update=extend_schema(
        summary="Actualizar noticia (parcial)",
        description="Modifica solo los campos enviados. La imagen es opcional.",
        tags=["Noticias"],
    ),
    destroy=extend_schema(
        summary="Eliminar noticia",
        tags=["Noticias"],
    ),
)

class NoticiaViewSet(viewsets.ModelViewSet):
    queryset = Noticia.objects.all()
    serializer_class = NoticiaSerializer

    def get_permissions(self):
        # Si es una petición de lectura (GET), permitir a cualquiera
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        # Si es para crear, editar o borrar, debe ser Admin o Editor
        return [IsAdminOEditor()]

    def perform_create(self, serializer):
        # Asignamos automáticamente al usuario que está haciendo la petición como autor de la noticia
        serializer.save(autor=self.request.user)

    @extend_schema(
        summary="Eliminar noticias en masa",
        description="Recibe una lista de IDs en `ids` y elimina las noticias correspondientes.",
        tags=["Noticias"],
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
        responses={200: {"description": "Cantidad de noticias eliminadas."}},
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
                {"detail": "No se pueden eliminar algunas noticias porque tienen datos relacionados."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({"deleted": count}, status=status.HTTP_200_OK)

@extend_schema_view(
    list=extend_schema(
        summary="Listar eventos",
        description="Devuelve la lista paginada de eventos.",
        tags=["Eventos"],
    ),
    retrieve=extend_schema(
        summary="Obtener evento por ID",
        tags=["Eventos"],
    ),
    create=extend_schema(
        summary="Crear evento",
        description="Registra un nuevo evento. Requiere título, fecha futura, lugar y objetivo.",
        tags=["Eventos"],
    ),
    update=extend_schema(
        summary="Actualizar evento (completo)",
        tags=["Eventos"],
    ),
    partial_update=extend_schema(
        summary="Actualizar evento (parcial)",
        description="Modifica solo los campos enviados.",
        tags=["Eventos"],
    ),
    destroy=extend_schema(
        summary="Eliminar evento",
        tags=["Eventos"],
    ),
)

class EventoViewSet(viewsets.ModelViewSet):
    queryset = Evento.objects.all()
    serializer_class = EventoSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [IsAdminOEditor()]

    def perform_create(self, serializer):

        # Asignamos automáticamente al usuario que está haciendo la petición como encargado del evento
        serializer.save(encargado=self.request.user)

    @extend_schema(
        summary="Eliminar eventos en masa",
        description="Recibe una lista de IDs en `ids` y elimina los eventos correspondientes.",
        tags=["Eventos"],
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
        responses={200: {"description": "Cantidad de eventos eliminados."}},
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
                {"detail": "No se pueden eliminar algunos eventos porque tienen datos relacionados."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({"deleted": count}, status=status.HTTP_200_OK)
    