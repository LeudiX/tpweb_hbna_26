from django.urls import include, path, re_path

from sports.views import paginas, recursos


urlpatterns = [
    path("api/", include("sports.urls")),
    path("jump", paginas.jump_index, name="jump-index-no-slash"),
    path("jump/", paginas.jump_index, name="jump-index"),
    re_path(r"^jump/frontend/html/(?P<name>[\w-]+)\.html$", paginas.page, name="jump-page"),
    re_path(r"^jump/(?P<asset_path>.+)$", recursos.jump_asset, name="jump-asset"),
    re_path(r"^assets/(?P<asset_path>.+)$", recursos.logo_asset, name="logo-asset"),
    re_path(r"^img/(?P<asset_path>.+)$", recursos.faculty_image, name="faculty-image"),
]
