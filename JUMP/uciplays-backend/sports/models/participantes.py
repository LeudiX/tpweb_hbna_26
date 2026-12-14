from django.db import models
from django.utils import timezone

from .catalogos import Deporte, Facultad


class Equipo(models.Model):
    id = models.AutoField(primary_key=True)
    nombre = models.TextField()
    facultad = models.ForeignKey(
        Facultad,
        db_column="facultad_id",
        related_name="equipos",
        on_delete=models.PROTECT,
    )
    deporte = models.ForeignKey(
        Deporte,
        db_column="deporte_id",
        related_name="equipos",
        on_delete=models.PROTECT,
    )

    class Meta:
        db_table = "equipos"
        constraints = [
            models.UniqueConstraint(
                fields=("facultad", "deporte"),
                name="uq_equipo_facultad_deporte",
            )
        ]


class Integrante(models.Model):
    id = models.AutoField(primary_key=True)
    nombre = models.TextField()
    ci = models.TextField(unique=True)
    matricula = models.TextField(unique=True)
    equipo = models.ForeignKey(
        Equipo,
        db_column="equipo_id",
        related_name="integrantes",
        on_delete=models.PROTECT,
    )

    class Meta:
        db_table = "integrantes"


class Sancion(models.Model):
    id = models.AutoField(primary_key=True)
    equipo = models.ForeignKey(
        Equipo,
        db_column="equipo_id",
        related_name="sanciones",
        on_delete=models.PROTECT,
    )
    puntos_descontados = models.IntegerField()
    motivo = models.TextField(null=True, blank=True)
    observaciones = models.TextField(null=True, blank=True)
    fecha = models.DateTimeField(default=timezone.now, null=True, blank=True)

    class Meta:
        db_table = "sanciones"
