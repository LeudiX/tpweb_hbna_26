"""
Pruebas unitarias del módulo `noticias` con la técnica de caja blanca
"camino básico" y pruebas de API con pytest-django + DRF.

Se cubren:
- Modelos Noticia y Evento (clean, save, __str__).
- Serializers NoticiaSerializer y EventoSerializer (todas las ramas de validación).
- Vistas NoticiaViewSet y EventoViewSet (permisos, perform_create y bulk-delete).

Las pruebas usan SQLite en memoria y un MEDIA_ROOT temporal para no tocar
datos reales del proyecto.
"""

from datetime import timedelta
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from PIL import Image
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db.models.query import QuerySet
from django.db.models.deletion import ProtectedError
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from noticias.models import Evento, Noticia
from noticias.serializers import EventoSerializer, NoticiaSerializer
from usuarios.models import Editor


# ---------------------------------------------------------------------------
# Utilidades de prueba
# ---------------------------------------------------------------------------
def crear_editor(username="editor_noticias", ci="01010100001", email="editor_noticias@fti.cu"):
    """Crea un Editor real (Usuario + fila hija Editor)."""
    usuario = Editor.objects.create(
        username=username,
        email=email,
        ci=ci,
        is_staff=True,
        is_superuser=False,
    )
    usuario.set_password("Editor123!")
    usuario.save()
    return usuario


def crear_noticia(autor, titulo="Noticia de prueba", fecha=None, imagen="noticias/test.png"):
    """Crea una noticia válida; por defecto con fecha de hoy."""
    return Noticia.objects.create(
        titulo=titulo,
        imagen=imagen,
        contenido="Contenido de prueba con más de veinte caracteres.",
        fecha=fecha or timezone.now().date(),
        autor=autor,
    )


def crear_evento(encargado, titulo="Evento de prueba", fecha_evento=None):
    """Crea un evento válido; por defecto con fecha futura."""
    return Evento.objects.create(
        titulo=titulo,
        fecha_evento=fecha_evento or (timezone.now().date() + timedelta(days=5)),
        objetivo="Objetivo de prueba con más de diez caracteres.",
        lugar="Aula 1",
        encargado=encargado,
    )


def archivo_png(nombre="imagen.png"):
    """Genera un PNG pequeño válido en memoria para pruebas de subida."""
    buffer = BytesIO()
    Image.new("RGB", (2, 2), "red").save(buffer, format="PNG")
    return SimpleUploadedFile(nombre, buffer.getvalue(), content_type="image/png")


@pytest.fixture
def media_temporal(settings, tmp_path):
    """Redirige MEDIA_ROOT a una carpeta temporal durante la prueba."""
    settings.MEDIA_ROOT = tmp_path
    return tmp_path


# ---------------------------------------------------------------------------
# 1. Modelos Noticia y Evento
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestModelosNoticias:
    def test_noticia_str_devuelve_titulo(self):
        autor = crear_editor()
        noticia = crear_noticia(autor, titulo="Título de noticia")
        assert str(noticia) == "Título de noticia"

    def test_noticia_clean_rechaza_fecha_futura(self):
        # Camino verdadero de clean(): fecha > hoy lanza ValidationError.
        autor = crear_editor()
        noticia = Noticia(
            titulo="Futura",
            imagen="noticias/futura.png",
            contenido="Contenido suficiente para la noticia de prueba.",
            fecha=timezone.now().date() + timedelta(days=1),
            autor=autor,
        )
        with pytest.raises(DjangoValidationError) as error:
            noticia.clean()
        assert "fecha" in error.value.message_dict

    def test_noticia_save_llama_clean_y_guarda_fecha_valida(self):
        # Camino falso de clean(): la fecha no es futura y save guarda.
        autor = crear_editor()
        noticia = crear_noticia(autor, fecha=timezone.now().date())
        assert Noticia.objects.filter(pk=noticia.pk).exists()

    def test_noticia_clean_sin_fecha_no_falla(self):
        # Cubre la rama self.fecha = None en la condición de clean().
        autor = crear_editor()
        noticia = Noticia(
            titulo="Sin fecha",
            imagen="noticias/sin_fecha.png",
            contenido="Contenido suficiente para la noticia de prueba.",
            fecha=None,
            autor=autor,
        )
        noticia.clean()

    def test_noticia_save_rechaza_fecha_futura(self):
        # save() invoca clean(), por lo que tampoco permite guardar fechas futuras.
        autor = crear_editor()
        with pytest.raises(DjangoValidationError):
            crear_noticia(
                autor,
                fecha=timezone.now().date() + timedelta(days=1),
            )

    def test_evento_str_devuelve_titulo(self):
        encargado = crear_editor()
        evento = crear_evento(encargado, titulo="Evento FTI")
        assert str(evento) == "Evento FTI"


