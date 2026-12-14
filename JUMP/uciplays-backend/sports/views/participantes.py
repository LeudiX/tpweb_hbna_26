import logging

from django.db import transaction
from django.db.models import Count
from django.views.decorators.http import require_http_methods

from ..api_utils import (
    authenticate_request,
    error_from_body,
    json_error,
    json_response,
    parse_int,
    parse_json_body,
    record_audit,
)
from ..models import Equipo, EventoParticipante, Integrante, Sancion


logger = logging.getLogger(__name__)


def _team_dto(row):
    return {
        "id": row.id,
        "nombre": row.nombre,
        "facultad": row.facultad.nombre,
        "deporte": row.deporte.nombre,
        "facultad_id": row.facultad_id,
        "deporte_id": row.deporte_id,
        "total_eventos": getattr(row, "total_eventos", 0) or 0,
    }


def _member_dto(row):
    return {
        "id": row.id,
        "nombre": row.nombre,
        "ci": row.ci,
        "matricula": row.matricula,
        "equipo_id": row.equipo_id,
        "equipo_nombre": row.equipo.nombre,
        "facultad_nombre": row.equipo.facultad.nombre,
        "deporte": row.equipo.deporte.nombre,
    }


@require_http_methods(["GET", "POST"])
def equipos(request):
    if request.method == "GET":
        try:
            rows = (
                Equipo.objects.select_related("facultad", "deporte")
                .annotate(total_eventos=Count("participaciones"))
                .order_by("facultad__nombre", "deporte__nombre", "nombre")
            )
            return json_response([_team_dto(row) for row in rows])
        except Exception:
            logger.exception("Error GET /equipos")
            return json_error("Error al obtener equipos", 500)

    auth = authenticate_request(request)
    if auth:
        return auth
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid
    nombre = str(body.get("nombre") or "").strip()
    facultad_id = parse_int(body.get("facultad_id"))
    deporte_id = parse_int(body.get("deporte_id"))
    if len(nombre) < 2:
        return json_error("El nombre debe tener al menos 2 caracteres", 400)
    if not facultad_id or not deporte_id:
        return json_error("facultad_id y deporte_id son requeridos", 400)
    if Equipo.objects.filter(
        facultad_id=facultad_id, deporte_id=deporte_id
    ).exists():
        return json_error(
            "Ya existe un equipo de esa facultad para ese deporte", 409
        )
    try:
        row = Equipo.objects.create(
            nombre=nombre,
            facultad_id=facultad_id,
            deporte_id=deporte_id,
        )
        record_audit(
            request,
            "crear",
            "equipo",
            row.id,
            {"nombre": nombre, "facultadId": facultad_id, "deporteId": deporte_id},
        )
        return json_response({"message": "Creado", "id": row.id}, status=201)
    except Exception:
        logger.exception("Error POST /equipos")
        return json_error("Error al crear equipo", 500)


@require_http_methods(["PUT", "DELETE"])
def equipo(request, pk):
    auth = authenticate_request(request)
    if auth:
        return auth

    if request.method == "PUT":
        body, ok = parse_json_body(request)
        invalid = error_from_body(ok)
        if invalid:
            return invalid
        nombre = str(body.get("nombre") or "").strip()
        facultad_id = parse_int(body.get("facultad_id"))
        deporte_id = parse_int(body.get("deporte_id"))
        if len(nombre) < 2:
            return json_error("El nombre debe tener al menos 2 caracteres", 400)
        if (
            facultad_id
            and deporte_id
            and Equipo.objects.filter(
                facultad_id=facultad_id, deporte_id=deporte_id
            )
            .exclude(pk=pk)
            .exists()
        ):
            return json_error(
                "Ya existe otro equipo de esa facultad para ese deporte", 409
            )
        try:
            Equipo.objects.filter(pk=pk).update(
                nombre=nombre,
                facultad_id=facultad_id,
                deporte_id=deporte_id,
            )
            record_audit(request, "editar", "equipo", pk, {"nombre": nombre})
            return json_response({"message": "Actualizado"})
        except Exception:
            logger.exception("Error PUT /equipos/:id")
            return json_error("Error al editar equipo", 500)

    try:
        total = EventoParticipante.objects.filter(equipo_id=pk).count()
        if total > 0:
            return json_error(f"El equipo tiene {total} encuentros asociados", 409)
        with transaction.atomic():
            Integrante.objects.filter(equipo_id=pk).delete()
            Sancion.objects.filter(equipo_id=pk).delete()
            Equipo.objects.filter(pk=pk).delete()
        record_audit(request, "borrar", "equipo", pk)
        return json_response({"message": "Eliminado"})
    except Exception:
        logger.exception("Error DELETE /equipos/:id")
        return json_error("Error al borrar equipo", 500)


