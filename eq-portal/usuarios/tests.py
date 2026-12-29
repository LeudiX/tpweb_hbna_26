"""
Pruebas unitarias del módulo `usuarios` con la técnica de caja blanca
"camino básico" (pruebas de camino base).

¿Qué se hace aquí?
1. Se identifica la complejidad ciclomática V(G) de cada función/método:
   V(G) = número de decisiones + 1 (o aristas - nodos + 2).
2. Se deriva un conjunto base de caminos independientes.
3. Se diseña al menos un caso de prueba por cada camino independiente,
   cubriendo tanto los flujos válidos como los errores de validación.
4. Cada prueba está comentada indicando qué camino o rama del código cubre.

Las pruebas usan SQLite en memoria (ver backend_portal/settings_test.py),
por lo que nunca leen ni modifican la base PostgreSQL real del proyecto.
"""

from types import SimpleNamespace
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.db.models.query import QuerySet
from django.db.models.deletion import ProtectedError
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient, APIRequestFactory, force_authenticate

from usuarios.models import Administrador, Editor, Usuario
from usuarios.permissions import IsAdministrador, IsAdminOEditor, IsEditor
from usuarios.serializers import (
    AdministradorSerializer,
    CustomTokenObtainPairSerializer,
    EditorSerializer,
    UsuarioCreateSerializer,
    UsuarioSerializer,
    validar_password,
)
from usuarios.views import AdministradorViewSet, EditorViewSet

UsuarioModel = get_user_model()


# ---------------------------------------------------------------------------
# Utilidades para construir datos de prueba sin repetir código
# ---------------------------------------------------------------------------
def crear_admin(
    username="admin_test",
    email="admin@fti.cu",
    ci="01010100001",
    password="Admin123!",
):
    """Crea un administrador válido usando su serializador real."""
    serializer = AdministradorSerializer(
        data={
            "username": username,
            "email": email,
            "ci": ci,
            "password": password,
        }
    )
    assert serializer.is_valid(), serializer.errors
    return serializer.save()


def crear_editor(
    username="editor_test",
    email="editor@fti.cu",
    ci="02020200002",
    password="Editor123!",
):
    """Crea un editor válido usando su serializador real."""
    serializer = EditorSerializer(
        data={
            "username": username,
            "email": email,
            "ci": ci,
            "password": password,
        }
    )
    assert serializer.is_valid(), serializer.errors
    return serializer.save()


# ---------------------------------------------------------------------------
# 1. validar_password()
#    Decisiones: 4 if secuenciales -> V(G) = 4 + 1 = 5 caminos base:
#    (1) sin mayúscula, (2) sin número, (3) sin carácter especial,
#    (4) menos de 8 caracteres, (5) contraseña válida.
# ---------------------------------------------------------------------------
class TestValidarPasswordCaminoBasico:
    def test_camino_sin_mayuscula(self):
        # Camino 1: falla la primera decisión (no hay letra mayúscula).
        with pytest.raises(ValidationError) as error:
            validar_password("abcdef1!")
        assert "mayúscula" in str(error.value)

    def test_camino_sin_numero(self):
        # Camino 2: hay mayúscula, falla la segunda decisión (no hay número).
        with pytest.raises(ValidationError) as error:
            validar_password("Abcdefg!")
        assert "número" in str(error.value)

    def test_camino_sin_caracter_especial(self):
        # Camino 3: hay mayúscula y número, falla la tercera decisión.
        with pytest.raises(ValidationError) as error:
            validar_password("Abcdef12")
        assert "especial" in str(error.value)

    def test_camino_longitud_insuficiente(self):
        # Camino 4: cumple las tres primeras reglas pero tiene menos de 8.
        with pytest.raises(ValidationError) as error:
            validar_password("Ab1!abc")
        assert "8 caracteres" in str(error.value)

    def test_camino_password_valida(self):
        # Camino 5: supera todas las decisiones y retorna el valor original.
        assert validar_password("Abcdef1!") == "Abcdef1!"


