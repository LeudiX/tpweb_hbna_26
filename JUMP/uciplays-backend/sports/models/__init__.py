"""Clases persistentes de JUMP, agrupadas por dominio.

catalogos.py define Facultad y Deporte, participantes.py define Equipo,
Integrante y Sancion, eventos.py define Evento y EventoParticipante, y
cuentas.py define Usuario y Auditoria.
"""

from .catalogos import Deporte, Facultad
from .cuentas import Auditoria, Usuario
from .eventos import Evento, EventoParticipante
from .participantes import Equipo, Integrante, Sancion

__all__ = [
    "Auditoria",
    "Deporte",
    "Equipo",
    "Evento",
    "EventoParticipante",
    "Facultad",
    "Integrante",
    "Sancion",
    "Usuario",
]
