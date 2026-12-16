from rest_framework import viewsets, permissions, status
from .models import Noticia, Evento
from .serializers import NoticiaSerializer, EventoSerializer
from usuarios.permissions import IsAdminOEditor
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models.deletion import ProtectedError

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
    