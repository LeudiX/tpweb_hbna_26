import logging
import time

import bcrypt
import jwt
from django.conf import settings
from django.views.decorators.http import require_http_methods

from ..api_utils import (
    authenticate_request,
    error_from_body,
    json_error,
    json_response,
    parse_json_body,
    record_audit,
)
from ..models import Usuario


logger = logging.getLogger(__name__)


@require_http_methods(["POST"])
def login(request):
    body, ok = parse_json_body(request)
    invalid = error_from_body(ok)
    if invalid:
        return invalid
    username = body.get("username")
    password = body.get("password")
    if not username or not password:
        return json_error("Usuario y contraseña requeridos", 400)
    try:
        user = Usuario.objects.filter(username=username).first()
        if user is None:
            return json_error("Credenciales incorrectas", 401)
        if not user.activo:
            return json_error("Usuario inactivo", 403)
        try:
            password_ok = bcrypt.checkpw(
                str(password).encode("utf-8"),
                user.password_hash.encode("utf-8"),
            )
        except (ValueError, TypeError):
            password_ok = False
        if not password_ok:
            return json_error("Credenciales incorrectas", 401)

        user_data = {"id": user.id, "username": user.username, "rol": user.rol}
        now = int(time.time())
        token = jwt.encode(
            {**user_data, "iat": now, "exp": now + 3600},
            settings.JWT_SECRET,
            algorithm="HS256",
        )
        request.authenticated_user = user_data
        record_audit(request, "login", "usuario", user.id, {"username": user.username})
        return json_response({"token": token, "user": user_data})
    except Exception:
        logger.exception("Error POST /auth/login")
        return json_error("Error al autenticar", 500)


@require_http_methods(["POST"])
def logout(request):
    auth = authenticate_request(request)
    if auth:
        return auth
    user = request.authenticated_user
    record_audit(
        request,
        "logout",
        "usuario",
        user.get("id"),
        {"username": user.get("username")},
    )
    return json_response({"message": "Logout registrado"})


@require_http_methods(["GET"])
def me(request):
    auth = authenticate_request(request)
    if auth:
        return auth
    return json_response({"user": request.authenticated_user})
