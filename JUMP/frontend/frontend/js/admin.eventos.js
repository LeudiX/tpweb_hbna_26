// admin.eventos.js — Controlador del CRUD de eventos.

window.adminEventos = (function () {
    let state = null;
    let paginado = null;
    let busqueda = null;

    async function init(ctx) {
        state = {
            eventos: ctx.eventos || [],
            deportes: ctx.deportes || [],
            equipos: ctx.equipos || [],
            onRecargar: ctx.onRecargar || (async () => {}),
            onLogin: ctx.onLogin || (() => {})
        };

        // Forzar carga de deportes desde la API si vienen vacíos
        if (!state.deportes || state.deportes.length === 0) {
            try {
                state.deportes = await window.apiClient.get('/deportes');
            } catch (e) {
                console.error('Error cargando deportes:', e);
            }
        }

        // Inicializar módulo de participantes CON los deportes ya cargados
        window.adminEventosParticipantes.init({ equipos: state.equipos, deportes: state.deportes });
        window.adminEventosParticipantes.poblarDeporte();
        
        enlazarBotones();
        initFiltros();
        initPaginado();
        renderLista(state.eventos);
        window.adminEventosParticipantes.agregarFila();
        window.adminEventosParticipantes.agregarFila();
    }

    function actualizar(ctx) {
        if (!state) return;
        state.eventos = ctx.eventos || [];
        state.deportes = ctx.deportes || [];
        state.equipos = ctx.equipos || [];
        window.adminEventosParticipantes.actualizar({ equipos: state.equipos, deportes: state.deportes });
        window.adminEventosParticipantes.poblarDeporte();
        renderLista(state.eventos);

        const $tbody = document.getElementById('evento-participantes-tbody');
        if ($tbody && $tbody.children.length === 0 && state.equipos && state.equipos.length > 0) {
            window.adminEventosParticipantes.agregarFila();
            window.adminEventosParticipantes.agregarFila();
        }
    }

    function initPaginado() {
        if (paginado) return;
        paginado = window.adminPaginado.crear({
            contenedorId: 'eventos-paginado',
            infoId: 'eventos-info-pagina',
            prevId: 'eventos-prev',
            nextId: 'eventos-next',
            tamanoId: 'eventos-tamano-pagina',
            tamanoInicial: 10,
            onRender: (items) => pintarItems(items)
        });
        paginado.init();
    }

    function renderLista(eventos) {
        if (!paginado) initPaginado();
        actualizarOpcionesFiltros(eventos);
        aplicarFiltros();
    }

    function initFiltros() {
        const controles = [
            document.getElementById('eventos-filtro-facultad'),
            document.getElementById('eventos-filtro-disciplina'),
            document.getElementById('eventos-filtro-dia')
        ].filter(Boolean);

        controles.forEach(control => {
            if (control.dataset.listenerFiltro) return;
            control.dataset.listenerFiltro = '1';
            control.addEventListener('change', aplicarFiltros);
        });

        if (!busqueda && window.adminBusqueda) {
            busqueda = window.adminBusqueda.enlazarCampo(
                document.getElementById('busqueda-eventos'),
                aplicarFiltros
            );
        }

        const limpiar = document.getElementById('eventos-limpiar-filtros');
        if (limpiar && !limpiar.dataset.listenerFiltro) {
            limpiar.dataset.listenerFiltro = '1';
            limpiar.addEventListener('click', () => {
                controles.forEach(control => { control.value = ''; });
                if (busqueda) busqueda.limpiar(true);
                aplicarFiltros();
            });
        }
    }

    function actualizarOpcionesFiltros(eventos) {
        const facultades = new Set();
        const disciplinas = new Set();
        (eventos || []).forEach(evento => {
            if (evento.deporte) disciplinas.add(evento.deporte);
            (evento.participantes || []).forEach(participante => {
                if (participante.facultad) facultades.add(participante.facultad);
            });
        });

        poblarFiltro('eventos-filtro-facultad', facultades, 'Todas las facultades');
        poblarFiltro('eventos-filtro-disciplina', disciplinas, 'Todas las disciplinas');
    }

    function poblarFiltro(id, valores, etiquetaInicial) {
        const filtro = document.getElementById(id);
        if (!filtro) return;
        const valorActual = filtro.value;
        filtro.innerHTML = '';

        const opcionInicial = document.createElement('option');
        opcionInicial.value = '';
        opcionInicial.textContent = etiquetaInicial;
        filtro.appendChild(opcionInicial);

        [...valores].sort((a, b) => a.localeCompare(b, 'es')).forEach(valor => {
            const opcion = document.createElement('option');
            opcion.value = valor;
            opcion.textContent = valor;
            filtro.appendChild(opcion);
        });

        filtro.value = valores.has(valorActual) ? valorActual : '';
    }

    function aplicarFiltros() {
        if (!paginado || !state) return;
        const facultad = document.getElementById('eventos-filtro-facultad')?.value || '';
        const disciplina = document.getElementById('eventos-filtro-disciplina')?.value || '';
        const dia = document.getElementById('eventos-filtro-dia')?.value || '';
        const consulta = busqueda ? busqueda.valor() : '';
        const eventosFiltrados = state.eventos.filter(evento => {
            const coincideFacultad = !facultad || (evento.participantes || []).some(
                participante => participante.facultad === facultad
            );
            const coincideDisciplina = !disciplina || evento.deporte === disciplina;
            const coincideDia = !dia || String(evento.fecha || '').slice(0, 10) === dia;
            return coincideFacultad && coincideDisciplina && coincideDia
                && coincideBusqueda(evento, consulta);
        });
        if (busqueda) busqueda.mostrarContador(eventosFiltrados.length, state.eventos.length);

        paginado.setItems(eventosFiltrados);
        paginado.reset();
        paginado.render();
    }

    // Busca en el nombre del evento, la disciplina, el lugar y los equipos y
    // facultades que participan.
    function coincideBusqueda(evento, consulta) {
        if (!window.adminBusqueda) return true;
        const textos = [evento.nombre, evento.titulo, evento.deporte, evento.lugar];
        (evento.participantes || []).forEach(p => {
            textos.push(p.facultad, p.equipo, p.equipo_nombre, p.nombre);
        });
        return window.adminBusqueda.coincide(textos.filter(Boolean), consulta);
    }

    function pintarItems(items) {
        const $lista = document.getElementById('eventos-lista');
        if (!$lista) return;
        $lista.innerHTML = '';
        if (items.length === 0) {
            const consulta = busqueda ? busqueda.valor().trim() : '';
            const aviso = document.createElement('p');
            aviso.style.padding = '1rem';
            aviso.textContent = consulta
                ? 'Sin resultados para «' + consulta + '» con esos filtros.'
                : 'No se encontraron encuentros con esos filtros.';
            $lista.appendChild(aviso);
            return;
        }
        items.forEach(ev => {
            const participantes = ev.participantes || [];
            const equiposTxt = participantes.map(p => `${p.facultad} (${p.puntos || 0}pts)`).join(' vs ');
            const art = document.createElement('article');
            art.className = 'admin-item';
            const btnIniciar = ev.estado === 'pendiente'
                ? `<button class="admin-btn admin-btn--primario admin-btn--sm" data-id="${ev.id}" data-iniciar>Iniciar</button>`
                : '';
            art.innerHTML = `
                <div class="admin-item__info">
                    <div class="admin-item__encabezado">
                        <span class="admin-item__deporte">${ev.deporte || ''}</span>
                        <span class="admin-item__estado admin-item__estado--${ev.estado === 'en curso' ? 'curso' : ev.estado === 'finalizado' ? 'programado' : 'pendiente'}">${ev.estado || ''}</span>
                    </div>
                    <h3 class="admin-item__equipos">${equiposTxt || '—'}</h3>
                    <p class="admin-item__detalles">${ev.fecha || ''} • ${ev.hora || ''} • ${ev.lugar || ''}</p>
                </div>
                <div class="admin-item__acciones">
                    ${btnIniciar}
                    <button class="admin-btn-icono admin-btn-icono--editar" data-id="${ev.id}" aria-label="Editar">
                        <svg class="admin-icono-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="admin-btn-icono admin-btn-icono--eliminar" data-id="${ev.id}" aria-label="Eliminar">
                        <svg class="admin-icono-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </div>
            `;
            $lista.appendChild(art);
        });

        $lista.querySelectorAll('.admin-btn-icono--eliminar').forEach(btn => {
            btn.addEventListener('click', () => borrar(parseInt(btn.dataset.id)));
        });
        $lista.querySelectorAll('.admin-btn-icono--editar').forEach(btn => {
            btn.addEventListener('click', () => editar(parseInt(btn.dataset.id)));
        });
        $lista.querySelectorAll('[data-iniciar]').forEach(btn => {
            btn.addEventListener('click', () => iniciar(parseInt(btn.dataset.id)));
        });
    }

    function enlazarBotones() {
        const $dep = document.getElementById('evento-deporte');
        const $fecha = document.getElementById('evento-fecha');
        const $hora = document.getElementById('evento-hora');
        const $lugar = document.getElementById('evento-lugar');
        [$dep, $fecha, $hora, $lugar].forEach(window.adminValidacion.enlazarLimpiar);

        if ($dep && !$dep.dataset.listenerChange) {
            $dep.dataset.listenerChange = '1';
            $dep.addEventListener('change', () => {
                const $tbody = document.getElementById('evento-participantes-tbody');
                if (!$tbody) return;
                if ($tbody.children.length === 0) {
                    window.adminEventosParticipantes.agregarFila();
                    window.adminEventosParticipantes.agregarFila();
                } else {
                    window.adminEventosParticipantes.actualizarOpciones();
                }
            });
        }

        const $btn = document.getElementById('btn-crear-evento');
        if ($btn && !$btn.dataset.listener) {
            $btn.dataset.listener = '1';
            $btn.addEventListener('click', crear);
        }
    }

    function validar() {
        const $dep = document.getElementById('evento-deporte');
        const $fecha = document.getElementById('evento-fecha');
        const $hora = document.getElementById('evento-hora');
        const $lugar = document.getElementById('evento-lugar');
        [$dep, $fecha, $hora, $lugar].forEach(window.adminValidacion.limpiarError);

        let ok = true;
        if (!$dep || !$dep.value) { window.adminValidacion.marcarError($dep, 'Selecciona un deporte'); ok = false; }
        if (!$fecha || !$fecha.value) { window.adminValidacion.marcarError($fecha, 'Ingresa la fecha'); ok = false; }
        if (!$hora || !$hora.value) { window.adminValidacion.marcarError($hora, 'Ingresa la hora'); ok = false; }
        if (!$lugar || $lugar.value.trim().length < 3) { window.adminValidacion.marcarError($lugar, 'El lugar debe tener al menos 3 caracteres'); ok = false; }

        const ids = window.adminEventosParticipantes.leerIds();
        if (ids.length < 2) {
            window.adminToast.mostrar('Se requieren al menos 2 equipos', 'error');
            ok = false;
        }
        const setIds = new Set(ids);
        if (setIds.size !== ids.length) {
            window.adminToast.mostrar('No se puede repetir el mismo equipo', 'error');
            ok = false;
        }
        return ok;
    }

    async function crear() {
        if (!validar()) return;
        const ids = window.adminEventosParticipantes.leerIds();
        const payload = {
            deporte_id: parseInt(document.getElementById('evento-deporte').value),
            fecha: document.getElementById('evento-fecha').value,
            hora: document.getElementById('evento-hora').value,
            lugar: document.getElementById('evento-lugar').value.trim(),
            estado: 'pendiente',
            participantes: ids.map(id => ({ equipo_id: id }))
        };
        const confirmar = await window.adminConfirm.confirmarAccion(
            document.getElementById('btn-crear-evento')
        );
        if (!confirmar) return;
        try {
            await window.apiClient.post('/eventos', payload);
            window.adminToast.mostrar('Encuentro creado correctamente');
            window.adminEventosParticipantes.limpiar();
            await state.onRecargar();
        } catch (e) {
            if (e.status === 401) { state.onLogin(); return; }
            window.adminToast.mostrar('Error al crear encuentro: ' + (e.data?.error || e.message), 'error');
        }
    }

    async function editar(id) {
        const ev = state.eventos.find(e => e.id === id);
        if (!ev) return;
        const data = await window.adminPrompt.mostrar({
            titulo: 'Editar encuentro',
            campos: [
                { name: 'fecha', label: 'Fecha (YYYY-MM-DD)', value: ev.fecha || '', type: 'date' },
                { name: 'hora', label: 'Hora (HH:MM)', value: ev.hora || '', type: 'time' },
                { name: 'lugar', label: 'Lugar', value: ev.lugar || '', type: 'text' }
            ],
            textoAceptar: 'Guardar',
            validar: data => (!data.fecha || !data.hora || !data.lugar || data.lugar.length < 3)
                ? 'Completa fecha, hora y lugar (mínimo 3 caracteres)'
                : ''
        });
        if (!data) return;
        try {
            const participantes = (ev.participantes || []).map(p => ({ equipo_id: p.equipo_id }));
            await window.apiClient.put('/eventos/' + id, {
                deporte_id: ev.deporte_id || null,
                fecha: data.fecha,
                hora: data.hora,
                lugar: data.lugar,
                estado: ev.estado || 'pendiente',
                participantes
            });
            window.adminToast.mostrar('Encuentro actualizado correctamente');
            await state.onRecargar();
        } catch (e) {
            if (e.status === 401) { state.onLogin(); return; }
            window.adminToast.mostrar('Error al editar: ' + (e.data?.error || e.message), 'error');
        }
    }

    async function borrar(id) {
        const okBorrar = await window.adminConfirm.mostrar({
            titulo: 'Eliminar encuentro',
            mensaje: '¿Eliminar este encuentro? Esta acción no se puede deshacer.',
            textoAceptar: 'Eliminar',
            peligro: true
        });
        if (!okBorrar) return;
        try {
            await window.apiClient.delete('/eventos/' + id);
            window.adminToast.mostrar('Encuentro eliminado correctamente', 'error');
            await state.onRecargar();
        } catch (e) {
            if (e.status === 401) { state.onLogin(); return; }
            window.adminToast.mostrar('Error al borrar: ' + (e.data?.error || e.message), 'error');
        }
    }

    async function iniciar(id) {
        const ev = state.eventos.find(e => e.id === id);
        if (!ev) return;
        const okIniciar = await window.adminConfirm.mostrar({
            titulo: 'Iniciar encuentro',
            mensaje: '¿Iniciar el encuentro? Pasará a "en curso".',
            textoAceptar: 'Iniciar'
        });
        if (!okIniciar) return;
        try {
            const ahora = new Date();
            const yy = ahora.getFullYear();
            const mm = String(ahora.getMonth() + 1).padStart(2, '0');
            const dd = String(ahora.getDate()).padStart(2, '0');
            const hh = String(ahora.getHours()).padStart(2, '0');
            const mi = String(ahora.getMinutes()).padStart(2, '0');
            const fechaHoy = yy + '-' + mm + '-' + dd;
            const horaAhora = hh + ':' + mi;

            let fechaFinal = ev.fecha;
            let horaFinal = ev.hora;
            let fechaActualizada = false;
            if (ev.fecha !== fechaHoy) {
                fechaFinal = fechaHoy;
                horaFinal = horaAhora;
                fechaActualizada = true;
            }

            const participantes = (ev.participantes || []).map(p => ({ equipo_id: p.equipo_id }));
            await window.apiClient.put('/eventos/' + id, {
                deporte_id: ev.deporte_id || null,
                fecha: fechaFinal,
                hora: horaFinal,
                lugar: ev.lugar,
                estado: 'en curso',
                participantes
            });
            if (fechaActualizada) {
                window.adminToast.mostrar('Encuentro iniciado. Fecha/hora actualizadas a hoy (' + fechaHoy + ' ' + horaAhora + ')');
            } else {
                window.adminToast.mostrar('Encuentro iniciado');
            }
            await state.onRecargar();
        } catch (e) {
            if (e.status === 401) { state.onLogin(); return; }
            window.adminToast.mostrar('Error al iniciar: ' + (e.data?.error || e.message), 'error');
        }
    }

    function obtenerEventos() {
        return state ? state.eventos : [];
    }

    return { init, actualizar, obtenerEventos };
})();
