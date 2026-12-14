from django.db import connection, models
from django.utils import timezone


class AuditoriaManager(models.Manager):
    def consultar_recientes(self, limite):
        """Consulta los registros de auditoría más recientes hasta el límite."""
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT * FROM auditoria ORDER BY fecha DESC LIMIT %s", [limite]
            )
            columns = [column[0] for column in cursor.description]
            return [dict(zip(columns, row)) for row in cursor.fetchall()]


class Usuario(models.Model):
    id = models.AutoField(primary_key=True)
    username = models.TextField(unique=True)
    password_hash = models.TextField()
    rol = models.TextField(default="admin")
    activo = models.BooleanField(default=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "usuarios"


class Auditoria(models.Model):
    id = models.AutoField(primary_key=True)
    usuario = models.ForeignKey(
        Usuario,
        db_column="usuario_id",
        related_name="auditorias",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )
    username = models.TextField(null=True, blank=True)
    accion = models.TextField()
    entidad = models.TextField()
    entidad_id = models.IntegerField(null=True, blank=True)
    detalles = models.TextField(null=True, blank=True)
    ip = models.TextField(null=True, blank=True)
    fecha = models.DateTimeField(default=timezone.now, null=True, blank=True)

    objects = AuditoriaManager()

    class Meta:
        db_table = "auditoria"
