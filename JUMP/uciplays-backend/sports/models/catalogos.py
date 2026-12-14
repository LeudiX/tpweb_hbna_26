from django.db import connection, models, transaction


class FacultadManager(models.Manager):
    def obtener_ranking(self):
        """Consulta y ordena las posiciones por facultad.

        Reúne medallas, puntos de eventos y descuentos por sanciones, con el
        mismo desempate alfabético del ranking vigente.
        """
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT
                    f.id,
                    f.nombre,
                    f.logo_url,
                    COALESCE(SUM(CASE WHEN ep.posicion = 1 THEN 1 ELSE 0 END), 0) AS oros,
                    COALESCE(SUM(CASE WHEN ep.posicion = 2 THEN 1 ELSE 0 END), 0) AS platas,
                    COALESCE(SUM(CASE WHEN ep.posicion = 3 THEN 1 ELSE 0 END), 0) AS bronces,
                    COALESCE(SUM(CASE WHEN ep.posicion = 4 THEN 1 ELSE 0 END), 0) AS cuarto,
                    COALESCE(SUM(CASE WHEN ep.posicion = 5 THEN 1 ELSE 0 END), 0) AS quinto,
                    COALESCE(SUM(ep.puntos), 0) AS puntos_eventos,
                    COALESCE((
                        SELECT SUM(s.puntos_descontados)
                        FROM sanciones s
                        JOIN equipos eq ON eq.id = s.equipo_id
                        WHERE eq.facultad_id = f.id
                    ), 0) AS puntos_sanciones,
                    COALESCE(SUM(ep.puntos), 0) + COALESCE((
                        SELECT SUM(s.puntos_descontados)
                        FROM sanciones s
                        JOIN equipos eq ON eq.id = s.equipo_id
                        WHERE eq.facultad_id = f.id
                    ), 0) AS puntos
                FROM facultades f
                LEFT JOIN equipos e ON e.facultad_id = f.id
                LEFT JOIN evento_participantes ep ON ep.equipo_id = e.id
                GROUP BY f.id, f.nombre, f.logo_url
                ORDER BY puntos DESC, f.nombre ASC
                """
            )
            fields = [column[0] for column in cursor.description]
            rows = [dict(zip(fields, row)) for row in cursor.fetchall()]
        return [
            {
                "id": row["id"],
                "nombre": row["nombre"],
                "logo_url": row["logo_url"],
                "oros": row["oros"] or 0,
                "platas": row["platas"] or 0,
                "bronces": row["bronces"] or 0,
                "cuarto": row["cuarto"] or 0,
                "quinto": row["quinto"] or 0,
                "puntos_eventos": row["puntos_eventos"] or 0,
                "puntos_sanciones": row["puntos_sanciones"] or 0,
                "puntos": row["puntos"] or 0,
            }
            for row in rows
        ]

    def eliminar_con_equipos(self, pk, cascada):
        """Borra la facultad y, si la cascada está autorizada, sus equipos.

        Con la cascada se eliminan antes las participaciones, sanciones e
        integrantes de esos equipos, todo dentro de una transacción.
        """
        from .eventos import EventoParticipante
        from .participantes import Equipo, Integrante, Sancion

        with transaction.atomic():
            if cascada:
                team_ids = list(
                    Equipo.objects.filter(facultad_id=pk).values_list("id", flat=True)
                )
                if team_ids:
                    EventoParticipante.objects.filter(equipo_id__in=team_ids).delete()
                    Sancion.objects.filter(equipo_id__in=team_ids).delete()
                    Integrante.objects.filter(equipo_id__in=team_ids).delete()
                    Equipo.objects.filter(facultad_id=pk).delete()
            self.filter(pk=pk).delete()


class Facultad(models.Model):
    id = models.AutoField(primary_key=True)
    nombre = models.TextField(unique=True, null=True, blank=True)
    logo_url = models.TextField(null=True, blank=True)

    objects = FacultadManager()

    class Meta:
        db_table = "facultades"


class Deporte(models.Model):
    id = models.AutoField(primary_key=True)
    nombre = models.TextField(unique=True)

    class Meta:
        db_table = "deportes"
