from django.urls import re_path

from .views import catalogos, clasificacion, cuentas, eventos, participantes, sistema


urlpatterns = [
    re_path(r"^ranking/?$", clasificacion.ranking, name="ranking"),
    re_path(r"^facultades/?$", catalogos.facultades, name="facultades"),
    re_path(r"^facultades/(?P<pk>\d+)/?$", catalogos.facultad, name="facultad"),
    re_path(r"^eventos/?$", eventos.eventos, name="eventos"),
    re_path(r"^eventos/(?P<pk>\d+)/iniciar/?$", eventos.iniciar_evento, name="iniciar-evento"),
    re_path(r"^eventos/(?P<pk>\d+)/resultado/?$", eventos.registrar_resultado, name="resultado-evento"),
    re_path(r"^eventos/(?P<pk>\d+)/?$", eventos.evento, name="evento"),
    re_path(r"^sanciones/?$", clasificacion.sanciones, name="sanciones"),
    re_path(r"^sanciones/(?P<pk>\d+)/?$", clasificacion.sancion, name="sancion"),
    re_path(r"^integrantes/?$", participantes.integrantes, name="integrantes"),
    re_path(r"^integrantes/(?P<equipo_id>\d+)/?$", participantes.integrantes_equipo, name="integrantes-equipo"),
    re_path(r"^deportes/?$", catalogos.deportes, name="deportes"),
    re_path(r"^deportes/(?P<pk>\d+)/?$", catalogos.deporte, name="deporte"),
    re_path(r"^equipos/?$", participantes.equipos, name="equipos"),
    re_path(r"^equipos/(?P<pk>\d+)/?$", participantes.equipo, name="equipo"),
    re_path(r"^auth/login/?$", cuentas.login, name="auth-login"),
    re_path(r"^auth/logout/?$", cuentas.logout, name="auth-logout"),
    re_path(r"^auth/me/?$", cuentas.me, name="auth-me"),
    re_path(r"^auditoria/?$", sistema.auditoria, name="auditoria"),
    re_path(r"^backup/?$", sistema.backup, name="backup"),
]