# ---------------------------------------------------------------------------
# 2. UsuarioValidationMixin.validate()
#    Decisión: instance is None y password vacío.
#    V(G) = 2 decisiones/ramas + 1 = 3 caminos base (los 3 casos originales).
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestUsuarioValidationWhiteBox:
    """
    Caja blanca - Camino básico sobre UsuarioValidationMixin.validate()
    V(G) = 3 -> 3 casos de prueba (uno por camino independiente)
    """

    def test_camino_1_creacion_sin_password_lanza_error(self):
        # Camino 1: instance is None y password vacío -> error de creación.
        serializer = EditorSerializer(
            data={
                "username": "user1",
                "email": "u1@fti.cu",
                "ci": "01010100001",
                "password": "",
            }
        )
        assert not serializer.is_valid()
        assert "password" in serializer.errors

    def test_camino_2_creacion_con_password_valido(self):
        # Camino 2: instance is None y password presente -> guarda el editor.
        serializer = EditorSerializer(
            data={
                "username": "user2",
                "email": "u2@fti.cu",
                "ci": "02020200002",
                "password": "Editor123!",
            }
        )
        assert serializer.is_valid(), serializer.errors
        user = serializer.save()
        assert user.check_password("Editor123!")
        assert user.is_staff is True
        assert user.is_superuser is False

    def test_camino_3_edicion_sin_password_es_valida(self):
        # Camino 3: instance existente (edición), password vacío no es obligatorio.
        editor = Editor.objects.create(
            username="edit1", email="e1@fti.cu", ci="03030300003"
        )
        editor.set_password("Editor123!")
        editor.save()

        serializer = EditorSerializer(
            instance=editor,
            data={
                "username": "edit1_mod",
                "email": "e1_mod@fti.cu",
                "ci": "03030300003",
                "password": "",
            },
            partial=True,
        )
        assert serializer.is_valid(), serializer.errors
        updated = serializer.save()
        assert updated.username == "edit1_mod"
        assert updated.check_password("Editor123!")  # contraseña intacta


# ---------------------------------------------------------------------------
# 3. Validaciones de campos (username, ci, email, password)
#    Cada método tiene varias ramas de decisión; se cubre cada rama de error
#    y la rama válida (camino básico de cada campo).
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestValidacionesCamposUsuario:
    def test_username_muy_corto(self):
        # Rama: len(value) < 4 -> error de longitud.
        serializer = EditorSerializer(
            data={
                "username": "abc",
                "email": "corto@fti.cu",
                "ci": "04040400004",
                "password": "Editor123!",
            }
        )
        assert not serializer.is_valid()
        assert "username" in serializer.errors

    def test_username_caracteres_invalidos(self):
        # Rama: no cumple ^[\w.@+-]+$ -> error de caracteres permitidos.
        serializer = EditorSerializer(
            data={
                "username": "usuario con espacio",
                "email": "invalido@fti.cu",
                "ci": "05050500005",
                "password": "Editor123!",
            }
        )
        assert not serializer.is_valid()
        assert "username" in serializer.errors

    def test_username_duplicado_entre_roles(self):
        # Unicidad global: un editor no puede repetir el username de un admin.
        crear_admin(username="compartido")
        serializer = EditorSerializer(
            data={
                "username": "COMPARTIDO",  # también valida insensible a mayúsculas
                "email": "otro@fti.cu",
                "ci": "06060600006",
                "password": "Editor123!",
            }
        )
        assert not serializer.is_valid()
        assert "username" in serializer.errors

    def test_username_propio_permitido_al_editar(self):
        # Rama self.instance: al editarse a sí mismo se excluye su propio pk.
        admin = crear_admin(username="propio")
        serializer = AdministradorSerializer(
            instance=admin,
            data={
                "username": "propio",
                "email": admin.email,
                "ci": admin.ci,
                "password": "Admin123!",
            },
        )
        assert serializer.is_valid(), serializer.errors

    def test_validate_username_regex_directo(self):
        # Rama defensiva del regex de validate_username. En el flujo normal
        # el UnicodeUsernameValidator del modelo se adelanta; aquí se invoca
        # el método directamente para cubrir el camino básico de esa rama.
        serializer = EditorSerializer()
        with pytest.raises(ValidationError) as error:
            serializer.validate_username("usuario con espacio")
        assert "solo puede contener" in str(error.value)

    def test_validate_ci_duplicado_directo(self):
        # Rama defensiva de duplicado de CI. En el flujo normal el validador
        # UniqueValidator del modelo se adelanta; se invoca el método directo.
        admin = crear_admin(ci="07070700007")
        serializer = EditorSerializer()
        with pytest.raises(ValidationError) as error:
            serializer.validate_ci(admin.ci)
        assert "Ya existe un usuario con ese CI" in str(error.value)

    def test_ci_formato_invalido(self):
        # Rama: no cumple exactamente 11 dígitos numéricos.
        serializer = EditorSerializer(
            data={
                "username": "ci_invalido",
                "email": "ci@fti.cu",
                "ci": "12345abc",
                "password": "Editor123!",
            }
        )
        assert not serializer.is_valid()
        assert "ci" in serializer.errors

    def test_ci_duplicado_entre_roles(self):
        # Unicidad global del CI entre Administrador y Editor.
        crear_admin(ci="07070700007")
        serializer = EditorSerializer(
            data={
                "username": "otro_ci",
                "email": "otro_ci@fti.cu",
                "ci": "07070700007",
                "password": "Editor123!",
            }
        )
        assert not serializer.is_valid()
        assert "ci" in serializer.errors

    def test_email_duplicado_sin_importar_mayusculas(self):
        # validate_email normaliza a minúsculas y busca duplicados globales.
        crear_admin(email="duplicado@fti.cu")
        serializer = EditorSerializer(
            data={
                "username": "otro_email",
                "email": "DUPLICADO@FTI.CU",
                "ci": "08080800008",
                "password": "Editor123!",
            }
        )
        assert not serializer.is_valid()
        assert "email" in serializer.errors

    def test_password_debil_en_creacion(self):
        # validate_password delega en validar_password() y propaga el error.
        serializer = EditorSerializer(
            data={
                "username": "pass_debil",
                "email": "debil@fti.cu",
                "ci": "09090900009",
                "password": "abc",
            }
        )
        assert not serializer.is_valid()
        assert "password" in serializer.errors