# ---------------------------------------------------------------------------
# 2. NoticiaSerializer: cada validador como camino básico
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestNoticiaSerializer:
    def test_validate_titulo_corto_y_valido(self):
        serializer = NoticiaSerializer()
        with pytest.raises(ValidationError) as error:
            serializer.validate_titulo("abc")
        assert "5 caracteres" in str(error.value)
        # Rama válida: además recorta espacios al inicio/final.
        assert serializer.validate_titulo("  Título válido  ") == "Título válido"

    def test_validate_contenido_corto_y_valido(self):
        serializer = NoticiaSerializer()
        with pytest.raises(ValidationError) as error:
            serializer.validate_contenido("contenido corto")
        assert "20 caracteres" in str(error.value)
        assert serializer.validate_contenido("  " + "a" * 25 + "  ") == "a" * 25

    def test_validate_fecha_futura_y_valida(self):
        serializer = NoticiaSerializer()
        hoy = timezone.now().date()
        with pytest.raises(ValidationError) as error:
            serializer.validate_fecha(hoy + timedelta(days=1))
        assert "futura" in str(error.value)
        assert serializer.validate_fecha(hoy) == hoy

    def test_validate_imagen_mayor_a_5_mb(self):
        # Camino 1 de validate_imagen: tamaño mayor a 5 MB.
        archivo = SimpleNamespace(size=5 * 1024 * 1024 + 1, content_type="image/png")
        with pytest.raises(ValidationError) as error:
            NoticiaSerializer().validate_imagen(archivo)
        assert "5 MB" in str(error.value)

    def test_validate_imagen_no_es_imagen(self):
        # Camino 2: content_type que no comienza con image/.
        archivo = SimpleNamespace(size=100, content_type="text/plain")
        with pytest.raises(ValidationError) as error:
            NoticiaSerializer().validate_imagen(archivo)
        assert "imagen válida" in str(error.value)

    def test_validate_imagen_valida(self):
        # Camino 3: tamaño y tipo correctos.
        archivo = SimpleNamespace(size=100, content_type="image/png")
        assert NoticiaSerializer().validate_imagen(archivo) is archivo

    def test_validate_imagen_obligatoria_al_crear(self):
        # validate(): instance None y sin imagen -> error.
        serializer = NoticiaSerializer()
        with pytest.raises(ValidationError) as error:
            serializer.validate({"titulo": "Título válido"})
        assert "imagen" in error.value.detail

    def test_validate_imagen_opcional_al_editar(self):
        # validate(): instance existente no exige imagen.
        autor = crear_editor()
        noticia = crear_noticia(autor)
        serializer = NoticiaSerializer(instance=noticia)
        assert serializer.validate({"titulo": "Nuevo título"}) == {"titulo": "Nuevo título"}

    def test_autor_detalle_en_representacion(self):
        autor = crear_editor()
        noticia = crear_noticia(autor)
        data = NoticiaSerializer(noticia).data
        assert data["autor_detalle"]["username"] == autor.username
        assert data["autor_detalle"]["ci"] == autor.ci


