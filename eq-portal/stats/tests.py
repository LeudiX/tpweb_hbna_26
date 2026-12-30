"""
Pruebas unitarias del módulo `stats` (endpoint de estadísticas).

Técnica de caja blanca "camino básico" sobre EstadisticasView.get():
- Control de permisos (sin autenticación y con editor).
- Cálculo de KPIs generales.
- Agrupación de noticias por autor y por mes.
- Datos para la gráfica pastel de usuarios.
- Próximos eventos (excluye los pasados y limita la consulta).
"""

from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from noticias.models import Evento, Noticia
from usuarios.models import Administrador, Editor, Usuario


def crear_admin(username="stats_admin", ci="03030300003", email="stats_admin@fti.cu"):
    usuario = Administrador.objects.create(
        username=username,
        email=email,
        ci=ci,
        is_staff=True,
        is_superuser=True,
    )
    usuario.set_password("Admin123!")
    usuario.save()
    return usuario


def crear_editor(username="stats_editor", ci="04040400004", email="stats_editor@fti.cu"):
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


def crear_noticia(autor, titulo, fecha):
    return Noticia.objects.create(
        titulo=titulo,
        imagen="noticias/test.png",
        contenido="Contenido de prueba con más de veinte caracteres.",
        fecha=fecha,
        autor=autor,
    )


def crear_evento(titulo, fecha_evento, encargado=None):
    return Evento.objects.create(
        titulo=titulo,
        fecha_evento=fecha_evento,
        objetivo="Objetivo del evento de prueba.",
        lugar="Aula 1",
        encargado=encargado,
    )


@pytest.mark.django_db
class TestEstadisticasAPI:
    def setup_method(self):
        self.client = APIClient()
        self.editor = crear_editor()
        self.admin = crear_admin()

    def test_sin_autenticar_devuelve_401(self):
        # Camino sin autenticación: IsAdminOEditor rechaza la petición.
        respuesta = self.client.get("/api/estadisticas/")
        assert respuesta.status_code == status.HTTP_401_UNAUTHORIZED

    def test_editor_puede_ver_estadisticas(self):
        # Camino autenticado con rol Editor.
        self.client.force_authenticate(user=self.editor)
        respuesta = self.client.get("/api/estadisticas/")
        assert respuesta.status_code == status.HTTP_200_OK

    def test_estadisticas_con_datos_completos(self):
        # Se crean datos en distintos meses y eventos pasados/futuros para
        # recorrer todas las consultas de EstadisticasView.get().
        self.client.force_authenticate(user=self.admin)
        hoy = timezone.now().date()

        crear_noticia(self.editor, "Noticia 1", hoy)
        crear_noticia(self.editor, "Noticia 2", hoy)
        crear_noticia(self.admin, "Noticia 3", hoy - timedelta(days=40))

        crear_evento("Evento futuro 1", hoy + timedelta(days=3), self.editor)
        crear_evento("Evento futuro 2", hoy + timedelta(days=1), self.admin)
        crear_evento("Evento pasado", hoy - timedelta(days=2), self.editor)

        respuesta = self.client.get("/api/estadisticas/")
        assert respuesta.status_code == status.HTTP_200_OK
        data = respuesta.data

        # KPIs generales.
        assert data["kpis"]["total_noticias"] == 3
        assert data["kpis"]["total_eventos"] == 3
        assert data["kpis"]["total_usuarios"] == 2
        assert data["kpis"]["total_editores"] == 1
        assert data["kpis"]["total_admins"] == 1

        # Noticias por autor ordenadas por total descendente.
        por_autor = data["noticias_por_autor"]
        assert por_autor[0]["autor__username"] == self.editor.username
        assert por_autor[0]["total"] == 2
        assert len(por_autor) == 2

        # Noticias agrupadas por mes.
        assert len(data["noticias_por_mes"]) >= 1
        assert all("mes" in item and "total" in item for item in data["noticias_por_mes"])
        assert sum(item["total"] for item in data["noticias_por_mes"]) == 3

        # Datos para la gráfica de usuarios.
        assert data["usuarios_pastel"] == [
            {"name": "Editores", "value": 1},
            {"name": "Administradores", "value": 1},
        ]

        # Próximos eventos: solo futuros y ordenados por fecha ascendente.
        titulos = [evento["titulo"] for evento in data["proximos_eventos"]]
        assert titulos == ["Evento futuro 2", "Evento futuro 1"]
        assert "Evento pasado" not in titulos

    def test_estadisticas_sin_datos(self):
        # Caminos vacíos de todos los cálculos.
        self.client.force_authenticate(user=self.editor)
        respuesta = self.client.get("/api/estadisticas/")
        assert respuesta.status_code == status.HTTP_200_OK
        data = respuesta.data
        assert data["kpis"]["total_noticias"] == 0
        assert data["kpis"]["total_eventos"] == 0
        # setup_method crea el editor autenticado y un administrador.
        assert data["kpis"]["total_usuarios"] == 2
        assert data["kpis"]["total_editores"] == 1
        assert data["kpis"]["total_admins"] == 1
        assert data["noticias_por_autor"] == []
        assert data["noticias_por_mes"] == []
        assert data["proximos_eventos"] == []
