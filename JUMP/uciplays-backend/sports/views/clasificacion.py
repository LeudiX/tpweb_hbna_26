import logging

from django.views.decorators.http import require_http_methods

from ..api_utils import (
    authenticate_request,
    display_datetime,
    error_from_body,
    json_error,
    json_response,
    parse_int,
    parse_json_body,
    record_audit,
)
from ..models import Equipo, Facultad, Sancion


logger = logging.getLogger(__name__)


def _sanction_dto(row):
    return {
        "id": row.id,
        "equipo_id": row.equipo_id,
        "equipo_nombre": row.equipo.nombre,
        "facultad_nombre": row.equipo.facultad.nombre,
        "deporte": row.equipo.deporte.nombre,
        "puntos_descontados": row.puntos_descontados,
        "motivo": row.motivo,
        "observaciones": row.observaciones,
        "fecha": display_datetime(row.fecha),
    }


@require_http_methods(["GET"])
def ranking(request):
    try:
        # La consulta SQL agregada vive en FacultadManager.obtener_ranking:
        # puntos de eventos más sanciones, con el mismo desempate alfabético.
        return json_response(Facultad.objects.obtener_ranking())
    except Exception:
        logger.exception("Error GET /ranking")
        return json_error("Error al obtener ranking", 500)


@require_http_methods(["GET", "POST"])
def sanciones(request):
    if request.method == "GET":
        try:
            rows = (
                Sancion.objects.select_related(
                    "equipo", "equipo__facultad", "equipo__deporte"
                )
                .order_by("-fecha")
            )
            return json_response([_sanction_dto(row) for row in rows])
        except Exception:
            logger.exception("Error GET /sanciones")
            return json_error("Error al obtener sanciones", 500)

    auth = authenticate_request(request)
    if auth:
        return auth
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid
    equipo_id = parse_int(body.get("equipo_id"))
    puntos = parse_int(body.get("puntos_descontados"))
    if not equipo_id:
        return json_error("equipo_id requerido", 400)
    if not puntos or puntos >= 0:
        return json_error("puntos_descontados debe ser un número negativo", 400)
    if not Equipo.objects.filter(pk=equipo_id).exists():
        return json_error("Equipo no encontrado", 404)
    try:
        row = Sancion.objects.create(
            equipo_id=equipo_id,
            puntos_descontados=puntos,
            motivo=body.get("motivo"),
            observaciones=body.get("observaciones"),
        )
        record_audit(
            request,
            "crear",
            "sancion",
            row.id,
            {"equipoId": equipo_id, "puntos": puntos},
        )
        return json_response({"message": "Creado", "id": row.id}, status=201)
    except Exception:
        logger.exception("Error POST /sanciones")
        return json_error("Error al crear sanción", 500)


@require_http_methods(["DELETE"])
def sancion(request, pk):
    auth = authenticate_request(request)
    if auth:
        return auth
    try:
        Sancion.objects.filter(pk=pk).delete()
        record_audit(request, "borrar", "sancion", pk)
        return json_response({"message": "Eliminado"})
    except Exception:
        logger.exception("Error DELETE /sanciones/:id")
        return json_error("Error al borrar sanción", 500)