# ---------------------------------------------------------------------------
# 3. EventoSerializer: cada validador como camino básico
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestEventoSerializer:
    def test_validate_titulo_corto_y_valido(self):
        serializer = EventoSerializer()
        with pytest.raises(ValidationError):
            serializer.validate_titulo("abc")
        assert serializer.validate_titulo("  Evento válido  ") == "Evento válido"

    def test_validate_fecha_evento_pasada_y_valida(self):
        serializer = EventoSerializer()
        hoy = timezone.now().date()
        with pytest.raises(ValidationError) as error:
            serializer.validate_fecha_evento(hoy - timedelta(days=1))
        assert "pasada" in str(error.value)
        assert serializer.validate_fecha_evento(hoy) == hoy

    def test_validate_lugar_corto_y_valido(self):
        serializer = EventoSerializer()
        with pytest.raises(ValidationError):
            serializer.validate_lugar("A")
        assert serializer.validate_lugar("  Aula 1  ") == "Aula 1"

    def test_validate_objetivo_corto_y_valido(self):
        serializer = EventoSerializer()
        with pytest.raises(ValidationError):
            serializer.validate_objetivo("corto")
        assert (
            serializer.validate_objetivo("  Objetivo válido para el evento  ")
            == "Objetivo válido para el evento"
        )

    def test_encargado_detalle_en_representacion(self):
        encargado = crear_editor()
        evento = crear_evento(encargado)
        data = EventoSerializer(evento).data
        assert data["encargado_detalle"]["username"] == encargado.username


# ---------------------------------------------------------------------------
# 4. API NoticiaViewSet
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestNoticiaViewSetAPI:
    def setup_method(self):
        self.client = APIClient()
        self.editor = crear_editor()
        self.noticia = crear_noticia(self.editor)

    def test_listar_y_retrieve_son_publicos(self):
        # get_permissions: action list/retrieve -> AllowAny.
        assert self.client.get("/api/noticias/noticias/").status_code == status.HTTP_200_OK
        assert (
            self.client.get(f"/api/noticias/noticias/{self.noticia.id}/").status_code
            == status.HTTP_200_OK
        )

    def test_crear_sin_autenticar_devuelve_401(self):
        # get_permissions: create -> IsAdminOEditor (sin usuario => 401).
        respuesta = self.client.post("/api/noticias/noticias/", {}, format="json")
        assert respuesta.status_code == status.HTTP_401_UNAUTHORIZED

    def test_crear_como_editor_asigna_autor(self, media_temporal):
        # perform_create: guarda la noticia con autor = request.user.
        self.client.force_authenticate(user=self.editor)
        respuesta = self.client.post(
            "/api/noticias/noticias/",
            {
                "titulo": "Noticia creada por API",
                "imagen": archivo_png(),
                "contenido": "Contenido válido con más de veinte caracteres.",
                "fecha": timezone.now().date().isoformat(),
            },
            format="multipart",
        )
        assert respuesta.status_code == status.HTTP_201_CREATED, respuesta.data
        assert respuesta.data["autor"] == self.editor.id
        assert respuesta.data["autor_detalle"]["username"] == self.editor.username
        assert Noticia.objects.filter(autor=self.editor, titulo="Noticia creada por API").exists()

    def test_actualizar_y_eliminar_noticia(self):
        # Acciones de escritura requieren Admin/Editor.
        self.client.force_authenticate(user=self.editor)
        respuesta_patch = self.client.patch(
            f"/api/noticias/noticias/{self.noticia.id}/",
            {"titulo": "Título actualizado"},
            format="json",
        )
        assert respuesta_patch.status_code == status.HTTP_200_OK
        assert respuesta_patch.data["titulo"] == "Título actualizado"

        respuesta_delete = self.client.delete(
            f"/api/noticias/noticias/{self.noticia.id}/"
        )
        assert respuesta_delete.status_code == status.HTTP_204_NO_CONTENT

    def test_bulk_delete_sin_ids_devuelve_400(self):
        self.client.force_authenticate(user=self.editor)
        respuesta = self.client.post(
            "/api/noticias/noticias/bulk-delete/", {"ids": []}, format="json"
        )
        assert respuesta.status_code == status.HTTP_400_BAD_REQUEST
        assert respuesta.data["detail"] == "No se enviaron ids."

    def test_bulk_delete_elimina_noticias(self):
        self.client.force_authenticate(user=self.editor)
        respuesta = self.client.post(
            "/api/noticias/noticias/bulk-delete/",
            {"ids": [self.noticia.id]},
            format="json",
        )
        assert respuesta.status_code == status.HTTP_200_OK
        assert respuesta.data["deleted"] == 1
        assert not Noticia.objects.filter(pk=self.noticia.pk).exists()

    def test_bulk_delete_noticias_con_protected_error(self):
        self.client.force_authenticate(user=self.editor)
        with patch.object(
            QuerySet, "delete", side_effect=ProtectedError("protegido", set())
        ):
            respuesta = self.client.post(
                "/api/noticias/noticias/bulk-delete/",
                {"ids": [self.noticia.id]},
                format="json",
            )
        assert respuesta.status_code == status.HTTP_400_BAD_REQUEST


