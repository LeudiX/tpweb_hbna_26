// admin.inicio.js — Pestaña Inicio: resumen de todas las pestañas del panel.
// - Los datos se cargan al entrar al panel (admin.controller.js llama a recargar()).
// - Se vuelven a cargar solos después de cada cambio guardado: api-client.js avisa
//   con el evento 'api:datos-cambiados' tras cada POST, PUT o DELETE correcto.
// - Cada cuadro lleva a su pestaña al pulsarlo (data-ir) y, si se indica, a una
//   sección de esa pestaña (data-ir-seccion: id de un elemento dentro de ella).
// Solo usa los endpoints que ya consume el resto del panel.

window.adminInicio = (function () {
    const ESPERA_TRAS_CAMBIO_MS = 300;
    const MAX_PROXIMOS = 5;
    const MAX_EN_CURSO = 4;
    const MAX_SANCIONES = 3;
    const MAX_ACTIVIDAD = 5;
    const MAX_BARRAS = 6;
    const MAX_NOMBRES = 3;
    const DIA_MS = 24 * 60 * 60 * 1000;
    const LOGO_RESPALDO = '/assets/Logo/respaldo.png';
    const MENOS = '−';
    const NO_DISPONIBLE = 'No se pudieron cargar estos datos.';
    const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
    const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

    // Frases de la auditoría: primero la combinación exacta y, si no está,
    // el verbo de la acción con la entidad.
    const FRASES = {
        'crear evento': 'Programó un encuentro',
        'finalizar evento': 'Registró un resultado',
        'crear deporte': 'Creó una disciplina',
        'crear sancion': 'Aplicó una sanción',
        'login usuario': 'Inició sesión',
        'logout usuario': 'Cerró sesión'
    };
    const VERBOS = { crear: 'Registró', editar: 'Editó', borrar: 'Borró', iniciar: 'Inició', finalizar: 'Cerró' };
    const ENTIDADES = {
        evento: 'un encuentro',
        facultad: 'una facultad',
        equipo: 'un equipo',
        integrante: 'un integrante',
        deporte: 'una disciplina',
        sancion: 'una sanción',
        usuario: 'un usuario'
    };

    let alPedirSesion = () => {};
    let turno = 0;
    let temporizador = null;

    // ============================================================
    // ARRANQUE Y CARGA
    // ============================================================
    function init(ctx) {
        alPedirSesion = (ctx && ctx.onLogin) || (() => {});
        enlazarCuadros();
        window.addEventListener('api:datos-cambiados', programarRecarga);
    }

    // Varios cambios seguidos (por ejemplo, guardar y recargar) se juntan en una sola carga.
    function programarRecarga() {
        clearTimeout(temporizador);
        temporizador = setTimeout(recargar, ESPERA_TRAS_CAMBIO_MS);
    }

    function pedirDatos() {
        return Promise.allSettled([
            window.eventosApi.getEventos(),
            window.rankingApi.getRanking(),
            window.sancionesApi.getSanciones(),
            window.facultadesApi.getFacultades(),
            window.equiposApi.getEquipos(),
            window.deportesApi.getDeportes(),
            window.apiClient.get('/integrantes'),
            window.apiClient.get('/auditoria?limite=' + MAX_ACTIVIDAD)
        ]);
    }

    async function recargar() {
        clearTimeout(temporizador);
        const miTurno = ++turno;
        marcarCargando(true);
        const respuestas = await pedirDatos();
        // Si mientras tanto empezó otra carga, sus datos son más recientes: esta se descarta.
        if (miTurno !== turno) return;
        const datos = leerRespuestas(respuestas);
        pintarTodo(datos);
        marcarCargando(false);
        if (datos.sinSesion) alPedirSesion();
    }

    function leerRespuestas(respuestas) {
        const valores = respuestas.map(r => (r.status === 'fulfilled' ? lista(r.value) : null));
        const auditoria = respuestas[7];
        return {
            eventos: valores[0],
            ranking: valores[1],
            sanciones: valores[2],
            facultades: valores[3],
            equipos: valores[4],
            deportes: valores[5],
            integrantes: valores[6],
            auditoria: valores[7],
            errorAuditoria: auditoria.status === 'rejected' ? auditoria.reason : null,
            sinSesion: respuestas.some(r => r.status === 'rejected' && r.reason && r.reason.status === 401),
            sinDatos: valores.every(v => v === null)
        };
    }

    function lista(valor) {
        return Array.isArray(valor) ? valor : [];
    }

    function marcarCargando(cargando) {
        const $inicio = document.getElementById('inicio');
        if ($inicio) $inicio.setAttribute('aria-busy', cargando ? 'true' : 'false');
    }

    function pintarTodo(d) {
        pintarCifraEncuentros(d.eventos);
        pintarCifraParticipantes(d.equipos, d.facultades, d.integrantes);
        pintarCifraDisciplinas(d.deportes, d.eventos);
        pintarCifraSanciones(d.sanciones);
        pintarProximos(d.eventos);
        poner('inicio-en-curso', htmlEnCurso(d.eventos));
        poner('inicio-ranking', htmlRanking(d.ranking));
        pintarSanciones(d.sanciones);
        pintarParticipantes(d.facultades, d.equipos, d.integrantes);
        pintarDisciplinas(d.deportes, d.eventos);
        pintarActividad(d.auditoria, d.errorAuditoria);
        pintarEstado(d.sinDatos);
    }

    function pintarEstado(sinDatos) {
        const $estado = document.getElementById('inicio-estado');
        if (!$estado) return;
        if (!sinDatos) {
            $estado.textContent = 'Actualizado a las ' + horaDe(new Date());
            return;
        }
        $estado.innerHTML = 'No se pudieron cargar los datos. '
            + '<button type="button" class="admin-btn admin-btn--sm" id="inicio-reintentar">Reintentar</button>';
        document.getElementById('inicio-reintentar').addEventListener('click', recargar);
    }

    // ============================================================
    // CIFRAS (fila superior)
    // ============================================================
    function cifra(nombre, valor, detalleHtml, unidad) {
        const $valor = document.getElementById('inicio-' + nombre + '-valor');
        const $detalle = document.getElementById('inicio-' + nombre + '-detalle');
        if ($valor) {
            const textoUnidad = unidad ? ' <span class="admin-inicio__unidad">' + escapar(unidad) + '</span>' : '';
            $valor.innerHTML = valor === null ? '—' : escapar(valor) + textoUnidad;
        }
        if ($detalle) $detalle.innerHTML = detalleHtml;
    }

    function pintarCifraEncuentros(eventos) {
        if (!eventos) {
            cifra('encuentros', null, escapar(NO_DISPONIBLE));
            return;
        }
        const cuantos = (estado) => eventos.filter(e => e.estado === estado).length;
        const estados = [
            ['curso', cuantos('en curso') + ' en curso'],
            ['pendiente', contar(cuantos('pendiente'), 'pendiente', 'pendientes')],
            ['final', contar(cuantos('finalizado'), 'finalizado', 'finalizados')]
        ];
        const detalle = estados.map(([tipo, texto]) =>
            '<span class="admin-inicio__punto admin-inicio__punto--' + tipo + '">' + escapar(texto) + '</span>'
        ).join('');
        cifra('encuentros', eventos.length, detalle);
    }

    function pintarCifraParticipantes(equipos, facultades, integrantes) {
        const partes = [];
        if (facultades) partes.push(contar(facultades.length, 'facultad', 'facultades'));
        if (integrantes) partes.push(contar(integrantes.length, 'integrante', 'integrantes'));
        const total = equipos ? equipos.length : null;
        cifra('participantes', total, partesDetalle(partes), total === 1 ? 'equipo' : 'equipos');
    }

    function pintarCifraDisciplinas(deportes, eventos) {
        if (!deportes) {
            cifra('disciplinas', null, escapar(NO_DISPONIBLE));
            return;
        }
        let detalle = '';
        if (eventos) {
            const conEncuentros = new Set(eventos.map(e => e.deporte_id));
            const usadas = deportes.filter(d => conEncuentros.has(d.id)).length;
            detalle = partesDetalle([usadas + ' con encuentros', (deportes.length - usadas) + ' sin encuentros']);
        }
        cifra('disciplinas', deportes.length, detalle);
    }

    function pintarCifraSanciones(sanciones) {
        if (!sanciones) {
            cifra('sanciones', null, escapar(NO_DISPONIBLE));
            return;
        }
        const total = sanciones.reduce((suma, s) => suma + (Number(s.puntos_descontados) || 0), 0);
        const detalle = total ? conSigno(total) + ' pts descontados en total' : 'Sin puntos descontados';
        cifra('sanciones', sanciones.length, escapar(detalle));
    }

    // ============================================================
    // CUADROS DE CADA PESTAÑA
    // ============================================================
    function pintarProximos(eventos) {
        if (!eventos) {
            poner('inicio-proximos', vacio(NO_DISPONIBLE));
            return;
        }
        const hoy = inicioDelDia(new Date());
        const pendientes = eventos.filter(e => e.estado === 'pendiente');
        const atrasados = pendientes.filter(e => esAnterior(e, hoy)).length;
        const proximos = pendientes.filter(e => !esAnterior(e, hoy)).sort(porFechaYHora).slice(0, MAX_PROXIMOS);
        let html = proximos.length
            ? '<ol class="admin-inicio__lista">' + proximos.map(filaProximo).join('') + '</ol>'
            : vacio('No hay encuentros programados de hoy en adelante.');
        if (atrasados) {
            html += nota(contar(atrasados, 'encuentro pendiente tiene', 'encuentros pendientes tienen') + ' la fecha pasada y sin iniciar.');
        }
        poner('inicio-proximos', html);
    }

    function filaProximo(evento) {
        const fecha = fechaDeEvento(evento.fecha);
        const lugar = evento.lugar ? '<span class="admin-inicio__detalle">' + escapar(evento.lugar) + '</span>' : '';
        return '<li class="admin-inicio__fila">'
            + '<span class="admin-inicio__cuando">'
            + '<span class="admin-inicio__dia">' + escapar(fecha ? textoDia(fecha) : 'Sin fecha') + '</span>'
            + '<span class="admin-inicio__hora">' + escapar(evento.hora || '—') + '</span>'
            + '</span>'
            + '<span class="admin-inicio__que">'
            + '<span class="admin-item__deporte">' + escapar(evento.deporte) + '</span>'
            + '<span class="admin-inicio__equipos">' + escapar(equiposDe(evento)) + '</span>'
            + lugar
            + '</span>'
            + '</li>';
    }

    function htmlEnCurso(eventos) {
        if (!eventos) return vacio(NO_DISPONIBLE);
        const enCurso = eventos.filter(e => e.estado === 'en curso').sort(porFechaYHora);
        if (!enCurso.length) return vacio('Ningún encuentro en curso.');
        let html = '<ul class="admin-inicio__lista">' + enCurso.slice(0, MAX_EN_CURSO).map(filaEnCurso).join('') + '</ul>';
        if (enCurso.length > MAX_EN_CURSO) html += nota('Y ' + (enCurso.length - MAX_EN_CURSO) + ' más en curso.');
        return html;
    }

    function filaEnCurso(evento) {
        const fecha = fechaDeEvento(evento.fecha);
        const cuando = [fecha ? textoDia(fecha) : '', evento.hora || ''].filter(Boolean).join(', ');
        return '<li class="admin-inicio__fila admin-inicio__fila--curso">'
            + '<span class="admin-inicio__que">'
            + '<span class="admin-item__deporte">' + escapar(evento.deporte) + '</span>'
            + '<span class="admin-inicio__equipos">' + escapar(equiposDe(evento)) + '</span>'
            + '</span>'
            + '<span class="admin-inicio__fecha">' + escapar(cuando) + '</span>'
            + '</li>';
    }

    // Todas las facultades, en el mismo orden que el medallero de Resultados:
    // por puntos y, si empatan, por nombre.
    function htmlRanking(ranking) {
        if (!ranking) return vacio(NO_DISPONIBLE);
        if (!ranking.length) return vacio('Aún no hay facultades registradas.');
        const ordenado = ranking.slice().sort((a, b) =>
            (Number(b.puntos) || 0) - (Number(a.puntos) || 0) || String(a.nombre).localeCompare(String(b.nombre))
        );
        return '<ol class="mini-ranking__lista admin-inicio__ranking">' + ordenado.map(filaRanking).join('') + '</ol>';
    }

    // El primero solo se destaca cuando de verdad va por delante, es decir, con puntos.
    function filaRanking(fila, i) {
        const destacado = i === 0 && (Number(fila.puntos) || 0) > 0;
        return '<li class="mini-ranking__item' + (destacado ? ' mini-ranking__item--primero' : '') + '">'
            + '<span class="mini-ranking__posicion">' + (i + 1) + '</span>'
            + '<img class="mini-ranking__logo" src="' + escapar(fila.logo_url || LOGO_RESPALDO) + '" alt="" loading="lazy">'
            + '<span class="mini-ranking__nombre">' + escapar(fila.nombre) + '</span>'
            + '<span class="mini-ranking__puntos">' + escapar(conSigno(Number(fila.puntos) || 0))
            + '<span class="admin-inicio__unidad-pts"> pts</span></span>'
            + '</li>';
    }

    // Las sanciones llegan de la más reciente a la más antigua.
    function pintarSanciones(sanciones) {
        if (!sanciones) {
            poner('inicio-sanciones', vacio(NO_DISPONIBLE));
            return;
        }
        if (!sanciones.length) {
            poner('inicio-sanciones', vacio('No hay sanciones aplicadas.'));
            return;
        }
        poner('inicio-sanciones', '<ul class="admin-inicio__lista">' + sanciones.slice(0, MAX_SANCIONES).map(filaSancion).join('') + '</ul>');
    }

    function filaSancion(sancion) {
        const fecha = instanteUtc(sancion.fecha);
        return '<li class="admin-inicio__fila admin-inicio__fila--sancion">'
            + '<span class="admin-inicio__puntos">' + escapar(conSigno(Number(sancion.puntos_descontados) || 0))
            + '<span class="admin-inicio__unidad-pts">pts</span></span>'
            + '<span class="admin-inicio__que">'
            + '<span class="admin-inicio__equipos">' + escapar(sancion.equipo_nombre) + '</span>'
            + '<span class="admin-inicio__detalle">' + escapar(sancion.motivo || 'Sin motivo') + '</span>'
            + '</span>'
            + '<span class="admin-inicio__fecha">' + escapar(fecha ? textoDia(fecha) : '') + '</span>'
            + '</li>';
    }

    function pintarParticipantes(facultades, equipos, integrantes) {
        if (!facultades) {
            poner('inicio-participantes', vacio(NO_DISPONIBLE));
            return;
        }
        if (!facultades.length) {
            poner('inicio-participantes', vacio('No hay facultades registradas.'));
            return;
        }
        const filas = facultades.map(f => ({ nombre: f.nombre, valor: Number(f.total_equipos) || 0 }));
        poner('inicio-participantes', barras(filas, 'equipo', 'equipos') + notaSinIntegrantes(equipos, integrantes));
    }

    function notaSinIntegrantes(equipos, integrantes) {
        if (!equipos || !integrantes || !equipos.length) return '';
        const conIntegrantes = new Set(integrantes.map(i => i.equipo_id));
        const sinIntegrantes = equipos.filter(e => !conIntegrantes.has(e.id));
        if (!sinIntegrantes.length) return nota('Todos los equipos tienen integrantes.');
        const nombres = sinIntegrantes.slice(0, MAX_NOMBRES).map(e => e.nombre).join(', ');
        const resto = sinIntegrantes.length > MAX_NOMBRES ? ' y ' + (sinIntegrantes.length - MAX_NOMBRES) + ' más' : '';
        return nota(contar(sinIntegrantes.length, 'equipo', 'equipos') + ' sin integrantes: ' + nombres + resto + '.');
    }

    function pintarDisciplinas(deportes, eventos) {
        if (!deportes || !eventos) {
            poner('inicio-disciplinas', vacio(NO_DISPONIBLE));
            return;
        }
        if (!deportes.length) {
            poner('inicio-disciplinas', vacio('No hay disciplinas registradas.'));
            return;
        }
        const porDeporte = {};
        eventos.forEach(e => { porDeporte[e.deporte_id] = (porDeporte[e.deporte_id] || 0) + 1; });
        const filas = deportes.map(d => ({ nombre: d.nombre, valor: porDeporte[d.id] || 0 }));
        const conEncuentros = filas.filter(f => f.valor > 0);
        const sinEncuentros = filas.filter(f => f.valor === 0).map(f => f.nombre);
        let html = conEncuentros.length
            ? barras(conEncuentros, 'encuentro', 'encuentros')
            : vacio('Todavía no hay encuentros en ninguna disciplina.');
        if (sinEncuentros.length) html += nota('Sin encuentros: ' + sinEncuentros.join(', ') + '.');
        poner('inicio-disciplinas', html);
    }

    function pintarActividad(auditoria, error) {
        if (!auditoria) {
            const sinPermiso = error && error.status === 403;
            poner('inicio-actividad', vacio(sinPermiso ? 'Tu usuario no tiene acceso a la auditoría.' : NO_DISPONIBLE));
            return;
        }
        if (!auditoria.length) {
            poner('inicio-actividad', vacio('Todavía no hay acciones registradas.'));
            return;
        }
        poner('inicio-actividad', '<ul class="admin-inicio__lista">' + auditoria.slice(0, MAX_ACTIVIDAD).map(filaActividad).join('') + '</ul>');
    }

    function filaActividad(registro) {
        const fecha = instanteUtc(registro.fecha);
        const cuando = fecha ? textoDia(fecha) + ', ' + horaDe(fecha) : '';
        return '<li class="admin-inicio__fila admin-inicio__fila--simple">'
            + '<span class="admin-inicio__accion">' + escapar(describirAccion(registro)) + '</span>'
            + '<span class="admin-inicio__detalle">' + escapar([registro.username, cuando].filter(Boolean).join(' · ')) + '</span>'
            + '</li>';
    }

    function describirAccion(registro) {
        const frase = FRASES[registro.accion + ' ' + registro.entidad]
            || (VERBOS[registro.accion] || registro.accion) + ' ' + (ENTIDADES[registro.entidad] || registro.entidad);
        const conId = registro.entidad_id && registro.entidad !== 'usuario' ? frase + ' #' + registro.entidad_id : frase;
        return conId.charAt(0).toUpperCase() + conId.slice(1);
    }

    // Barras horizontales: la más larga corresponde al valor más alto.
    function barras(filas, singular, plural) {
        const ordenadas = filas.slice().sort((a, b) => b.valor - a.valor || String(a.nombre).localeCompare(String(b.nombre), 'es'));
        const maximo = Math.max(1, ...ordenadas.map(f => f.valor));
        const visibles = ordenadas.slice(0, MAX_BARRAS).map(f => filaBarra(f, maximo, f.valor === 1 ? singular : plural));
        let html = '<ul class="admin-inicio__barras">' + visibles.join('') + '</ul>';
        if (ordenadas.length > MAX_BARRAS) html += nota('Y ' + (ordenadas.length - MAX_BARRAS) + ' más.');
        return html;
    }

    function filaBarra(fila, maximo, unidad) {
        const ancho = Math.round((fila.valor / maximo) * 100);
        return '<li class="admin-inicio__barra">'
            + '<span class="admin-inicio__barra-nombre">' + escapar(fila.nombre) + '</span>'
            + '<span class="admin-inicio__barra-pista" aria-hidden="true">'
            + '<span class="admin-inicio__barra-relleno" style="width:' + ancho + '%"></span>'
            + '</span>'
            + '<span class="admin-inicio__barra-valor">' + fila.valor
            + '<span class="admin-inicio__oculto"> ' + escapar(unidad) + '</span></span>'
            + '</li>';
    }

    // ============================================================
    // NAVEGACIÓN: cada cuadro lleva a su pestaña
    // ============================================================
    function enlazarCuadros() {
        document.querySelectorAll('#inicio [data-ir]').forEach(($enlace) => {
            $enlace.addEventListener('click', (evento) => {
                evento.preventDefault();
                irA($enlace.dataset.ir, $enlace.dataset.irSeccion);
            });
        });
    }

    function irA(pestana, idSeccion) {
        if (!window.adminTabs.mostrar(pestana)) return;
        if (pestana === 'participantes' && window.adminParticipantes) {
            window.adminParticipantes.cambiarVista('facultades');
        }
        const $pestana = document.getElementById(pestana);
        const $ancla = idSeccion ? document.getElementById(idSeccion) : null;
        const $destino = ($ancla && $ancla.closest('.admin-seccion')) || $pestana;
        desplazarHasta($destino, $destino === $pestana);
        enfocarTitulo($destino);
    }

    function desplazarHasta($destino, alPrincipio) {
        if (alPrincipio) {
            window.scrollTo(0, 0);
            return;
        }
        const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        $destino.scrollIntoView({ block: 'start', behavior: reducido ? 'auto' : 'smooth' });
    }

    // El foco pasa al título del destino para que el teclado y el lector de
    // pantalla sigan desde allí.
    function enfocarTitulo($destino) {
        const $titulo = $destino.querySelector('h1, h2');
        if (!$titulo) return;
        if (!$titulo.hasAttribute('tabindex')) $titulo.setAttribute('tabindex', '-1');
        $titulo.focus({ preventScroll: true });
    }

    // ============================================================
    // AYUDAS
    // ============================================================
    function poner(id, html) {
        const $elemento = document.getElementById(id);
        if ($elemento) $elemento.innerHTML = html;
    }

    function escapar(valor) {
        return String(valor ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
    }

    // Cada parte del detalle de una cifra se mantiene en una sola línea.
    function partesDetalle(partes) {
        return partes.map(parte => '<span class="admin-inicio__parte">' + escapar(parte) + '</span>').join('');
    }

    function vacio(texto) {
        return '<p class="admin-inicio__vacio">' + escapar(texto) + '</p>';
    }

    function nota(texto) {
        return '<p class="admin-inicio__nota">' + escapar(texto) + '</p>';
    }

    function contar(numero, singular, plural) {
        return numero + ' ' + (numero === 1 ? singular : plural);
    }

    function conSigno(numero) {
        return numero < 0 ? MENOS + Math.abs(numero) : String(numero);
    }

    function equiposDe(evento) {
        const nombres = (evento.participantes || []).map(p => p.facultad || p.equipo_nombre).filter(Boolean);
        return nombres.length ? nombres.join(' vs ') : 'Sin equipos';
    }

    // ============================================================
    // FECHAS
    // Los encuentros guardan la fecha del día (AAAA-MM-DD, hora local); la
    // auditoría y las sanciones, un instante en UTC.
    // ============================================================
    function fechaDeEvento(texto) {
        const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(texto || ''));
        return partes ? new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3])) : null;
    }

    function instanteUtc(valor) {
        if (!valor) return null;
        let texto = String(valor).trim().replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1');
        if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(texto)) texto += 'Z';
        const fecha = new Date(texto);
        return isNaN(fecha.getTime()) ? null : fecha;
    }

    function esAnterior(evento, hoy) {
        const fecha = fechaDeEvento(evento.fecha);
        return Boolean(fecha && fecha < hoy);
    }

    function porFechaYHora(a, b) {
        const fechaA = a.fecha || '9999-99-99';
        const fechaB = b.fecha || '9999-99-99';
        return fechaA.localeCompare(fechaB) || String(a.hora || '').localeCompare(String(b.hora || ''));
    }

    function inicioDelDia(fecha) {
        const dia = new Date(fecha);
        dia.setHours(0, 0, 0, 0);
        return dia;
    }

    function textoDia(fecha) {
        const diferencia = Math.round((inicioDelDia(fecha) - inicioDelDia(new Date())) / DIA_MS);
        const relativos = { '-1': 'Ayer', 0: 'Hoy', 1: 'Mañana' };
        if (relativos[diferencia]) return relativos[diferencia];
        const texto = DIAS[fecha.getDay()] + ' ' + fecha.getDate() + ' ' + MESES[fecha.getMonth()];
        return fecha.getFullYear() === new Date().getFullYear() ? texto : texto + ' ' + fecha.getFullYear();
    }

    function horaDe(fecha) {
        return String(fecha.getHours()).padStart(2, '0') + ':' + String(fecha.getMinutes()).padStart(2, '0');
    }

    return { init, recargar, irA };
})();
