from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models.deletion import ProtectedError

# .directorio significa de la carpeta actual
from .models import Administrador, Editor
from .serializers import AdministradorSerializer, EditorSerializer
from .permissions import IsAdministrador, IsAdminOEditor

# views here.
class AdministradorViewSet(viewsets.ModelViewSet):

    #View que muestra todos los datos de los administradores, es decir la query que se ejecuta para devolver info
    queryset = Administrador.objects.all()

    # Le dice que serializer estaremos usando
    serializer_class = AdministradorSerializer

    # Le decimos a Djanog que para poder acceder a la info debe tener un token, es decir que estén en el sistema y con los privilegios
    permission_classes = [IsAdministrador] # para poder acceder a la clase se necesita el permiso de IsAdministrador, es decir que el usuario debe ser un administrador para poder acceder a la info de los administradores.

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
    
class EditorViewSet(viewsets.ModelViewSet):
    queryset = Editor.objects.all()
    serializer_class = EditorSerializer
    permission_classes = [IsAdminOEditor] 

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