# ---------------------------------------------------------------------------
# 5. API EventoViewSet
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestEventoViewSetAPI:
    def setup_method(self):
        self.client = APIClient()
        self.editor = crear_editor()
        self.evento = crear_evento(self.editor)

    def test_listar_y_retrieve_son_publicos(self):
        assert self.client.get("/api/noticias/eventos/").status_code == status.HTTP_200_OK
        assert (
            self.client.get(f"/api/noticias/eventos/{self.evento.id}/").status_code
            == status.HTTP_200_OK
        )

    def test_crear_sin_autenticar_devuelve_401(self):
        respuesta = self.client.post("/api/noticias/eventos/", {}, format="json")
        assert respuesta.status_code == status.HTTP_401_UNAUTHORIZED

    def test_crear_como_editor_asigna_encargado(self):
        # perform_create: guarda el evento con encargado = request.user.
        self.client.force_authenticate(user=self.editor)
        respuesta = self.client.post(
            "/api/noticias/eventos/",
            {
                "titulo": "Evento creado por API",
                "fecha_evento": (timezone.now().date() + timedelta(days=2)).isoformat(),
                "objetivo": "Objetivo válido para el evento de prueba.",
                "lugar": "Aula 2",
            },
            format="json",
        )
        assert respuesta.status_code == status.HTTP_201_CREATED, respuesta.data
        assert respuesta.data["encargado"] == self.editor.id
        assert respuesta.data["encargado_detalle"]["username"] == self.editor.username

    def test_actualizar_y_eliminar_evento(self):
        self.client.force_authenticate(user=self.editor)
        respuesta_patch = self.client.patch(
            f"/api/noticias/eventos/{self.evento.id}/",
            {"lugar": "Nuevo lugar"},
            format="json",
        )
        assert respuesta_patch.status_code == status.HTTP_200_OK
        assert respuesta_patch.data["lugar"] == "Nuevo lugar"

        respuesta_delete = self.client.delete(
            f"/api/noticias/eventos/{self.evento.id}/"
        )
        assert respuesta_delete.status_code == status.HTTP_204_NO_CONTENT

    def test_bulk_delete_sin_ids_devuelve_400(self):
        self.client.force_authenticate(user=self.editor)
        respuesta = self.client.post(
            "/api/noticias/eventos/bulk-delete/", {"ids": []}, format="json"
        )
        assert respuesta.status_code == status.HTTP_400_BAD_REQUEST
        assert respuesta.data["detail"] == "No se enviaron ids."

    def test_bulk_delete_elimina_eventos(self):
        self.client.force_authenticate(user=self.editor)
        respuesta = self.client.post(
            "/api/noticias/eventos/bulk-delete/",
            {"ids": [self.evento.id]},
            format="json",
        )
        assert respuesta.status_code == status.HTTP_200_OK
        assert respuesta.data["deleted"] == 1
        assert not Evento.objects.filter(pk=self.evento.pk).exists()

    def test_bulk_delete_eventos_con_protected_error(self):
        self.client.force_authenticate(user=self.editor)
        with patch.object(
            QuerySet, "delete", side_effect=ProtectedError("protegido", set())
        ):
            respuesta = self.client.post(
                "/api/noticias/eventos/bulk-delete/",
                {"ids": [self.evento.id]},
                format="json",
            )
        assert respuesta.status_code == status.HTTP_400_BAD_REQUEST
