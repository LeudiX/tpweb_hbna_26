import logging

from django.db import transaction
from django.db.models import Count
from django.views.decorators.http import require_http_methods

from ..api_utils import (
    authenticate_request,
    error_from_body,
    json_error,
    json_response,
    parse_json_body,
    record_audit,
)
from ..models import Deporte, Equipo, Facultad


logger = logging.getLogger(__name__)


def _faculty_dto(row):
    return {
        "id": row.id,
        "nombre": row.nombre,
        "logo_url": row.logo_url,
        "total_equipos": getattr(row, "total_equipos", 0) or 0,
    }


def _sport_dto(row):
    return {
        "id": row.id,
        "nombre": row.nombre,
        "total_equipos": getattr(row, "total_equipos", 0) or 0,
    }


@require_http_methods(["GET", "POST"])
def facultades(request):
    if request.method == "GET":
        try:
            rows = Facultad.objects.annotate(
                total_equipos=Count("equipos")
            ).order_by("nombre")
            return json_response([_faculty_dto(row) for row in rows])
        except Exception:
            logger.exception("Error GET /facultades")
            return json_error("Error al obtener facultades", 500)

    auth = authenticate_request(request)
    if auth:
        return auth
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid
    nombre = str(body.get("nombre") or "").strip()
    if len(nombre) < 2:
        return json_error("El nombre debe tener al menos 2 caracteres", 400)
    if Facultad.objects.filter(nombre__iexact=nombre).exists():
        return json_error("Ya existe una facultad con ese nombre", 409)
    try:
        row = Facultad.objects.create(nombre=nombre, logo_url=body.get("logo_url"))
        record_audit(request, "crear", "facultad", row.id, {"nombre": nombre})
        return json_response(
            {"message": "Creado", "id": row.id, "nombre": nombre}, status=201
        )
    except Exception:
        logger.exception("Error POST /facultades")
        return json_error("Error al crear facultad", 500)


@require_http_methods(["GET", "PUT", "DELETE"])
def facultad(request, pk):
    if request.method == "GET":
        if int(pk) == 0:
            return json_error("ID inválido", 400)
        try:
            row = Facultad.objects.filter(pk=pk).first()
            if row is None:
                return json_error("Facultad no encontrada", 404)
            return json_response(_faculty_dto(row))
        except Exception:
            logger.exception("Error GET /facultades/:id")
            return json_error("Error al obtener facultad", 500)

    auth = authenticate_request(request)
    if auth:
        return auth

    if request.method == "PUT":
        body, ok = parse_json_body(request)
        invalid = error_from_body(ok)
        if invalid:
            return invalid
        nombre = str(body.get("nombre") or "").strip()
        if len(nombre) < 2:
            return json_error("El nombre debe tener al menos 2 caracteres", 400)
        if Facultad.objects.filter(nombre__iexact=nombre).exclude(pk=pk).exists():
            return json_error("Ya existe otra facultad con ese nombre", 409)
        try:
            Facultad.objects.filter(pk=pk).update(
                nombre=nombre, logo_url=body.get("logo_url")
            )
            record_audit(request, "editar", "facultad", pk, {"nombre": nombre})
            return json_response({"message": "Actualizado"})
        except Exception:
            logger.exception("Error PUT /facultades/:id")
            return json_error("Error al editar facultad", 500)

    cascade = request.GET.get("cascade") == "true"
    try:
        total = Equipo.objects.filter(facultad_id=pk).count()
        if total > 0 and not cascade:
            return json_error(
                f"La facultad tiene {total} equipos. Usa cascade=true para borrarla con ellos.",
                409,
            )
        Facultad.objects.eliminar_con_equipos(pk, cascade)
        record_audit(request, "borrar", "facultad", pk, {"cascade": cascade})
        return json_response({"message": "Eliminado", "cascade": cascade})
    except Exception:
        logger.exception("Error DELETE /facultades/:id")
        return json_error("Error al borrar facultad", 500)


@require_http_methods(["GET", "POST"])
def deportes(request):
    if request.method == "GET":
        try:
            rows = Deporte.objects.annotate(
                total_equipos=Count("equipos")
            ).order_by("nombre")
            return json_response([_sport_dto(row) for row in rows])
        except Exception:
            logger.exception("Error GET /deportes")
            return json_error("Error al obtener deportes", 500)

    auth = authenticate_request(request)
    if auth:
        return auth
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid
    nombre = str(body.get("nombre") or "").strip()
    if len(nombre) < 2:
        return json_error("El nombre debe tener al menos 2 caracteres", 400)
    if Deporte.objects.filter(nombre__iexact=nombre).exists():
        return json_error("Ya existe un deporte con ese nombre", 409)
    try:
        with transaction.atomic():
            row = Deporte.objects.create(nombre=nombre)
            faculties = Facultad.objects.order_by("id")
            for faculty in faculties:
                Equipo.objects.create(
                    nombre=f"{faculty.nombre} {nombre}",
                    facultad=faculty,
                    deporte=row,
                )
        record_audit(
            request,
            "crear",
            "deporte",
            row.id,
            {"nombre": nombre, "equipos": faculties.count()},
        )
        return json_response(
            {
                "message": "Creado",
                "id": row.id,
                "nombre": nombre,
                "equipos": faculties.count(),
            },
            status=201,
        )
    except Exception:
        logger.exception("Error POST /deportes")
        return json_error("Error al crear deporte", 500)


@require_http_methods(["PUT", "DELETE"])
def deporte(request, pk):
    auth = authenticate_request(request)
    if auth:
        return auth

    if request.method == "PUT":
        body, ok = parse_json_body(request)
        invalid = error_from_body(ok)
        if invalid:
            return invalid
        nombre = str(body.get("nombre") or "").strip()
        if len(nombre) < 2:
            return json_error("Nombre inválido", 400)
        if Deporte.objects.filter(nombre__iexact=nombre).exclude(pk=pk).exists():
            return json_error("Ya existe otro deporte con ese nombre", 409)
        try:
            Deporte.objects.filter(pk=pk).update(nombre=nombre)
            record_audit(request, "editar", "deporte", pk, {"nombre": nombre})
            return json_response({"message": "Actualizado"})
        except Exception:
            logger.exception("Error PUT /deportes/:id")
            return json_error("Error al editar deporte", 500)

    try:
        total = Equipo.objects.filter(deporte_id=pk).count()
        if total > 0:
            return json_error(
                f"No se puede borrar: hay {total} equipos asociados", 409
            )
        Deporte.objects.filter(pk=pk).delete()
        record_audit(request, "borrar", "deporte", pk)
        return json_response({"message": "Eliminado"})
    except Exception:
        logger.exception("Error DELETE /deportes/:id")
        return json_error("Error al borrar deporte", 500)