# ---------------------------------------------------------------------------
# 4. Serializadores: creación, representación y actualización
#    Incluye los caminos de update(): con/sin contraseña y cambio de rol.
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestSerializadoresUsuario:
    def test_admin_serializer_crea_superusuario_y_no_expone_password(self):
        serializer = AdministradorSerializer(
            data={
                "username": "admin_flags",
                "email": "admin_flags@fti.cu",
                "ci": "10101000010",
                "password": "Admin123!",
            }
        )
        assert serializer.is_valid(), serializer.errors
        admin = serializer.save()
        assert admin.is_staff is True
        assert admin.is_superuser is True
        assert admin.check_password("Admin123!")
        # password es write_only: no debe aparecer en la salida.
        assert "password" not in serializer.data

    def test_usuario_create_serializer_crea_editor(self):
        serializer = UsuarioCreateSerializer(
            data={
                "username": "crear_editor",
                "email": "crear_editor@fti.cu",
                "ci": "11111100011",
                "password": "Editor123!",
                "rol": "editor",
            }
        )
        assert serializer.is_valid(), serializer.errors
        editor = serializer.save()
        assert isinstance(editor, Editor)
        assert editor.is_staff is True
        assert editor.is_superuser is False

    def test_usuario_create_serializer_rol_invalido(self):
        # Rama: ChoiceField rechaza un rol distinto de admin/editor.
        serializer = UsuarioCreateSerializer(
            data={
                "username": "rol_malo",
                "email": "rol_malo@fti.cu",
                "ci": "12121200012",
                "password": "Editor123!",
                "rol": "superadmin",
            }
        )
        assert not serializer.is_valid()
        assert "rol" in serializer.errors

    def test_usuario_serializer_representa_rol_admin_y_editor(self):
        # Cubre las dos ramas principales de to_representation().
        admin = crear_admin(username="rep_admin", ci="13131300013")
        editor = crear_editor(
            username="rep_editor",
            email="rep_editor@fti.cu",
            ci="14141400014",
        )
        assert UsuarioSerializer(admin).data["rol"] == "admin"
        assert UsuarioSerializer(editor).data["rol"] == "editor"

    def test_usuario_serializer_representa_usuario_sin_rol(self):
        # Rama else: un Usuario base sin fila hija devuelve rol None.
        usuario = UsuarioModel.objects.create(
            username="sin_rol",
            email="sin_rol@fti.cu",
            ci="15151500015",
        )
        assert UsuarioSerializer(usuario).data["rol"] is None

    def test_update_sin_password_conserva_hash(self):
        editor = crear_editor()
        hash_anterior = Editor.objects.get(pk=editor.pk).password
        serializer = UsuarioSerializer(
            instance=Editor.objects.get(pk=editor.pk),
            data={
                "username": "editor_mod",
                "email": editor.email,
                "ci": editor.ci,
                "rol": "editor",
            },
            partial=True,
        )
        assert serializer.is_valid(), serializer.errors
        actualizado = serializer.save()
        assert actualizado.username == "editor_mod"
        assert Editor.objects.get(pk=editor.pk).password == hash_anterior

    def test_update_con_password_actualiza_hash(self):
        editor = crear_editor()
        serializer = UsuarioSerializer(
            instance=Editor.objects.get(pk=editor.pk),
            data={
                "username": editor.username,
                "email": editor.email,
                "ci": editor.ci,
                "password": "Nueva123!",
                "rol": "editor",
            },
        )
        assert serializer.is_valid(), serializer.errors
        serializer.save()
        assert Editor.objects.get(pk=editor.pk).check_password("Nueva123!")

    def test_update_cambia_rol_editor_a_admin(self):
        # Camino: rol='admin' y no es admin -> borra fila editor, crea admin.
        editor = crear_editor()
        serializer = UsuarioSerializer(
            instance=Editor.objects.get(pk=editor.pk),
            data={
                "username": editor.username,
                "email": editor.email,
                "ci": editor.ci,
                "rol": "admin",
            },
            partial=True,
        )
        assert serializer.is_valid(), serializer.errors
        serializer.save()
        assert Administrador.objects.filter(pk=editor.pk).exists()
        assert not Editor.objects.filter(pk=editor.pk).exists()
        usuario = UsuarioModel.objects.get(pk=editor.pk)
        assert usuario.is_superuser is True
        assert usuario.is_staff is True

    def test_update_cambia_rol_admin_a_editor(self):
        # Camino: rol='editor' y no es editor -> borra fila admin, crea editor.
        admin = crear_admin()
        serializer = UsuarioSerializer(
            instance=UsuarioModel.objects.get(pk=admin.pk),
            data={
                "username": admin.username,
                "email": admin.email,
                "ci": admin.ci,
                "rol": "editor",
            },
            partial=True,
        )
        assert serializer.is_valid(), serializer.errors
        serializer.save()
        assert Editor.objects.filter(pk=admin.pk).exists()
        assert not Administrador.objects.filter(pk=admin.pk).exists()
        usuario = UsuarioModel.objects.get(pk=admin.pk)
        assert usuario.is_superuser is False

    def test_update_mismo_rol_no_recrea_fila_hija(self):
        # Rama falsa del if de cambio de rol (ya es admin y sigue admin).
        admin = crear_admin()
        serializer = UsuarioSerializer(
            instance=UsuarioModel.objects.get(pk=admin.pk),
            data={
                "username": admin.username,
                "email": admin.email,
                "ci": admin.ci,
                "rol": "admin",
            },
            partial=True,
        )
        assert serializer.is_valid(), serializer.errors
        serializer.save()
        assert Administrador.objects.filter(pk=admin.pk).exists()
        assert UsuarioModel.objects.get(pk=admin.pk).is_superuser is True

    def test_token_jwt_incluye_username_y_rol(self):
        # CustomTokenObtainPairSerializer.get_token: roles admin, editor y
        # el caso por defecto "desconocido" (Usuario sin fila hija).
        admin = crear_admin()
        editor = crear_editor()
        base = UsuarioModel.objects.create(
            username="token_base",
            email="token_base@fti.cu",
            ci="16161600016",
        )
        token_admin = CustomTokenObtainPairSerializer.get_token(admin)
        token_editor = CustomTokenObtainPairSerializer.get_token(editor)
        token_base = CustomTokenObtainPairSerializer.get_token(base)
        assert token_admin["username"] == admin.username
        assert token_admin["rol"] == "admin"
        assert token_editor["rol"] == "editor"
        assert token_base["rol"] == "desconocido"


