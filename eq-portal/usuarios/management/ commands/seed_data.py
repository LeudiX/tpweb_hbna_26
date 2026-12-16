import base64
from datetime import timedelta

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone

from usuarios.models import Administrador, Editor, Usuario
from noticias.models import Noticia, Evento


# PNG 1x1 válido en base64 para las imágenes de prueba
TINY_PNG_B64 = (
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)


def tiny_png(name):
    return ContentFile(base64.b64decode(TINY_PNG_B64), name=name)


class Command(BaseCommand):
    help = "Pobla la base de datos con datos de prueba (usuarios, noticias y eventos)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Elimina noticias, eventos y usuarios existentes antes de sembrar.",
        )

    def handle(self, *args, **options):
        if options["reset"]:
            self.stdout.write("Eliminando datos existentes...")
            Noticia.objects.all().delete()
            Evento.objects.all().delete()
            Editor.objects.all().delete()
            Administrador.objects.all().delete()
            Usuario.objects.all().delete()

        admins = self.crear_admins()
        editores = self.crear_editores()
        autores = admins + editores

        self.crear_noticias(autores)
        self.crear_eventos(autores)

        self.stdout.write(self.style.SUCCESS("Datos de prueba creados correctamente."))

    # ---------- Usuarios ----------

    def crear_admins(self):
        datos = [
            ("admin1", "admin1@example.com", "01010100001", "Admin123!"),
            ("admin2", "admin2@example.com", "02020200002", "Admin123!"),
        ]
        admins = []
        for username, email, ci, password in datos:
            admin, creado = Administrador.objects.get_or_create(
                ci=ci,
                defaults={"username": username, "email": email},
            )
            if creado:
                admin.set_password(password)
                admin.is_staff = True
                admin.is_superuser = True
                admin.save()
                self.stdout.write(f"  Administrador creado: {username} / {password}")
            admins.append(admin)
        return admins

    def crear_editores(self):
        datos = [
            ("editor1", "editor1@example.com", "03030300003", "Editor123!"),
            ("editor2", "editor2@example.com", "04040400004", "Editor123!"),
            ("editor3", "editor3@example.com", "05050500005", "Editor123!"),
        ]
        editores = []
        for username, email, ci, password in datos:
            editor, creado = Editor.objects.get_or_create(
                ci=ci,
                defaults={"username": username, "email": email},
            )
            if creado:
                editor.set_password(password)
                editor.is_staff = True
                editor.is_superuser = False
                editor.save()
                self.stdout.write(f"  Editor creado: {username} / {password}")
            editores.append(editor)
        return editores

    # ---------- Noticias ----------

    def crear_noticias(self, autores):
        hoy = timezone.now().date()
        datos = [
            ("Nueva infraestructura de red en la FTI", "Se ha instalado nueva infraestructura...", 0),
            ("Convocatoria a proyectos estudiantiles", "Los estudiantes podrán presentar sus proyectos...", 1),
            ("Resultados del torneo de programación", "El equipo de la facultad obtuvo el primer lugar...", 2),
            ("Charla sobre ciberseguridad", "Expertos invitados hablarán sobre prácticas seguras...", 3),
            ("Actualización del portal web", "El portal ha sido renovado con nuevas funcionalidades...", 4),
            ("Feria de innovación tecnológica", "Se realizará la feria anual con expositores nacionales...", 5),
            ("Taller de Django y React", "Taller práctico para estudiantes de ingeniería...", 6),
            ("Nuevos laboratorios de cómputo", "Se inauguraron los laboratorios con equipos renovados...", 7),
        ]

        for i, (titulo, contenido, idx) in enumerate(datos):
            autor = autores[idx % len(autores)]
            fecha = hoy - timedelta(days=i)
            noticia, creado = Noticia.objects.get_or_create(
                titulo=titulo,
                defaults={
                    "contenido": contenido,
                    "fecha": fecha,
                    "autor": autor,
                },
            )
            if creado:
                noticia.imagen.save(f"seed_noticia_{i}.png", tiny_png(f"seed_noticia_{i}.png"), save=True)
                self.stdout.write(f"  Noticia creada: {titulo}")

    # ---------- Eventos ----------

    def crear_eventos(self, encargados):
        hoy = timezone.now().date()
        datos = [
            ("Conferencia de Inteligencia Artificial", "Divulgar avances en IA aplicada.", "Auditorio principal", 3),
            ("Hackathon FTI 2025", "Fomentar el desarrollo colaborativo de soluciones.", "Laboratorio 2", 5),
            ("Taller de Git y GitHub", "Enseñar control de versiones al estudiantado.", "Aula 105", 7),
            ("Seminario de bases de datos", "Profundizar en PostgreSQL y optimización.", "Aula 203", 10),
            ("Jornada de puertas abiertas", "Mostrar la oferta académica a nuevos estudiantes.", "Facultad FTI", 12),
            ("Curso de Docker básico", "Introducir la contenerización de aplicaciones.", "Laboratorio 3", 15),
            ("Mesa redonda de emprendimiento", "Compartir experiencias con egresados.", "Sala de conferencias", 18),
            ("Competencia de robótica", "Promover proyectos de robótica entre estudiantes.", "Gimnasio", 20),
        ]

        for i, (titulo, objetivo, lugar, dias) in enumerate(datos):
            encargado = encargados[i % len(encargados)]
            fecha_evento = hoy + timedelta(days=dias)
            evento, creado = Evento.objects.get_or_create(
                titulo=titulo,
                defaults={
                    "objetivo": objetivo,
                    "lugar": lugar,
                    "fecha_evento": fecha_evento,
                    "encargado": encargado,
                },
            )
            if creado:
                self.stdout.write(f"  Evento creado: {titulo}")