import base64
from datetime import timedelta

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone

from usuarios.models import Administrador, Editor, Usuario
from noticias.models import Noticia, Evento


TINY_PNG_B64 = (
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)


def tiny_png(name):
    return ContentFile(base64.b64decode(TINY_PNG_B64), name=name)


class Command(BaseCommand):
    help = "Pobla la BD con datos de prueba. Permite indicar cantidades."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Borra datos existentes antes de sembrar.")
        parser.add_argument("--admins", type=int, default=2, help="Cantidad de administradores.")
        parser.add_argument("--editores", type=int, default=3, help="Cantidad de editores.")
        parser.add_argument("--noticias", type=int, default=12, help="Cantidad de noticias.")
        parser.add_argument("--eventos", type=int, default=12, help="Cantidad de eventos.")

    def handle(self, *args, **options):
        if options["reset"]:
            Noticia.objects.all().delete()
            Evento.objects.all().delete()
            Editor.objects.all().delete()
            Administrador.objects.all().delete()
            Usuario.objects.all().delete()
            self.stdout.write("Datos existentes eliminados.")

        admins = self.crear_usuarios(Administrador, options["admins"], "admin", "Admin123!")
        editores = self.crear_usuarios(Editor, options["editores"], "editor", "Editor123!")
        autores = admins + editores

        self.crear_noticias(options["noticias"], autores)
        self.crear_eventos(options["eventos"], autores)

        self.stdout.write(self.style.SUCCESS("Datos de prueba creados correctamente."))

    def crear_usuarios(self, modelo, cantidad, prefijo, password):
        creados = []
        for i in range(1, cantidad + 1):
            ci = f"{(i + (0 if prefijo == 'admin' else 10000)):011d}"  # 11 dígitos únicos
            username = f"{prefijo}{i}"
            email = f"{prefijo}{i}@example.com"

            usuario = Usuario.objects.filter(ci=ci).first()
            if not usuario:
                usuario = modelo(username=username, email=email, ci=ci)
                usuario.set_password(password)
                usuario.is_staff = True
                usuario.is_superuser = (modelo is Administrador)
                usuario.save()
                self.stdout.write(f"  {prefijo} creado: {username} / {password} (CI {ci})")

            creados.append(modelo.objects.get(ci=ci))
        return creados

    def crear_noticias(self, cantidad, autores):
        hoy = timezone.now().date()
        for i in range(1, cantidad + 1):
            titulo = f"Noticia de prueba #{i}"
            if Noticia.objects.filter(titulo=titulo).exists():
                continue

            noticia = Noticia(
                titulo=titulo,
                contenido=f"Contenido de prueba para la noticia número {i}. " * 2,
                fecha=hoy - timedelta(days=i % 30),
                autor=autores[i % len(autores)],
            )
            noticia.imagen.save(f"seed_noticia_{i}.png", tiny_png(f"seed_noticia_{i}.png"), save=True)
            self.stdout.write(f"  Noticia creada: {titulo}")

    def crear_eventos(self, cantidad, encargados):
        hoy = timezone.now().date()
        for i in range(1, cantidad + 1):
            titulo = f"Evento de prueba #{i}"
            if Evento.objects.filter(titulo=titulo).exists():
                continue

            Evento.objects.create(
                titulo=titulo,
                objetivo=f"Objetivo de prueba para el evento número {i}.",
                lugar=f"Sala {i}",
                fecha_evento=hoy + timedelta(days=i),
                encargado=encargados[i % len(encargados)],
            )
            self.stdout.write(f"  Evento creado: {titulo}")