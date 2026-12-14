import mimetypes
from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404


def _serve(root, asset_path):
    base = Path(root).resolve()
    target = (base / asset_path).resolve()
    try:
        target.relative_to(base)
    except ValueError as exc:
        raise Http404 from exc
    if not target.is_file():
        raise Http404
    content_type, _ = mimetypes.guess_type(str(target))
    return FileResponse(target.open("rb"), content_type=content_type)


def jump_asset(request, asset_path):
    """Hojas de estilo y scripts del frontend (/jump/...)."""
    return _serve(settings.FRONTEND_ROOT, asset_path)


def logo_asset(request, asset_path):
    """Logotipos y favicon (/assets/...)."""
    return _serve(settings.ASSET_ROOT, asset_path)


def faculty_image(request, asset_path):
    """Imágenes de las facultades (/img/...)."""
    return _serve(settings.IMAGE_ROOT, asset_path)
