// index.controller.js — Controlador del index (resumen, main-event, mini-ranking, tarjetas).
// Consume /api/eventos, /api/ranking, /api/facultades.
// Usa evento.participantes (array N:M).

document.addEventListener("DOMContentLoaded", () => {
    if (!window.eventosApi || typeof window.eventosApi.getEventos !== 'function' ||
        !window.rankingApi || typeof window.rankingApi.getRanking !== 'function' ||
        !window.facultadesApi || typeof window.facultadesApi.getFacultades !== 'function') {
        console.warn('[index.controller] Faltan dependencias');
        return;
    }

    // RESUMEN: total de eventos, en curso y finalizados.
    // Si la consulta de eventos falla se conserva «—» en lugar de mostrar ceros.
    const pintarResumen = (eventosRes) => {
        if (eventosRes.status !== 'fulfilled' || !Array.isArray(eventosRes.value)) return;
        const eventos = eventosRes.value;
        const fijarContador = (tipo, valor) => {
            const $valor = document.querySelector('.main__resumen-card-' + tipo + ' .main__resumen-card-valor');
            if ($valor) $valor.textContent = String(valor);
        };
        fijarContador('total', eventos.length);
        fijarContador('curso', eventos.filter(e => e.estado === 'en curso').length);
        fijarContador('finalizado', eventos.filter(e => e.estado === 'finalizado').length);
    };

    Promise.allSettled([
        window.eventosApi.getEventos(),
        window.rankingApi.getRanking(),
        window.facultadesApi.getFacultades()
    ]).then(([eventosRes, rankingRes, facultadesRes]) => {
        const eventos = eventosRes.status === 'fulfilled' ? eventosRes.value : [];
        const ranking = rankingRes.status === 'fulfilled' ? rankingRes.value : [];
        const facultades = facultadesRes.status === 'fulfilled' ? facultadesRes.value : [];

        const logosPorNombre = {};
        facultades.forEach(f => { if (f && f.nombre && f.logo_url) logosPorNombre[f.nombre] = f.logo_url; });
        const logoDe = (fac) => logosPorNombre[fac] || '/assets/Logo/respaldo.png';

        const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
        const MESES_LARGOS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
        const parseFecha = (s) => { if (!s) return null; const d = new Date(s + 'T00:00:00'); return isNaN(d.getTime()) ? null : d; };
        const fmtCorta = (s) => { const d = parseFecha(s); if (!d) return s || '—'; return d.getDate() + ' ' + MESES[d.getMonth()]; };
        const fmtLarga = (s) => { const d = parseFecha(s); if (!d) return s || '—'; return d.getDate() + ' de ' + MESES_LARGOS[d.getMonth()] + ', ' + d.getFullYear(); };
        const hoy = new Date(); hoy.setHours(0,0,0,0);

        pintarResumen(eventosRes);

        // MAIN EVENT: el más próximo
        const mainEvento = (() => {
            if (!eventos || eventos.length === 0) return null;
            const conFecha = eventos.map(e => ({ e, d: parseFecha(e.fecha) }))
                .filter(x => x.d)
                .sort((a, b) => (a.d - b.d) || String(a.e.hora || '').localeCompare(String(b.e.hora || '')));
            if (conFecha.length === 0) return eventos[0];
            const futuro = conFecha.find(x => x.d >= hoy);
            return (futuro || conFecha[conFecha.length - 1]).e;
        })();

        const $estado = document.getElementById('main-event-estado');
        const $titulo = document.getElementById('main-event-titulo');
        const $logo1 = document.getElementById('main-event-logo-1');
        const $nombre1 = document.getElementById('main-event-nombre-1');
        const $logo2 = document.getElementById('main-event-logo-2');
        const $nombre2 = document.getElementById('main-event-nombre-2');
        const $info = document.getElementById('main-event-info');

        if (mainEvento) {
            const participantes = mainEvento.participantes || [];
            const eq1 = participantes[0] || {};
            const eq2 = participantes[1] || {};
            const estadoTxt = ({ 'pendiente': 'Próximo', 'en curso': 'En Curso', 'finalizado': 'Finalizado' })[mainEvento.estado] || mainEvento.estado || '—';
            if ($estado) {
                $estado.textContent = estadoTxt;
                $estado.className = 'main-event__estado main-event__estado--' + (mainEvento.estado === 'en curso' ? 'curso' : mainEvento.estado === 'finalizado' ? 'programado' : 'proximo');
            }
            const nombreVS = participantes.map(p => p.facultad).join(' vs ');
            if ($titulo) $titulo.textContent = (mainEvento.deporte || 'Evento') + ' — ' + nombreVS;
            if ($logo1) { $logo1.src = logoDe(eq1.facultad); $logo1.alt = 'Logo ' + (eq1.facultad || ''); }
            if ($nombre1) $nombre1.textContent = (eq1.facultad || '—') + (eq1.posicion ? ' (' + eq1.posicion + 'º)' : '');
            if ($logo2) { $logo2.src = logoDe(eq2.facultad); $logo2.alt = 'Logo ' + (eq2.facultad || ''); }
            if ($nombre2) $nombre2.textContent = (eq2.facultad || '—') + (eq2.posicion ? ' (' + eq2.posicion + 'º)' : '');
            if ($info) $info.textContent = 'Fecha: ' + fmtLarga(mainEvento.fecha) + ' • Hora: ' + (mainEvento.hora || '—') + ' • Lugar: ' + (mainEvento.lugar || '—');
        } else {
            if ($titulo) $titulo.textContent = 'No hay eventos disponibles';
            if ($info) $info.textContent = '—';
        }

        // MINI RANKING
        const $lista = document.getElementById('mini-ranking-lista');
        if ($lista) {
            $lista.innerHTML = '';
            const top6 = ranking.slice(0, 6);
            if (top6.length === 0) {
                $lista.innerHTML = '<li class="mini-ranking__item">Sin datos de ranking</li>';
            } else {
                top6.forEach((f, i) => {
                    const li = document.createElement('li');
                    li.className = 'mini-ranking__item' + (i === 0 ? ' mini-ranking__item--primero' : '');
                    li.innerHTML =
                        '<span class="mini-ranking__posicion">' + (i + 1) + '</span>' +
                        '<img class="mini-ranking__logo" src="' + logoDe(f.nombre) + '" alt="Logo ' + (f.nombre || '') + '">' +
                        '<span class="mini-ranking__nombre">' + (f.nombre || '—') + '</span>' +
                        '<span class="mini-ranking__puntos">' + (f.puntos !== undefined ? f.puntos : 0) + '</span>';
                    $lista.appendChild(li);
                });
            }
        }

        // TARJETAS DE EVENTOS: próximos sin finalizar y los que siguen en curso
        // aunque hayan empezado otro día (aún no han terminado).
        const tarjetas = [
            { contenedor: 'tarjeta-evento-1' },
            { contenedor: 'tarjeta-evento-2' },
            { contenedor: 'tarjeta-evento-3' }
        ];
        const eventosOrdenados = (eventos || [])
            .map(e => ({ e, d: parseFecha(e.fecha) }))
            .filter(x => x.d && x.e.estado !== 'finalizado' && (x.e.estado === 'en curso' || x.d >= hoy) && (!mainEvento || x.e.id !== mainEvento.id))
            .sort((a, b) => (a.d - b.d) || String(a.e.hora || '').localeCompare(String(b.e.hora || '')))
            .map(x => x.e);
        // Sin evento para el hueco: tarjeta visible que remite a la cartelera.
        const crearTarjetaVacia = () => {
            const enlace = document.createElement('a');
            enlace.href = 'cartelera.html';
            enlace.className = 'tarjeta-evento tarjeta-evento--vacia';
            const mensaje = document.createElement('span');
            mensaje.className = 'tarjeta-evento__mensaje';
            mensaje.textContent = 'No hay más eventos próximos';
            const accion = document.createElement('span');
            accion.className = 'tarjeta-evento__accion';
            accion.textContent = 'Ver cartelera';
            enlace.append(mensaje, accion);
            return enlace;
        };
        tarjetas.forEach((t, i) => {
            const $c = document.getElementById(t.contenedor);
            if (!$c) return;
            const ev = eventosOrdenados[i];
            if (!ev) { $c.replaceChildren(crearTarjetaVacia()); return; }
            const participantes = ev.participantes || [];
            const eq1 = participantes[0] || {};
            const eq2 = participantes[1] || {};
            const estadoClase = ev.estado === 'en curso' ? 'curso' : ev.estado === 'finalizado' ? 'programado' : 'proximo';
            const estadoTitulo = ({ 'pendiente': 'Próximo', 'en curso': 'En curso', 'finalizado': 'Finalizado' })[ev.estado] || ev.estado || '';
            const enlace = document.createElement('a');
            enlace.href = 'cartelera.html?fecha=' + encodeURIComponent(ev.fecha || '');
            enlace.className = 'tarjeta-evento';

            const cabecera = document.createElement('header');
            cabecera.className = 'tarjeta-evento__cabecera';
            const deporte = document.createElement('span');
            deporte.className = 'tarjeta-evento__deporte';
            deporte.textContent = ev.deporte || '—';
            const estado = document.createElement('span');
            estado.className = 'tarjeta-evento__estado tarjeta-evento__estado--' + estadoClase;
            estado.title = estadoTitulo;
            cabecera.append(deporte, estado);

            const cuerpo = document.createElement('div');
            cuerpo.className = 'tarjeta-evento__cuerpo';
            const crearEquipo = (equipo) => {
                const bloque = document.createElement('div');
                bloque.className = 'tarjeta-evento__equipo';
                const logo = document.createElement('img');
                logo.className = 'tarjeta-evento__logo';
                logo.src = logoDe(equipo.facultad);
                logo.alt = 'Logo ' + (equipo.facultad || '');
                const nombre = document.createElement('span');
                nombre.className = 'tarjeta-evento__facultad';
                nombre.textContent = equipo.facultad || '—';
                bloque.append(logo, nombre);
                return bloque;
            };
            const versus = document.createElement('span');
            versus.className = 'tarjeta-evento__vs';
            versus.textContent = 'VS';
            cuerpo.append(crearEquipo(eq1), versus, crearEquipo(eq2));

            const pie = document.createElement('footer');
            pie.className = 'tarjeta-evento__pie';
            const fecha = document.createElement('span');
            fecha.className = 'tarjeta-evento__fecha';
            fecha.textContent = fmtCorta(ev.fecha) + ' • ' + (ev.hora || '—');
            pie.appendChild(fecha);

            enlace.append(cabecera, cuerpo, pie);
            $c.replaceChildren(enlace);
        });
    }).catch((error) => {
        console.error('[index.controller] Error inesperado:', error);
    });
});
