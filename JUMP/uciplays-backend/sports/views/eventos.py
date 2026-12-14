import logging

from django.core.exceptions import ValidationError
from django.db import transaction
from django.views.decorators.http import require_http_methods

from ..api_utils import (
    authenticate_request,
    error_from_body,
    json_error,
    json_response,
    parse_json_body,
    record_audit,
)
from ..models import Deporte, Evento, EventoParticipante
from ..resultados import ErrorResultado, guardar_resultados


logger = logging.getLogger(__name__)


def _exception_response(message, exception):
    logger.exception(message)
    return json_error(str(exception), 500)


def _participant_dto(row):
    return {
        "id": row.id,
        "equipo_id": row.equipo_id,
        "equipo_nombre": row.equipo.nombre or None,
        "facultad": row.equipo.facultad.nombre or None,
        "deporte": row.equipo.deporte.nombre or None,
        "posicion": row.posicion,
        "puntos": row.puntos if row.puntos is not None else 0,
    }


def _event_dto(row):
    participants = (
        row.participaciones.select_related(
            "equipo", "equipo__facultad", "equipo__deporte"
        )
        .all()
    )
    participants = sorted(
        participants,
        key=lambda item: (
            item.posicion if item.posicion is not None else 999,
            item.equipo.nombre,
        ),
    )
    return {
        "id": row.id,
        "deporte_id": row.deporte_id,
        "deporte": row.deporte.nombre,
        "fecha": row.fecha,
        "hora": row.hora,
        "lugar": row.lugar,
        "estado": row.estado,
        "detalles": row.detalles,
        "participantes": [_participant_dto(item) for item in participants],
    }


def _datos_evento(body):
    return {
        "fecha": body.get("fecha") or None,
        "hora": body.get("hora") or None,
        "lugar": body.get("lugar") or None,
        "estado": body.get("estado") or "pendiente",
        "detalles": body.get("detalles") or "",
    }


def _participantes(body):
    participantes = body.get("participantes")
    return participantes if isinstance(participantes, list) else []


def _buscar_deporte(deporte_id):
    try:
        return Deporte.objects.filter(pk=deporte_id).first()
    except (TypeError, ValueError):
        return None


@require_http_methods(["GET", "POST"])
def eventos(request):
    if request.method == "GET":
        try:
            rows = Evento.objects.select_related("deporte").order_by("fecha", "hora")
            estado = request.GET.get("estado")
            if estado:
                rows = rows.filter(estado=estado)
            return json_response([_event_dto(row) for row in rows])
        except Exception as exc:
            return _exception_response("Error GET /eventos", exc)

    return _crear_evento(request)


def _crear_evento(request):
    """Reúne el deporte y los equipos y crea Evento y EventoParticipante
    dentro de una transacción (HU-6)."""
    auth = authenticate_request(request)
    if auth:
        return auth
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid
    deporte_id = body.get("deporte_id")
    participantes = _participantes(body)
    if not deporte_id:
        return json_error("deporte_id requerido", 400)
    if len(participantes) < 2:
        return json_error("Se requieren al menos 2 participantes", 400)
    deporte = _buscar_deporte(deporte_id)
    if deporte is None:
        return json_error("Deporte no encontrado", 400)
    try:
        equipos = Evento.objects.validar_participantes(participantes)
    except ValidationError as exc:
        return json_error(exc.messages[0], 400)
    try:
        row = Evento.objects.crear_con_participantes(
            deporte.id, _datos_evento(body), equipos
        )
        record_audit(
            request,
            "crear",
            "evento",
            row.id,
            {"deporte_id": deporte_id, "participantes": len(participantes)},
        )
        return json_response({"message": "Creado", "id": row.id}, status=201)
    except Exception as exc:
        return _exception_response("Error POST /eventos", exc)


@require_http_methods(["GET", "PUT", "DELETE"])
def evento(request, pk):
    if request.method == "GET":
        try:
            row = Evento.objects.select_related("deporte").filter(pk=pk).first()
            if row is None:
                return json_error("Encuentro no encontrado", 404)
            return json_response(_event_dto(row))
        except Exception as exc:
            return _exception_response("Error GET /eventos/:id", exc)

    auth = authenticate_request(request)
    if auth:
        return auth
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid

    if request.method == "PUT":
        try:
            equipos = Evento.objects.validar_participantes(_participantes(body))
        except ValidationError as exc:
            return json_error(exc.messages[0], 400)
        try:
            Evento.objects.editar_con_participantes(
                pk, _datos_evento(body), equipos, body.get("deporte_id")
            )
            record_audit(
                request,
                "editar",
                "evento",
                pk,
                {"deporte_id": body.get("deporte_id")},
            )
            return json_response({"message": "Actualizado"})
        except Evento.DoesNotExist:
            return json_error("Encuentro no encontrado", 404)
        except Exception as exc:
            return _exception_response("Error PUT /eventos/:id", exc)

    try:
        with transaction.atomic():
            EventoParticipante.objects.filter(evento_id=pk).delete()
            Evento.objects.filter(pk=pk).delete()
        record_audit(request, "borrar", "evento", pk)
        return json_response({"message": "Eliminado"})
    except Exception as exc:
        return _exception_response("Error DELETE /eventos/:id", exc)


@require_http_methods(["POST"])
def iniciar_evento(request, pk):
    auth = authenticate_request(request)
    if auth:
        return auth
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid
    try:
        Evento.objects.filter(pk=pk).update(
            estado="en curso",
            fecha=body.get("fecha"),
            hora=body.get("hora"),
        )
        record_audit(
            request,
            "iniciar",
            "evento",
            pk,
            {"fecha": body.get("fecha"), "hora": body.get("hora")},
        )
        return json_response({"message": "Encuentro iniciado"})
    except Exception as exc:
        return _exception_response("Error POST /eventos/:id/iniciar", exc)


@require_http_methods(["POST"])
def registrar_resultado(request, pk):
    """Autentica la solicitud, delega en guardar_resultados y traduce el
    resultado a una respuesta HTTP (HU-8)."""
    auth = authenticate_request(request)
    if auth:
        return auth
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid
    results = body.get("resultados")
    results = results if isinstance(results, list) else []

    try:
        guardar_resultados(pk, results)
    except ErrorResultado as exc:
        return json_error(exc.mensaje, exc.estado)
    except Exception as exc:
        return _exception_response("Error POST /eventos/:id/resultado", exc)
    record_audit(
        request,
        "finalizar",
        "evento",
        pk,
        {"resultados": len(results)},
    )
    return json_response({"message": "Resultado guardado y encuentro finalizado"})
