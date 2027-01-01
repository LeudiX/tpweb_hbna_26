"""
Pruebas unitarias del módulo `institucional` con la técnica de caja blanca
"camino básico" y pruebas de API con pytest-django + DRF.

Se cubren:
- Modelos Departamento, CentroDesarrollo, MiembroConsejo y MiembroFEU (__str__).
- Serializers, en especial las validaciones de FEUSerializer (edad y año escolar).
- Las cuatro vistas (Departamento, Centro, Consejo y FEU): permisos de lectura
  pública, escritura para Admin/Editor y eliminación masiva (bulk-delete).
"""

from datetime import timedelta  # noqa: F401  (se mantiene por claridad de pruebas)

import pytest
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from institucional.models import (
    CentroDesarrollo,
    Departamento,
    MiembroConsejo,
    MiembroFEU,
)
from institucional.serializers import FEUSerializer
from usuarios.models import Editor


def crear_editor(username="editor_inst", ci="02020200002", email="editor_inst@fti.cu"):
    """Crea un Editor real para probar permisos y operaciones de escritura."""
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


# ---------------------------------------------------------------------------
# 1. Modelos y sus __str__
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestModelosInstitucionales:
    def test_departamento_str_es_nombre(self):
        objeto = Departamento.objects.create(
            nombre="Departamento de Ciencias", jefe="Ana Pérez"
        )
        assert str(objeto) == "Departamento de Ciencias"

    def test_centro_str_es_nombre(self):
        objeto = CentroDesarrollo.objects.create(
            nombre="Centro de Desarrollo",
            jefe="Bruno Díaz",
            linea_desarrollo="Software",
            principales_productos="Portal Web",
        )
        assert str(objeto) == "Centro de Desarrollo"

    def test_consejo_str_incluye_nombre_y_cargo(self):
        objeto = MiembroConsejo.objects.create(
            nombre="Carla Ruiz",
            correo="carla@fti.cu",
            cargo="Decana",
        )
        assert str(objeto) == "Carla Ruiz - Decana"

    def test_feu_str_incluye_nombre_completo_y_cargo(self):
        objeto = MiembroFEU.objects.create(
            nombre="Diego",
            apellidos="López",
            ano_escolar=4,
            edad=22,
            cargo="Presidente",
            biografia="Biografía de prueba.",
        )
        assert str(objeto) == "Diego López - Presidente"


# ---------------------------------------------------------------------------
# 2. FEUSerializer: validaciones como caminos básicos
# ---------------------------------------------------------------------------
class TestFEUSerializer:
    def test_validate_edad_none_es_valida(self):
        # Rama value is None -> retorna el valor sin validar.
        assert FEUSerializer().validate_edad(None) is None

    def test_validate_edad_negativa_lanza_error(self):
        # Camino de error: edad < 0.
        with pytest.raises(ValidationError) as error:
            FEUSerializer().validate_edad(-1)
        assert "negativa" in str(error.value)

    def test_validate_edad_mayor_a_30_lanza_error(self):
        # Camino de error: edad > 30.
        with pytest.raises(ValidationError) as error:
            FEUSerializer().validate_edad(31)
        assert "mayor a 30" in str(error.value)

    def test_validate_edad_valida(self):
        assert FEUSerializer().validate_edad(20) == 20

    def test_validate_ano_escolar_none_es_valido(self):
        assert FEUSerializer().validate_ano_escolar(None) is None

    def test_validate_ano_escolar_distinto_de_4_lanza_error(self):
        with pytest.raises(ValidationError) as error:
            FEUSerializer().validate_ano_escolar(3)
        assert "debe ser 4" in str(error.value)

    def test_validate_ano_escolar_valido(self):
        assert FEUSerializer().validate_ano_escolar(4) == 4

    @pytest.mark.django_db
    def test_feu_serializer_crea_registro_valido(self):
        serializer = FEUSerializer(
            data={
                "nombre": "Elena",
                "apellidos": "Gómez",
                "ano_escolar": 4,
                "edad": 21,
                "cargo": "Vocal",
                "biografia": "Biografía válida.",
            }
        )
        assert serializer.is_valid(), serializer.errors
        objeto = serializer.save()
        assert objeto.cargo == "Vocal"


