from io import StringIO
import logging

from django.core.management import call_command
from django.http import HttpResponse
from django.utils import timezone
from django.views.decorators.http import require_http_methods

from ..api_utils import authenticate_request, json_error, json_response, parse_int
from ..models import Auditoria


logger = logging.getLogger(__name__)


@require_http_methods(["GET"])
def auditoria(request):
    auth = authenticate_request(request, allowed_roles=["admin"])
    if auth:
        return auth
    limit = parse_int(request.GET.get("limite"), default=100) or 100
    try:
        return json_response(Auditoria.objects.consultar_recientes(limit))
    except Exception:
        logger.exception("Error GET /auditoria")
        return json_error("Error al obtener auditoría", 500)


@require_http_methods(["GET"])
def backup(request):
    auth = authenticate_request(request, allowed_roles=["admin"])
    if auth:
        return auth
    date_suffix = timezone.now().date().isoformat()

    try:
        output = StringIO()
        call_command(
            "dumpdata", "sports", database="default", indent=2, stdout=output
        )
        response = HttpResponse(
            output.getvalue(), content_type="application/json; charset=utf-8"
        )
        response["Content-Disposition"] = (
            f'attachment; filename="uciplays-backup-{date_suffix}.json"'
        )
        return response
    except Exception:
        logger.exception("Error al generar la copia de seguridad")
        return json_error("No se pudo generar la copia de seguridad", 500)
