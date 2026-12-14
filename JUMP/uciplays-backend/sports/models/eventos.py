from django.core.exceptions import ValidationError
from django.db import models, transaction

from .catalogos import Deporte
from .participantes import Equipo


def _equipo_id_entero(valor):
    """Devuelve el identificador como entero o None si no es válido."""
    if isinstance(valor, bool):
        return None
    if isinstance(valor, int):
        return valor
    if isinstance(valor, str) and valor.strip().isdigit():
        return int(valor.strip())
    return None


class EventoManager(models.Manager):
    def validar_participantes(self, participantes):
        """Valida que los equipos indicados existan y no se repitan.

        Recibe la lista de participantes de la petición ({"equipo_id": ...})
        y devuelve los identificadores de equipo en el mismo orden. Lanza
        ValidationError si un participante está mal formado, si un equipo se
        repite o si alguno no existe.
        """
        equipos = []
        for participante in participantes:
            equipo_id = None
            if isinstance(participante, dict):
                equipo_id = _equipo_id_entero(participante.get("equipo_id"))
            if equipo_id is None:
                raise ValidationError(
                    "Cada participante debe indicar un equipo_id entero"
                )
            if equipo_id in equipos:
                raise ValidationError("Un equipo aparece más de una vez")
            equipos.append(equipo_id)

        existentes = set(
            Equipo.objects.filter(pk__in=equipos).values_list("id", flat=True)
        )
        if len(existentes) != len(equipos):
            raise ValidationError("Uno o más equipos no existen")
        return equipos

    def crear_con_participantes(self, deporte_id, datos, equipos):
        """Guarda la programación y las participaciones en una transacción."""
        with transaction.atomic():
            evento = self.create(deporte_id=deporte_id, **datos)
            for equipo_id in equipos:
                EventoParticipante.objects.create(
                    evento=evento, equipo_id=equipo_id, posicion=None, puntos=0
                )
        return evento

    def editar_con_participantes(self, pk, datos, equipos, deporte_id):
        """Actualiza el encuentro y conserva los resultados de los equipos
        que siguen inscritos.

        Si no se indica deporte_id se mantiene la disciplina actual. Lanza
        Evento.DoesNotExist si el encuentro no existe.
        """
        with transaction.atomic():
            evento = self.select_for_update().get(pk=pk)
            campos = dict(datos)
            if deporte_id:
                campos["deporte_id"] = deporte_id
            self.filter(pk=pk).update(**campos)

            EventoParticipante.objects.filter(evento_id=pk).exclude(
                equipo_id__in=equipos
            ).delete()
            inscritos = set(
                EventoParticipante.objects.filter(evento_id=pk).values_list(
                    "equipo_id", flat=True
                )
            )
            for equipo_id in equipos:
                if equipo_id not in inscritos:
                    EventoParticipante.objects.create(
                        evento_id=pk, equipo_id=equipo_id, posicion=None, puntos=0
                    )
        return evento


class Evento(models.Model):
    id = models.AutoField(primary_key=True)
    deporte = models.ForeignKey(
        Deporte,
        db_column="deporte_id",
        related_name="eventos",
        on_delete=models.PROTECT,
    )
    fecha = models.TextField(null=True, blank=True)
    hora = models.TextField(null=True, blank=True)
    lugar = models.TextField(null=True, blank=True)
    estado = models.TextField(default="pendiente", null=True, blank=True)
    detalles = models.TextField(default="", null=True, blank=True)

    objects = EventoManager()

    class Meta:
        db_table = "eventos"


class EventoParticipante(models.Model):
    PUNTOS_POR_POSICION = {1: 31, 2: 15, 3: 7, 4: 2, 5: 1}

    id = models.AutoField(primary_key=True)
    evento = models.ForeignKey(
        Evento,
        db_column="evento_id",
        related_name="participaciones",
        on_delete=models.CASCADE,
    )
    equipo = models.ForeignKey(
        Equipo,
        db_column="equipo_id",
        related_name="participaciones",
        on_delete=models.PROTECT,
    )
    posicion = models.IntegerField(null=True, blank=True)
    puntos = models.IntegerField(default=0, null=True, blank=True)

    class Meta:
        db_table = "evento_participantes"
        constraints = [
            models.UniqueConstraint(
                fields=("evento", "equipo"),
                name="uq_evento_participante_equipo",
            )
        ]

    def asignar_posicion(self, posicion):
        """Asigna la posición y calcula los puntos del equipo."""
        self.posicion = posicion
        if isinstance(posicion, bool):
            self.puntos = 0
        else:
            self.puntos = self.PUNTOS_POR_POSICION.get(posicion, 0)