# ---------------------------------------------------------------------------
# 5. Permisos personalizados
#    Cada permiso tiene dos ramas (True/False) -> caminos básicos por rol.
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestPermisosPersonalizados:
    def test_is_administrador(self):
        admin = crear_admin()
        editor = crear_editor()
        permiso = IsAdministrador()
        assert permiso.has_permission(SimpleNamespace(user=admin), None) is True
        assert permiso.has_permission(SimpleNamespace(user=editor), None) is False
        assert permiso.has_permission(
            SimpleNamespace(user=AnonymousUser()), None
        ) is False

    def test_is_editor(self):
        admin = crear_admin()
        editor = crear_editor()
        permiso = IsEditor()
        assert permiso.has_permission(SimpleNamespace(user=editor), None) is True
        assert permiso.has_permission(SimpleNamespace(user=admin), None) is False
        assert permiso.has_permission(
            SimpleNamespace(user=AnonymousUser()), None
        ) is False

    def test_is_admin_o_editor(self):
        admin = crear_admin()
        editor = crear_editor()
        permiso = IsAdminOEditor()
        assert permiso.has_permission(SimpleNamespace(user=admin), None) is True
        assert permiso.has_permission(SimpleNamespace(user=editor), None) is True
        assert permiso.has_permission(
            SimpleNamespace(user=AnonymousUser()), None
        ) is False


