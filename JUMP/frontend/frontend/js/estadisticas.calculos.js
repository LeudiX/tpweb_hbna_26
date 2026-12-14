// estadisticas.calculos.js — Cálculos de la página de Estadísticas, sin tocar la página.
// Reciben los datos de la API ya filtrados y devuelven lo que muestra cada tarjeta y
// cada bloque. Los usa estadisticas.controller.js.

(function (raiz) {
    const FINALIZADO = 'finalizado';
    // Día de los movimientos sin fecha válida: van al final de la carrera.
    const SIN_FECHA = '';

    const esFinalizado = (evento) => Boolean(evento) && evento.estado === FINALIZADO;
    const participantes = (evento) => (evento && Array.isArray(evento.participantes) ? evento.participantes : []);
    const comoNumero = (valor) => Number(valor) || 0;
    const porNombre = (a, b) => String(a).localeCompare(String(b), 'es');

    // «2026-03-12» de una fecha de la API («2026-03-12» o «2026-03-12 12:00:00»).
    function diaDe(fecha) {
        const dia = String(fecha ?? '').trim().slice(0, 10);
        return /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : SIN_FECHA;
    }

    // Encuentros jugados (con resultado) y programados (todos) con los filtros elegidos.
    function contarEncuentros(eventos) {
        return { jugados: eventos.filter(esFinalizado).length, programados: eventos.length };
    }

    // Facultades distintas que jugaron un encuentro (una facultad con dos equipos cuenta una vez).
    const facultadesDe = (evento) => new Set(participantes(evento).map((p) => p.facultad));

    // Facultad con más encuentros jugados. Si empatan, la que va antes en `nombres`
    // (el orden del ranking). Sin encuentros jugados devuelve null.
    function mayorParticipacion(eventos, nombres) {
        const cuenta = new Map(nombres.map((nombre) => [nombre, 0]));
        eventos.filter(esFinalizado).forEach((evento) => {
            facultadesDe(evento).forEach((facultad) => {
                if (cuenta.has(facultad)) cuenta.set(facultad, cuenta.get(facultad) + 1);
            });
        });
        let mejor = null;
        cuenta.forEach((encuentros, nombre) => {
            if (encuentros > 0 && (!mejor || encuentros > mejor.encuentros)) mejor = { nombre, encuentros };
        });
        return mejor;
    }

    // La API manda las sanciones de la más reciente a la más antigua: con la misma
    // fecha se queda la primera que llega.
    const esMasReciente = (sancion, ultima) => !ultima || String(sancion.fecha ?? '') > String(ultima.fecha ?? '');

    // Puntos perdidos por sanciones, de la facultad que más perdió a la que menos, con
    // la última sanción de cada una. Si empatan, la que tiene más sanciones y después
    // la primera por orden alfabético.
    function puntosPerdidos(sanciones) {
        const porFacultad = new Map();
        sanciones.forEach((sancion) => {
            const nombre = sancion && sancion.facultad_nombre;
            if (!nombre) return;
            const fila = porFacultad.get(nombre) || { nombre, puntos: 0, sanciones: 0, ultima: null };
            fila.puntos += comoNumero(sancion.puntos_descontados);
            fila.sanciones += 1;
            if (esMasReciente(sancion, fila.ultima)) fila.ultima = sancion;
            porFacultad.set(nombre, fila);
        });
        return [...porFacultad.values()]
            .map((fila) => ({ ...fila, ultima: { motivo: fila.ultima.motivo || '', deporte: fila.ultima.deporte || '', dia: diaDe(fila.ultima.fecha) } }))
            .sort((a, b) => (a.puntos - b.puntos) || (b.sanciones - a.sanciones) || porNombre(a.nombre, b.nombre));
    }

    function facultadMasSancionada(sanciones) {
        return puntosPerdidos(sanciones)[0] || null;
    }

    // Deportes que ya han dado algún punto, del que tiene más encuentros al que menos.
    function deportesConPuntos(eventos) {
        const encuentros = new Map();
        const conPuntos = new Set();
        eventos.forEach((evento) => {
            if (!evento || !evento.deporte) return;
            encuentros.set(evento.deporte, (encuentros.get(evento.deporte) || 0) + 1);
            if (participantes(evento).some((p) => comoNumero(p.puntos))) conPuntos.add(evento.deporte);
        });
        return [...conPuntos].sort((a, b) => (encuentros.get(b) - encuentros.get(a)) || porNombre(a, b));
    }

    // Mapa de puntos: lo que ha sumado cada facultad en cada deporte, antes de sanciones.
    // Cuenta los puntos de todos los encuentros, como el ranking (solo los que tienen
    // resultado dan puntos). Filas de más a menos puntos; si empatan, en el orden de
    // `nombres`, que es el del ranking.
    function mapaPuntos(eventos, nombres) {
        const filas = new Map(nombres.map((nombre) => [nombre, { nombre, total: 0, porDeporte: {} }]));
        eventos.forEach((evento) => participantes(evento).forEach((p) => {
            const fila = filas.get(p.facultad);
            const puntos = comoNumero(p.puntos);
            if (!fila || !puntos) return;
            fila.porDeporte[evento.deporte] = (fila.porDeporte[evento.deporte] || 0) + puntos;
            fila.total += puntos;
        }));
        return { deportes: deportesConPuntos(eventos), filas: [...filas.values()].sort((a, b) => b.total - a.total) };
    }

    // Cada movimiento de puntos (un resultado o una sanción) con su día.
    function movimientos(eventos, sanciones) {
        const lista = [];
        eventos.forEach((evento) => participantes(evento).forEach((p) => {
            const puntos = comoNumero(p.puntos);
            if (puntos) lista.push({ dia: diaDe(evento.fecha), facultad: p.facultad, puntos });
        }));
        sanciones.forEach((sancion) => {
            const puntos = comoNumero(sancion && sancion.puntos_descontados);
            if (puntos) lista.push({ dia: diaDe(sancion.fecha), facultad: sancion.facultad_nombre, puntos });
        });
        return lista;
    }

    const ordenDias = (a, b) => (Number(a === SIN_FECHA) - Number(b === SIN_FECHA)) || a.localeCompare(b);

    // La carrera por el título: puntos acumulados de cada facultad tras cada jornada
    // (un día con resultados o sanciones), empezando en 0. Al final, cada facultad
    // tiene los puntos del ranking.
    function carrera(eventos, sanciones, nombres) {
        const delDia = new Map();
        movimientos(eventos, sanciones).forEach(({ dia, facultad, puntos }) => {
            if (!nombres.includes(facultad)) return;
            const clave = dia + '|' + facultad;
            delDia.set(clave, (delDia.get(clave) || 0) + puntos);
        });
        const dias = [...new Set([...delDia.keys()].map((clave) => clave.split('|')[0]))].sort(ordenDias);
        const series = nombres.map((nombre) => {
            const valores = [0];
            dias.forEach((dia) => valores.push(valores[valores.length - 1] + (delDia.get(dia + '|' + nombre) || 0)));
            return { nombre, valores };
        });
        return { dias, series };
    }

    // Frente a frente: lo que suma cada una en cada deporte, sus sanciones y su total, y en
    // cuántos deportes gana cada una. Solo cuentan los deportes en que alguna de las dos sumó.
    function frenteAFrente(eventos, sanciones, nombreA, nombreB) {
        if (nombreA === nombreB) return null;
        const mapa = mapaPuntos(eventos, [nombreA, nombreB]);
        const lado = (nombre) => {
            const fila = mapa.filas.find((f) => f.nombre === nombre);
            const perdidos = sanciones
                .filter((sancion) => sancion && sancion.facultad_nombre === nombre)
                .reduce((suma, sancion) => suma + comoNumero(sancion.puntos_descontados), 0);
            return { nombre, porDeporte: fila.porDeporte, eventos: fila.total, sanciones: perdidos, total: fila.total + perdidos };
        };
        const a = lado(nombreA);
        const b = lado(nombreB);
        const disciplinas = mapa.deportes
            .map((deporte) => ({ deporte, a: a.porDeporte[deporte] || 0, b: b.porDeporte[deporte] || 0 }))
            .filter((fila) => fila.a || fila.b);
        const ganaA = disciplinas.filter((fila) => fila.a > fila.b).length;
        const ganaB = disciplinas.filter((fila) => fila.b > fila.a).length;
        return { a, b, disciplinas, ganaA, ganaB, empates: disciplinas.length - ganaA - ganaB };
    }

    const api = {
        contarEncuentros,
        mayorParticipacion,
        puntosPerdidos,
        facultadMasSancionada,
        mapaPuntos,
        carrera,
        frenteAFrente
    };

    raiz.estadisticasCalculos = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