# ---------------------------------------------------------------------------
# 3. API de institucional: permisos, listado público y bulk-delete
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestInstitucionalAPI:
    def setup_method(self):
        self.client = APIClient()
        self.editor = crear_editor()

    def test_listar_y_retrieve_son_publicos(self):
        # get_permissions: list/retrieve -> AllowAny en los 4 viewsets.
        departamento = Departamento.objects.create(nombre="Dep1", jefe="Jefe1")
        centro = CentroDesarrollo.objects.create(
            nombre="Centro1", jefe="Jefe2", linea_desarrollo="Línea", principales_productos="Prod"
        )
        consejo = MiembroConsejo.objects.create(
            nombre="Consejero1", correo="c1@fti.cu", cargo="Cargo1"
        )
        feu = MiembroFEU.objects.create(
            nombre="Feu1", apellidos="Apellido1", ano_escolar=4, edad=20, cargo="Cargo", biografia="Bio"
        )

        for url, objeto in (
            ("/api/institucional/departamentos/", departamento),
            ("/api/institucional/centros/", centro),
            ("/api/institucional/consejo/", consejo),
            ("/api/institucional/feu/", feu),
        ):
            assert self.client.get(url).status_code == status.HTTP_200_OK
            assert self.client.get(f"{url}{objeto.id}/").status_code == status.HTTP_200_OK

    def test_escribir_sin_autenticar_devuelve_401(self):
        # get_permissions: acciones de escritura -> IsAdminOEditor.
        respuesta = self.client.post(
            "/api/institucional/departamentos/",
            {"nombre": "Nuevo", "jefe": "Jefe"},
            format="json",
        )
        assert respuesta.status_code == status.HTTP_401_UNAUTHORIZED

    def test_crear_departamento_como_editor(self):
        self.client.force_authenticate(user=self.editor)
        respuesta = self.client.post(
            "/api/institucional/departamentos/",
            {"nombre": "Nuevo Departamento", "jefe": "Jefe"},
            format="json",
        )
        assert respuesta.status_code == status.HTTP_201_CREATED

    def test_bulk_delete_departamentos(self):
        self.client.force_authenticate(user=self.editor)
        objeto = Departamento.objects.create(nombre="Borrar", jefe="Jefe")

        # Camino sin ids -> 400.
        respuesta_vacia = self.client.post(
            "/api/institucional/departamentos/bulk-delete/",
            {"ids": []},
            format="json",
        )
        assert respuesta_vacia.status_code == status.HTTP_400_BAD_REQUEST

        # Camino con ids -> elimina y devuelve mensaje.
        respuesta = self.client.post(
            "/api/institucional/departamentos/bulk-delete/",
            {"ids": [objeto.id]},
            format="json",
        )
        assert respuesta.status_code == status.HTTP_200_OK
        assert respuesta.data["mensaje"] == "1 departamentos eliminados correctamente"
        assert not Departamento.objects.filter(pk=objeto.pk).exists()

    def test_bulk_delete_centros(self):
        self.client.force_authenticate(user=self.editor)
        objeto = CentroDesarrollo.objects.create(
            nombre="Borrar Centro",
            jefe="Jefe",
            linea_desarrollo="Línea",
            principales_productos="Productos",
        )
        respuesta_vacia = self.client.post(
            "/api/institucional/centros/bulk-delete/",
            {"ids": []},
            format="json",
        )
        assert respuesta_vacia.status_code == status.HTTP_400_BAD_REQUEST

        respuesta = self.client.post(
            "/api/institucional/centros/bulk-delete/",
            {"ids": [objeto.id]},
            format="json",
        )
        assert respuesta.status_code == status.HTTP_200_OK
        assert respuesta.data["mensaje"] == "1 centros eliminados correctamente"

    def test_bulk_delete_consejo(self):
        self.client.force_authenticate(user=self.editor)
        objeto = MiembroConsejo.objects.create(
            nombre="Borrar Consejero", correo="borrar@fti.cu", cargo="Cargo"
        )
        respuesta_vacia = self.client.post(
            "/api/institucional/consejo/bulk-delete/",
            {"ids": []},
            format="json",
        )
        assert respuesta_vacia.status_code == status.HTTP_400_BAD_REQUEST

        respuesta = self.client.post(
            "/api/institucional/consejo/bulk-delete/",
            {"ids": [objeto.id]},
            format="json",
        )
        assert respuesta.status_code == status.HTTP_200_OK
        assert (
            respuesta.data["mensaje"]
            == "1 miembros del consejo eliminados correctamente"
        )

    def test_bulk_delete_feu(self):
        self.client.force_authenticate(user=self.editor)
        objeto = MiembroFEU.objects.create(
            nombre="Borrar",
            apellidos="FEU",
            ano_escolar=4,
            edad=20,
            cargo="Cargo",
            biografia="Bio",
        )
        respuesta_vacia = self.client.post(
            "/api/institucional/feu/bulk-delete/",
            {"ids": []},
            format="json",
        )
        assert respuesta_vacia.status_code == status.HTTP_400_BAD_REQUEST

        respuesta = self.client.post(
            "/api/institucional/feu/bulk-delete/",
            {"ids": [objeto.id]},
            format="json",
        )
        assert respuesta.status_code == status.HTTP_200_OK
        assert respuesta.data["mensaje"] == "1 miembros FEU eliminados correctamente"