# ---------------------------------------------------------------------------
# 6. API unificada de usuarios (UsuarioViewSet) y endpoints en masa
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestUsuarioViewSetAPI:
    def setup_method(self):
        self.client = APIClient()
        self.admin = crear_admin(username="api_admin", ci="17171700017")
        self.editor = crear_editor(
            username="api_editor",
            email="api_editor@fti.cu",
            ci="18181800018",
        )

    def test_listar_requiere_administrador(self):
        # Sin autenticar: 401 por JWT; editor autenticado: 403 por permiso.
        assert self.client.get("/api/usuarios/").status_code == status.HTTP_401_UNAUTHORIZED
        self.client.force_authenticate(user=self.editor)
        assert self.client.get("/api/usuarios/").status_code == status.HTTP_403_FORBIDDEN

    def test_listar_filtra_por_rol(self):
        # Cubre las ramas rol == 'admin', rol == 'editor' y filtro "all".
        self.client.force_authenticate(user=self.admin)
        todos = self.client.get("/api/usuarios/")
        admins = self.client.get("/api/usuarios/?rol=admin")
        editores = self.client.get("/api/usuarios/?rol=editor")

        assert todos.status_code == status.HTTP_200_OK
        assert admins.status_code == status.HTTP_200_OK
        assert editores.status_code == status.HTTP_200_OK

        resultados_todos = todos.data["results"] if "results" in todos.data else todos.data
        resultados_admins = admins.data["results"] if "results" in admins.data else admins.data
        resultados_editores = editores.data["results"] if "results" in editores.data else editores.data
        assert len(resultados_todos) == 2
        assert [u["rol"] for u in resultados_admins] == ["admin"]
        assert [u["rol"] for u in resultados_editores] == ["editor"]

    def test_crear_usuario_admin_y_editor(self):
        self.client.force_authenticate(user=self.admin)
        respuesta_admin = self.client.post(
            "/api/usuarios/",
            {
                "username": "nuevo_admin",
                "email": "nuevo_admin@fti.cu",
                "ci": "19191900019",
                "password": "Admin123!",
                "rol": "admin",
            },
            format="json",
        )
        assert respuesta_admin.status_code == status.HTTP_201_CREATED
        assert respuesta_admin.data["rol"] == "admin"
        assert "password" not in respuesta_admin.data

        respuesta_editor = self.client.post(
            "/api/usuarios/",
            {
                "username": "nuevo_editor",
                "email": "nuevo_editor@fti.cu",
                "ci": "20202000020",
                "password": "Editor123!",
                "rol": "editor",
            },
            format="json",
        )
        assert respuesta_editor.status_code == status.HTTP_201_CREATED
        assert respuesta_editor.data["rol"] == "editor"

    def test_crear_usuario_invalido_devuelve_400(self):
        self.client.force_authenticate(user=self.admin)
        respuesta = self.client.post(
            "/api/usuarios/",
            {
                "username": "api_admin",  # duplicado
                "email": "nuevo@fti.cu",
                "ci": "21212100021",
                "password": "debil",
                "rol": "editor",
            },
            format="json",
        )
        assert respuesta.status_code == status.HTTP_400_BAD_REQUEST

    def test_actualizar_usuario_sin_password_y_cambiar_rol(self):
        # PATCH parcial: no exige contraseña y permite cambiar rol.
        self.client.force_authenticate(user=self.admin)
        respuesta = self.client.patch(
            f"/api/usuarios/{self.editor.id}/",
            {
                "username": "api_editor_mod",
                "email": self.editor.email,
                "ci": self.editor.ci,
                "rol": "admin",
            },
            format="json",
        )
        assert respuesta.status_code == status.HTTP_200_OK
        assert respuesta.data["rol"] == "admin"
        assert Administrador.objects.filter(pk=self.editor.pk).exists()

    def test_eliminar_usuario(self):
        self.client.force_authenticate(user=self.admin)
        respuesta = self.client.delete(f"/api/usuarios/{self.editor.id}/")
        assert respuesta.status_code == status.HTTP_204_NO_CONTENT
        assert not UsuarioModel.objects.filter(pk=self.editor.pk).exists()

    def test_bulk_delete_sin_ids_devuelve_400(self):
        self.client.force_authenticate(user=self.admin)
        respuesta = self.client.post(
            "/api/usuarios/bulk-delete/", {"ids": []}, format="json"
        )
        assert respuesta.status_code == status.HTTP_400_BAD_REQUEST
        assert respuesta.data["detail"] == "No se enviaron ids."

    def test_bulk_delete_elimina_usuarios(self):
        self.client.force_authenticate(user=self.admin)
        respuesta = self.client.post(
            "/api/usuarios/bulk-delete/",
            {"ids": [self.editor.id]},
            format="json",
        )
        assert respuesta.status_code == status.HTTP_200_OK
        assert respuesta.data["deleted"] == 1
        assert not UsuarioModel.objects.filter(pk=self.editor.pk).exists()

    def test_bulk_delete_usuario_con_error_protegido(self):
        # Simula ProtectedError para cubrir la rama except del endpoint.
        self.client.force_authenticate(user=self.admin)
        with patch.object(
            QuerySet, "delete", side_effect=ProtectedError("protegido", set())
        ):
            respuesta = self.client.post(
                "/api/usuarios/bulk-delete/",
                {"ids": [self.editor.id]},
                format="json",
            )
        assert respuesta.status_code == status.HTTP_400_BAD_REQUEST

    def test_bulk_delete_admin_y_editor(self):
        # Los viewsets AdministradorViewSet y EditorViewSet no están montados
        # en las URLs actuales; se invocan con APIRequestFactory para cubrir
        # sus ramas (sin ids, eliminación correcta y ProtectedError).
        factory = APIRequestFactory()
        for viewset, objeto in (
            (AdministradorViewSet, self.admin),
            (EditorViewSet, self.editor),
        ):
            vista = viewset.as_view({"post": "bulk_delete"})

            req_vacio = factory.post("/bulk-delete/", {"ids": []}, format="json")
            force_authenticate(req_vacio, user=self.admin)
            assert vista(req_vacio).status_code == status.HTTP_400_BAD_REQUEST

            req_ok = factory.post("/bulk-delete/", {"ids": [objeto.id]}, format="json")
            force_authenticate(req_ok, user=self.admin)
            assert vista(req_ok).status_code == status.HTTP_200_OK

        # Se crean nuevos registros para probar la rama ProtectedError.
        admin2 = crear_admin(username="admin_prot", email="admin_prot@fti.cu", ci="22222200022")
        editor2 = crear_editor(username="editor_prot", email="editor_prot@fti.cu", ci="23232300023")
        for viewset, objeto in (
            (AdministradorViewSet, admin2),
            (EditorViewSet, editor2),
        ):
            vista = viewset.as_view({"post": "bulk_delete"})
            req = factory.post("/bulk-delete/", {"ids": [objeto.id]}, format="json")
            force_authenticate(req, user=self.admin)
            with patch.object(
                QuerySet, "delete", side_effect=ProtectedError("protegido", set())
            ):
                assert vista(req).status_code == status.HTTP_400_BAD_REQUEST


# ---------------------------------------------------------------------------
# 7. Modelo Usuario: __str__ (camino único)
# ---------------------------------------------------------------------------
@pytest.mark.django_db
class TestModeloUsuario:
    def test_str_muestra_ci_y_nombre_completo(self):
        usuario = UsuarioModel.objects.create(
            username="modelo_str",
            first_name="Ana",
            last_name="Pérez",
            ci="24242400024",
            email="ana@fti.cu",
        )
        assert str(usuario) == "24242400024 - Ana Pérez"
