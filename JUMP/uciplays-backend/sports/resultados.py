"""Registro de posiciones de un evento (HU-8).

guardar_resultados valida las posiciones recibidas y coordina la transacción
que actualiza las participaciones y finaliza el evento. La regla de puntos se
aplica en EventoParticipante.asignar_posicion.
"""

from django.db import transaction

from .models import Evento, EventoParticipante


class ErrorResultado(Exception):
    """Resultado rechazado. La vista lo traduce a una respuesta HTTP."""

    def __init__(self, mensaje, estado=400):
        super().__init__(mensaje)
        self.mensaje = mensaje
        self.estado = estado


def guardar_resultados(evento_id, resultados):
    """Valida las posiciones y las guarda en una transacción.

    resultados es la lista recibida en la petición, con un objeto
    {"equipo_id": int, "posicion": int} por equipo participante. Lanza
    ErrorResultado si el evento no existe o si las posiciones no son válidas;
    en ese caso no se modifica ningún registro.
    """
    if not resultados:
        raise ErrorResultado("Se requiere al menos un resultado")

    with transaction.atomic():
        evento = Evento.objects.select_for_update().filter(pk=evento_id).first()
        if evento is None:
            raise ErrorResultado("Evento no encontrado", 404)

        participantes = list(
            EventoParticipante.objects.select_for_update()
            .filter(evento_id=evento_id)
            .order_by("equipo_id")
        )
        if len(resultados) != len(participantes):
            raise ErrorResultado(
                "Debes enviar una posición para cada equipo participante"
            )

        por_equipo = {participante.equipo_id: participante for participante in participantes}
        equipos_recibidos = set()
        posiciones_recibidas = set()
        resultados_validados = []
        limite_posicion = len(participantes)

        for resultado in resultados:
            if not isinstance(resultado, dict):
                raise ErrorResultado("Cada resultado debe ser un objeto válido")

            equipo_id = resultado.get("equipo_id")
            posicion = resultado.get("posicion")
            if type(equipo_id) is not int or type(posicion) is not int:
                raise ErrorResultado("Equipo y posición deben ser números enteros")
            if equipo_id not in por_equipo:
                raise ErrorResultado("El equipo no pertenece a este evento")
            if equipo_id in equipos_recibidos:
                raise ErrorResultado("Un equipo aparece más de una vez")
            if posicion < 1 or posicion > limite_posicion:
                raise ErrorResultado(
                    "La posición debe estar entre 1 y el total de participantes"
                )
            if posicion in posiciones_recibidas:
                raise ErrorResultado("Las posiciones no pueden repetirse")

            equipos_recibidos.add(equipo_id)
            posiciones_recibidas.add(posicion)
            resultados_validados.append((equipo_id, posicion))

        if equipos_recibidos != set(por_equipo):
            raise ErrorResultado(
                "Debes enviar todos los equipos participantes del evento"
            )

        for equipo_id, posicion in resultados_validados:
            participante = por_equipo[equipo_id]
            participante.asignar_posicion(posicion)
            participante.save(update_fields=["posicion", "puntos"])

        evento_actualizado = Evento.objects.filter(pk=evento_id).update(
            estado="finalizado"
        )
        if evento_actualizado != 1:
            raise RuntimeError("No se pudo finalizar el evento")
    return evento