@require_http_methods(["GET", "POST"])
def integrantes(request):
    if request.method == "GET":
        try:
            rows = Integrante.objects.select_related(
                "equipo", "equipo__facultad", "equipo__deporte"
            ).order_by("equipo__facultad__nombre", "equipo__nombre", "nombre")
            return json_response([_member_dto(row) for row in rows])
        except Exception:
            logger.exception("Error GET /integrantes")
            return json_error("Error al obtener integrantes", 500)

    auth = authenticate_request(request)
    if auth:
        return auth
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid
    nombre = str(body.get("nombre") or "").strip()
    ci = str(body.get("ci") or "").strip()
    matricula = str(body.get("matricula") or "").strip()
    equipo_id = parse_int(body.get("equipo_id"))
    if len(nombre) < 2:
        return json_error("Nombre inválido", 400)
    if not ci:
        return json_error("CI requerida", 400)
    if not matricula:
        return json_error("Matrícula requerida", 400)
    if not equipo_id:
        return json_error("equipo_id requerido", 400)
    if Integrante.objects.filter(ci=ci).exists():
        return json_error("Ya existe un integrante con esa CI", 409)
    if Integrante.objects.filter(matricula=matricula).exists():
        return json_error("Ya existe un integrante con esa matrícula", 409)
    try:
        row = Integrante.objects.create(
            nombre=nombre, ci=ci, matricula=matricula, equipo_id=equipo_id
        )
        record_audit(
            request,
            "crear",
            "integrante",
            row.id,
            {"nombre": nombre, "equipoId": equipo_id},
        )
        return json_response({"message": "Creado", "id": row.id}, status=201)
    except Exception:
        logger.exception("Error POST /integrantes")
        return json_error("Error al crear integrante", 500)


@require_http_methods(["GET", "PUT", "DELETE"])
def integrantes_equipo(request, equipo_id):
    if request.method != "GET":
        # En PUT y DELETE el identificador de la ruta es el del integrante
        # (PUT/DELETE /api/integrantes/:id).
        return _modificar_integrante(request, equipo_id)
    try:
        rows = (
            Integrante.objects.filter(equipo_id=equipo_id)
            .select_related("equipo", "equipo__facultad", "equipo__deporte")
            .order_by("nombre")
        )
        return json_response([_member_dto(row) for row in rows])
    except Exception:
        logger.exception("Error GET /integrantes/:equipo_id")
        return json_error("Error al obtener integrantes del equipo", 500)


def _modificar_integrante(request, pk):
    auth = authenticate_request(request)
    if auth:
        return auth
    if not Integrante.objects.filter(pk=pk).exists():
        return json_error("Integrante no encontrado", 404)

    if request.method == "PUT":
        body, ok = parse_json_body(request)
        invalid = error_from_body(ok)
        if invalid:
            return invalid
        nombre = str(body.get("nombre") or "").strip()
        ci = str(body.get("ci") or "").strip()
        matricula = str(body.get("matricula") or "").strip()
        if len(nombre) < 2:
            return json_error("Nombre inválido", 400)
        if not ci:
            return json_error("CI requerida", 400)
        if not matricula:
            return json_error("Matrícula requerida", 400)
        if Integrante.objects.filter(ci=ci).exclude(pk=pk).exists():
            return json_error("CI ya registrada en otro integrante", 409)
        if Integrante.objects.filter(matricula=matricula).exclude(pk=pk).exists():
            return json_error("Matrícula ya registrada en otro integrante", 409)
        try:
            Integrante.objects.filter(pk=pk).update(
                nombre=nombre, ci=ci, matricula=matricula
            )
            record_audit(request, "editar", "integrante", pk, {"nombre": nombre})
            return json_response({"message": "Actualizado"})
        except Exception:
            logger.exception("Error PUT /integrantes/:id")
            return json_error("Error al editar integrante", 500)

    try:
        Integrante.objects.filter(pk=pk).delete()
        record_audit(request, "borrar", "integrante", pk)
        return json_response({"message": "Eliminado"})
    except Exception:
        logger.exception("Error DELETE /integrantes/:id")
        return json_error("Error al borrar integrante", 500)
