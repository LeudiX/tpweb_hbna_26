// estadisticas.controller.js — Orquestador de estadísticas.
// Carga los datos, rellena los filtros, pinta las tarjetas y pide a
// estadisticas.graficos.js los cuatro bloques con lo que calcula estadisticas.calculos.js.
// El filtro de deporte cambia toda la página; la facultad destacada se marca en la
// carrera, el mapa y las sanciones, y entra en el frente a frente.

(function () {
    const DEPENDENCIAS = [
        ['eventosApi', 'getEventos'],
        ['rankingApi', 'getRanking'],
        ['facultadesApi', 'getFacultades'],
        ['sancionesApi', 'getSanciones']
    ];
    const TODOS_LOS_DEPORTES = 'todos';
    const MENOS = '−';
    const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

    const escapar = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
    const conSigno = (numero) => (numero < 0 ? MENOS + Math.abs(numero) : String(numero));
    const porId = (id) => document.getElementById(id);
    const valorDe = ($select, porDefecto) => ($select && $select.value) || porDefecto;
    const faltaApi = () => DEPENDENCIAS.some(([api, metodo]) => !window[api] || typeof window[api][metodo] !== 'function');

    function dependenciasListas() {
        if (faltaApi()) {
            console.warn('[estadisticas.controller] Faltan dependencias');
            return false;
        }
        if (typeof Chart === 'undefined') {
            console.warn('[estadisticas.controller] Chart.js no cargó');
            return false;
        }
        if (!window.estadisticasGraficos || !window.estadisticasCalculos) {
            console.warn('[estadisticas.controller] estadisticas.graficos.js o estadisticas.calculos.js no cargó');
            return false;
        }
        return true;
    }

    function configurarChart() {
        Chart.defaults.font.family = '"Barlow", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        Chart.defaults.color = '#5B596F';
        Chart.defaults.borderColor = '#ECE9F1';
        Chart.defaults.font.size = 13;
        // Quien pide menos movimiento ve el gráfico ya dibujado, sin animación.
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            Chart.defaults.animation = false;
        }
    }

    function rellenarSelect($select, opciones) {
        if (!$select) return;
        $select.innerHTML = '';
        opciones.forEach(([valor, texto]) => {
            const opcion = document.createElement('option');
            opcion.value = valor;
            opcion.textContent = texto;
            $select.appendChild(opcion);
        });
    }

    // Encuentros o sanciones del deporte elegido (o todos).
    const delDeporte = (lista, deporte) => (deporte === TODOS_LOS_DEPORTES ? lista : lista.filter((item) => item && item.deporte === deporte));

    // Las notas de la carrera y de las sanciones dicen qué deporte se está viendo.
    function pintarNotas(deporte) {
        const todos = deporte === TODOS_LOS_DEPORTES;
        const $carrera = porId('nota-carrera');
        const $sanciones = porId('nota-sanciones');
        if ($carrera) {
            $carrera.textContent = todos
                ? 'Puntos acumulados tras cada jornada, ya con las sanciones descontadas'
                : 'Puntos acumulados en ' + deporte + ' tras cada jornada, ya con sus sanciones descontadas';
        }
        if ($sanciones) $sanciones.textContent = todos ? 'Sanciones de toda la temporada' : 'Sanciones en ' + deporte;
    }

    // ============================================================
    // TARJETAS
    // ============================================================

    // Logo, nombre y detalle de una facultad. Sin logo propio se muestra solo el
    // nombre (el logo de respaldo no la identifica).
    function tarjetaFacultad(nombre, logo, detalle) {
        const texto = escapar(nombre);
        return (logo ? '<img class="estadisticas__logo" src="' + escapar(logo) + '" alt="Logo ' + texto + '" title="' + texto + '">' : '')
            + '<span class="estadisticas__identidad' + (logo ? '' : ' estadisticas__identidad--sin-logo') + '">'
            + '<span class="estadisticas__nombre">' + texto + '</span>'
            + '<span class="estadisticas__detalle">' + detalle + '</span>'
            + '</span>';
    }

    // «Encuentros jugados»: los que tienen resultado, de los programados del deporte elegido.
    function pintarJugados(conteo) {
        const $jugados = porId('card-jugados');
        if (!$jugados) return;
        $jugados.innerHTML = conteo.jugados
            + '<span class="estadisticas__identidad estadisticas__identidad--cifra"><span class="estadisticas__detalle">de '
            + conteo.programados + '<span class="estadisticas__detalle-extra"> programados</span></span></span>';
    }

    // «Facultad más sancionada»: la que más puntos ha perdido en el deporte elegido.
    function pintarSancionada(sancionada, logos) {
        const $sancionada = porId('card-sancionada');
        if (!$sancionada) return;
        if (!sancionada) {
            $sancionada.innerHTML = '<span class="estadisticas__vacio">Sin sanciones</span>';
            return;
        }
        const cuenta = ' · ' + sancionada.sanciones + (sancionada.sanciones === 1 ? ' sanción' : ' sanciones');
        $sancionada.innerHTML = tarjetaFacultad(sancionada.nombre, logos[sancionada.nombre],
            escapar(conSigno(sancionada.puntos) + ' pts') + '<span class="estadisticas__detalle-extra">' + escapar(cuenta) + '</span>');
    }

    // «Mayor participación»: la facultad con más encuentros jugados («6 enc.» en tablet y móvil).
    function pintarParticipacion(mejor, logos) {
        const $participacion = porId('card-participacion');
        if (!$participacion) return;
        if (!mejor) {
            $participacion.innerHTML = '<span class="estadisticas__vacio">Sin encuentros</span>';
            return;
        }
        const encuentros = mejor.encuentros === 1 ? ' encuentro' : ' encuentros';
        $participacion.innerHTML = tarjetaFacultad(mejor.nombre, logos[mejor.nombre], mejor.encuentros
            + '<span class="estadisticas__detalle-extra">' + encuentros + '</span>'
            + '<span class="estadisticas__detalle-corto"> enc.</span>');
    }

    // ============================================================
    // PÁGINA
    // ============================================================

    function iniciar(resultados) {
        const C = window.estadisticasCalculos;
        const G = window.estadisticasGraficos;
        const [eventos, ranking, facultades, sanciones] = resultados.map((r) =>
            (r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : []));
        const logos = {};
        facultades.forEach((f) => { if (f && f.nombre && f.logo_url) logos[f.nombre] = f.logo_url; });
        const todas = ranking.map((fila) => fila.nombre);
        const lider = todas[0] || '';

        const $deporte = porId('filtro-deporte');
        const $destacada = porId('filtro-facultad');
        const $h2hA = porId('select-h2h-1');
        const $h2hB = porId('select-h2h-2');

        const deportes = [...new Set(eventos.map((e) => e.deporte).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
        const opcionesFacultad = todas.map((nombre) => [nombre, nombre]);
        rellenarSelect($deporte, [[TODOS_LOS_DEPORTES, 'Todos los deportes'], ...deportes.map((d) => [d, d])]);
        // Destaca a la líder hasta que se elija otra.
        rellenarSelect($destacada, opcionesFacultad);
        rellenarSelect($h2hA, opcionesFacultad);
        rellenarSelect($h2hB, opcionesFacultad);

        // El frente a frente empieza con la destacada contra la líder
        // (o contra la segunda, si la destacada es la líder).
        const elegirFrenteAFrente = () => {
            if (!$h2hA || !$h2hB) return;
            const destacada = valorDe($destacada, lider);
            $h2hA.value = destacada;
            $h2hB.value = (destacada === lider ? todas.find((nombre) => nombre !== destacada) : lider) || '';
        };

        const pintarFrenteAFrente = () => {
            if (todas.length < 2) {
                G.pintarFrenteAFrente(null, logos, 'Hacen falta dos facultades para comparar.');
                return;
            }
            const deporte = valorDe($deporte, TODOS_LOS_DEPORTES);
            const comparacion = C.frenteAFrente(delDeporte(eventos, deporte), delDeporte(sanciones, deporte),
                valorDe($h2hA, ''), valorDe($h2hB, ''));
            G.pintarFrenteAFrente(comparacion, logos, 'Elige dos facultades distintas para compararlas.');
        };

        const render = () => {
            const deporte = valorDe($deporte, TODOS_LOS_DEPORTES);
            const destacada = valorDe($destacada, lider);
            const evDeporte = delDeporte(eventos, deporte);
            const sancDeporte = delDeporte(sanciones, deporte);

            pintarNotas(deporte);
            pintarJugados(C.contarEncuentros(evDeporte));
            pintarSancionada(C.facultadMasSancionada(sancDeporte), logos);
            pintarParticipacion(C.mayorParticipacion(evDeporte, todas), logos);

            G.pintarCarrera(C.carrera(evDeporte, sancDeporte, todas), destacada);
            G.pintarMapa(C.mapaPuntos(evDeporte, todas), destacada, logos);
            G.pintarSanciones(C.puntosPerdidos(sancDeporte), destacada, logos);
            pintarFrenteAFrente();
        };

        if ($deporte) $deporte.addEventListener('change', render);
        if ($destacada) {
            $destacada.addEventListener('change', () => {
                elegirFrenteAFrente();
                render();
            });
        }
        if ($h2hA) $h2hA.addEventListener('change', pintarFrenteAFrente);
        if ($h2hB) $h2hB.addEventListener('change', pintarFrenteAFrente);

        elegirFrenteAFrente();
        render();
    }

    document.addEventListener('DOMContentLoaded', () => {
        if (!dependenciasListas()) return;
        configurarChart();
        Promise.allSettled([
            window.eventosApi.getEventos(),
            window.rankingApi.getRanking(),
            window.facultadesApi.getFacultades(),
            window.sancionesApi.getSanciones()
        ]).then(iniciar).catch((error) => {
            console.error('[estadisticas.controller] Error inesperado:', error);
        });
    });
})();
