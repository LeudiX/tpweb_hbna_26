from django.http import Http404, HttpResponseRedirect
from django.shortcuts import render


# Páginas de templates/sports que se pueden solicitar por nombre en
# /jump/frontend/html/<nombre>.html. Todas extienden base.html.
PAGINAS = {
    "index": "sports/index.html",
    "cartelera": "sports/cartelera.html",
    "estadisticas": "sports/estadisticas.html",
    "ranking": "sports/ranking.html",
    "admin": "sports/admin.html",
}


def page(request, name):
    """Renderiza la plantilla de página solicitada."""
    template = PAGINAS.get(name)
    if template is None:
        raise Http404
    return render(request, template, {"pagina_activa": name})


def jump_index(request):
    """Redirige a la portada."""
    return HttpResponseRedirect("/jump/frontend/html/index.html")
