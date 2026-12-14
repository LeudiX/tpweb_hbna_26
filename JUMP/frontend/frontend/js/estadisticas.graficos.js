// estadisticas.graficos.js — Dibuja los cuatro bloques de Estadísticas con lo que calcula
// estadisticas.calculos.js: la carrera por el título (Chart.js), el mapa de puntos (una
// tabla), quién pierde puntos (una lista) y el frente a frente (barras enfrentadas).
// La facultad destacada en el filtro se marca en todos.

(function () {
    const AZUL = '#1A1088';
    const GRIS_LINEA = '#C4C0D3';
    const GRIS_PUNTO = '#8D8AA0';
    const LIMA = '#C9F765';
    const TINTA = '#17162B';
    const TINTA_SUAVE = '#5B596F';
    const REJILLA = '#ECE9F1';
    const MENOS = '−';
    const FUENTE_NOMBRE = '600 13px "Barlow Condensed", "Arial Narrow", sans-serif';
    const FUENTE_NOMBRE_FUERTE = '700 13px "Barlow Condensed", "Arial Narrow", sans-serif';
    // Separación mínima entre dos nombres al final de las líneas de la carrera.
    const ALTO_NOMBRE = 14;
    // Los nombres más largos se recortan con «…» al final de su línea (el completo sale en la ayuda).
    const LARGO_NOMBRE = 14;
    // Límites de la escala del mapa: 1–7, 8–30, 31–45 y 46 o más (como su leyenda).
    const LIMITES_ESCALA = [7, 30, 45];
    const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

    // La facultad destacada, en azul y encima; el resto, en gris de contexto.
    const ESTILO_DESTACADA = {
        borderColor: AZUL, borderWidth: 2.5, pointHoverRadius: 5,
        pointBackgroundColor: LIMA, pointBorderColor: AZUL, pointBorderWidth: 2, order: 0
    };
    const ESTILO_CONTEXTO = {
        borderColor: GRIS_LINEA, borderWidth: 1.5, pointHoverRadius: 3,
        pointBackgroundColor: GRIS_PUNTO, pointBorderColor: GRIS_PUNTO, pointBorderWidth: 0, order: 1
    };

    const escapar = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
    const conSigno = (numero) => (numero < 0 ? MENOS + Math.abs(numero) : String(numero));
    const plural = (numero, uno, varios) => numero + ' ' + (numero === 1 ? uno : varios);
    const porId = (id) => document.getElementById(id);
    const oculto = (texto) => '<span class="estadisticas__oculto">' + escapar(texto) + '</span>';

    let graficoCarrera = null;

    // Muestra el bloque o, si los filtros no dejan datos, su aviso.
    function alternar($contenido, $aviso, hayDatos) {
        if ($contenido) $contenido.hidden = !hayDatos;
        if ($aviso) $aviso.hidden = hayDatos;
    }

    // Logo (si la facultad tiene uno propio) y nombre.
    function facultad(nombre, logos) {
        const logo = logos[nombre];
        return '<span class="estadisticas__facultad">'
            + (logo ? '<img class="estadisticas__facultad-logo" src="' + escapar(logo) + '" alt="">' : '')
            + '<span class="estadisticas__facultad-nombre">' + escapar(nombre) + '</span></span>';
    }

    // «5 feb»; si la temporada pasa de un año a otro, «5 feb 2026».
    function etiquetaDia(dia, conAnio) {
        if (!dia) return 'Sin fecha';
        const [anio, mes, numero] = dia.split('-').map(Number);
        return numero + ' ' + MESES[mes - 1] + (conAnio ? ' ' + anio : '');
    }

    // ============================================================
    // 1. LA CARRERA POR EL TÍTULO
    // ============================================================

    const recortar = (nombre) => (nombre.length > LARGO_NOMBRE ? nombre.slice(0, LARGO_NOMBRE - 1).trimEnd() + '…' : nombre);

    // Si dos nombres caerían uno encima del otro, se separan lo justo, sin salir del gráfico.
    function separarNombres(etiquetas, arriba, abajo) {
        etiquetas.sort((a, b) => a.y - b.y);
        etiquetas.forEach((etiqueta, i) => {
            const minimo = i ? etiquetas[i - 1].yTexto + ALTO_NOMBRE : arriba;
            etiqueta.yTexto = Math.max(etiqueta.y, minimo);
        });
        for (let i = etiquetas.length - 1; i >= 0; i -= 1) {
            const maximo = i === etiquetas.length - 1 ? abajo : etiquetas[i + 1].yTexto - ALTO_NOMBRE;
            etiquetas[i].yTexto = Math.min(etiquetas[i].yTexto, maximo);
        }
    }

    // Nombre y puntos al final de cada línea; la destacada, en negrita.
    const nombresAlFinal = {
        id: 'nombresAlFinal',
        afterDatasetsDraw(chart) {
            const { ctx, chartArea } = chart;
            const etiquetas = chart.data.datasets.map((serie, i) => {
                const puntos = chart.getDatasetMeta(i).data;
                const ultimo = puntos[puntos.length - 1];
                return ultimo ? { serie, x: ultimo.x, y: ultimo.y } : null;
            }).filter(Boolean);
            separarNombres(etiquetas, chartArea.top + 6, chartArea.bottom - 6);
            ctx.save();
            ctx.textBaseline = 'middle';
            etiquetas.forEach(({ serie, x, yTexto }) => {
                ctx.font = serie.destacada ? FUENTE_NOMBRE_FUERTE : FUENTE_NOMBRE;
                ctx.fillStyle = serie.destacada ? TINTA : TINTA_SUAVE;
                ctx.fillText(serie.nombreFinal, x + 10, yTexto);
            });
            ctx.restore();
        }
    };

    // Al pasar por el gráfico, una línea vertical marca la jornada de la ayuda.
    const reglaDeJornada = {
        id: 'reglaDeJornada',
        beforeDatasetsDraw(chart) {
            const activos = chart.tooltip ? chart.tooltip.getActiveElements() : [];
            if (!activos.length) return;
            const { ctx, chartArea } = chart;
            ctx.save();
            ctx.strokeStyle = GRIS_PUNTO;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(activos[0].element.x, chartArea.top);
            ctx.lineTo(activos[0].element.x, chartArea.bottom);
            ctx.stroke();
            ctx.restore();
        }
    };

    // Ancho del nombre más largo, para dejarle sitio a la derecha del gráfico.
    function anchoNombres(lineas) {
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.font = FUENTE_NOMBRE_FUERTE;
        return Math.max(0, ...lineas.map((linea) => ctx.measureText(linea.nombreFinal).width));
    }

    function lineaDe(serie, destacada) {
        const ultimo = serie.valores.length - 1;
        return {
            ...(destacada ? ESTILO_DESTACADA : ESTILO_CONTEXTO),
            label: serie.nombre,
            data: serie.valores,
            destacada,
            nombreFinal: recortar(serie.nombre) + '  ' + conSigno(serie.valores[ultimo]),
            pointRadius: serie.valores.map((_, i) => (destacada && i === ultimo ? 5 : 0)),
            pointHitRadius: 6,
            tension: 0
        };
    }

    // Texto alternativo: cómo termina la carrera.
    function describirCarrera(datos) {
        const finales = datos.series
            .map((serie) => ({ nombre: serie.nombre, puntos: serie.valores[serie.valores.length - 1] }))
            .sort((a, b) => b.puntos - a.puntos)
            .map((fila) => fila.nombre + ' ' + conSigno(fila.puntos));
        return 'Carrera por el título, puntos tras la última jornada: ' + finales.join(', ') + '.';
    }

    // Quita el gráfico anterior y, si no hay datos, deja un aviso en su lugar.
    function prepararCarrera(hayDatos) {
        if (graficoCarrera) {
            graficoCarrera.destroy();
            graficoCarrera = null;
        }
        const lienzo = porId('grafico-carrera');
        if (!lienzo) return null;
        let $aviso = lienzo.parentElement.querySelector('.estadisticas__grafico-vacio');
        if (!$aviso) {
            $aviso = document.createElement('p');
            $aviso.className = 'estadisticas__grafico-vacio';
            $aviso.textContent = 'Todavía no hay resultados con estos filtros.';
            lienzo.parentElement.appendChild($aviso);
        }
        alternar(lienzo, $aviso, hayDatos);
        return lienzo;
    }

    function opcionesCarrera(minimo, margenDerecho) {
        return {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 8, right: margenDerecho } },
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    itemSort: (a, b) => b.parsed.y - a.parsed.y,
                    callbacks: { label: (item) => ' ' + item.dataset.label + ': ' + conSigno(item.parsed.y) + ' pts' }
                }
            },
            scales: {
                x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 16 } },
                y: {
                    // Una sanción temprana puede dejar a alguien bajo cero: el eje baja lo justo.
                    min: minimo < 0 ? Math.floor(minimo / 10) * 10 : 0,
                    grid: { color: REJILLA },
                    border: { display: false },
                    // Sin la marca del suelo (−10) pegada al 0: solo las cifras redondas.
                    ticks: { maxTicksLimit: 6, precision: 0, includeBounds: false }
                }
            }
        };
    }

    function pintarCarrera(datos, destacada) {
        const hayDatos = datos.dias.length > 0;
        const lienzo = prepararCarrera(hayDatos);
        if (!lienzo) return;
        if (!hayDatos) {
            lienzo.setAttribute('aria-label', 'Carrera por el título: todavía no hay resultados con estos filtros.');
            return;
        }
        const conAnio = new Set(datos.dias.filter(Boolean).map((dia) => dia.slice(0, 4))).size > 1;
        const lineas = datos.series.map((serie) => lineaDe(serie, serie.nombre === destacada));
        const minimo = Math.min(0, ...datos.series.flatMap((serie) => serie.valores));
        lienzo.setAttribute('aria-label', describirCarrera(datos));
        graficoCarrera = new Chart(lienzo, {
            type: 'line',
            data: { labels: ['Inicio', ...datos.dias.map((dia) => etiquetaDia(dia, conAnio))], datasets: lineas },
            options: opcionesCarrera(minimo, Math.ceil(anchoNombres(lineas)) + 16),
            plugins: [reglaDeJornada, nombresAlFinal]
        });
    }

    // ============================================================
    // 2. DÓNDE SUMA CADA FACULTAD (mapa de puntos)
    // ============================================================

    function nivel(puntos) {
        if (puntos <= 0) return 0;
        const paso = LIMITES_ESCALA.findIndex((limite) => puntos <= limite);
        return paso === -1 ? LIMITES_ESCALA.length + 1 : paso + 1;
    }

    // Abreviatura de cada deporte para el móvil: tres letras, o las que hagan falta
    // para que dos deportes no se confundan.
    function abreviaturas(deportes) {
        return deportes.map((deporte) => {
            const repetida = (largo) => deportes.some((otro) => otro !== deporte
                && otro.slice(0, largo).toLowerCase() === deporte.slice(0, largo).toLowerCase());
            let largo = 3;
            while (largo < deporte.length && repetida(largo)) largo += 1;
            return deporte.slice(0, largo).toUpperCase();
        });
    }

    // Cabecera con el nombre entero en PC y abreviado en el móvil (el lector de
    // pantalla siempre lee el entero).
    const cabeceraDoble = (largo, corto) => '<span class="estadisticas__mapa-largo">' + escapar(largo) + '</span>'
        + '<span class="estadisticas__mapa-corto" aria-hidden="true">' + escapar(corto) + '</span>';

    function celdaDelMapa(fila, deporte) {
        const puntos = fila.porDeporte[deporte] || 0;
        return '<td class="estadisticas__nivel-' + nivel(puntos) + '" title="' + escapar(fila.nombre + ' · ' + deporte + ': ' + puntos + ' pts') + '">'
            + (puntos || '<span aria-hidden="true">·</span>' + oculto('0')) + '</td>';
    }

    function filaDelMapa(fila, datos, opciones) {
        return '<tr' + (fila.nombre === opciones.destacada ? ' class="estadisticas__mapa-fila--destacada"' : '') + '>'
            + '<th scope="row">' + facultad(fila.nombre, opciones.logos) + '</th>'
            + datos.deportes.map((deporte) => celdaDelMapa(fila, deporte)).join('')
            + (opciones.conTotal ? '<td class="estadisticas__mapa-total">' + fila.total + '</td>' : '')
            + '</tr>';
    }

    function pintarMapa(datos, destacada, logos) {
        const $tabla = porId('mapa-puntos');
        if (!$tabla) return;
        const hayDatos = datos.deportes.length > 0;
        alternar($tabla, porId('mapa-vacio'), hayDatos);
        if (!hayDatos) {
            $tabla.innerHTML = '';
            return;
        }
        // Con un solo deporte el total repetiría la misma cifra.
        const opciones = { destacada, logos, conTotal: datos.deportes.length > 1 };
        // Cada deporte necesita al menos 1,375rem (más 6,25rem de nombre y total en la
        // pantalla más estrecha): con muchos deportes en un móvil, el mapa se desplaza
        // dentro de su caja en lugar de apretar las cifras.
        const columnas = datos.deportes.length + 2;
        const separaciones = (2 * (columnas + 1)) + 'px';
        $tabla.style.minWidth = 'calc(' + (6.25 + datos.deportes.length * 1.375) + 'rem + ' + separaciones + ')';
        // Con pocos deportes (por ejemplo, al filtrar uno) las columnas no pasan de 8rem.
        $tabla.style.maxWidth = 'calc(' + (8.5 + (opciones.conTotal ? 4.5 : 0) + datos.deportes.length * 8) + 'rem + ' + separaciones + ')';
        const cortos = abreviaturas(datos.deportes);
        $tabla.innerHTML = '<thead><tr><th scope="col">' + cabeceraDoble('Facultad', 'Fac.') + '</th>'
            + datos.deportes.map((deporte, i) => '<th scope="col" title="' + escapar(deporte) + '">' + cabeceraDoble(deporte, cortos[i]) + '</th>').join('')
            + (opciones.conTotal ? '<th scope="col" class="estadisticas__mapa-total">' + cabeceraDoble('Total', 'Tot.') + '</th>' : '')
            + '</tr></thead><tbody>'
            + datos.filas.map((fila) => filaDelMapa(fila, datos, opciones)).join('')
            + '</tbody>';
    }

    // ============================================================
    // 3. QUIÉN PIERDE PUNTOS
    // ============================================================

    function detalleSancion(fila) {
        const { motivo, deporte, dia } = fila.ultima;
        const donde = [deporte, dia && etiquetaDia(dia, false)].filter(Boolean).join(', ');
        return escapar(plural(fila.sanciones, 'sanción', 'sanciones') + ' · última: ' + (motivo || 'sin motivo'))
            + (donde ? ' <span class="estadisticas__sin-corte">(' + escapar(donde) + ')</span>' : '');
    }

    function pintarSanciones(filas, destacada, logos) {
        const $lista = porId('lista-sanciones');
        if (!$lista) return;
        alternar($lista, porId('sanciones-vacio'), filas.length > 0);
        const peor = Math.max(1, ...filas.map((fila) => Math.abs(fila.puntos)));
        $lista.innerHTML = filas.map((fila) => '<li class="estadisticas__sancion'
            + (fila.nombre === destacada ? ' estadisticas__sancion--destacada' : '') + '">'
            + facultad(fila.nombre, logos)
            + '<span class="estadisticas__sancion-barra" aria-hidden="true"><i style="width:'
            + ((Math.abs(fila.puntos) / peor) * 100).toFixed(1) + '%"></i></span>'
            + '<span class="estadisticas__sancion-puntos">' + conSigno(fila.puntos) + oculto(' puntos') + '</span>'
            + '<span class="estadisticas__sancion-detalle">' + detalleSancion(fila) + '</span></li>').join('');
    }

    // ============================================================
    // 4. FRENTE A FRENTE
    // ============================================================

    const clave = (lado) => '<span class="estadisticas__clave estadisticas__clave--' + lado + '" aria-hidden="true"></span>';

    const ladoH2H = (lado, logos, modificador) => '<div class="estadisticas__h2h-lado' + modificador + '">'
        + facultad(lado.nombre, logos)
        + '<span class="estadisticas__h2h-total">' + conSigno(lado.total) + oculto(' puntos') + '</span></div>';

    function filaH2H(fila, comparacion, maximo) {
        const barra = (valor, lado) => '<span class="estadisticas__h2h-barra estadisticas__h2h-barra--' + lado + '">'
            + '<i style="width:' + ((valor / maximo) * 100).toFixed(1) + '%"></i>'
            + (valor ? String(valor) : '<span class="estadisticas__h2h-cero">0</span>') + '</span>';
        return '<div class="estadisticas__h2h-fila">'
            + oculto(fila.deporte + ': ' + comparacion.a.nombre + ' ' + fila.a + ', ' + comparacion.b.nombre + ' ' + fila.b + '.')
            + '<span class="estadisticas__h2h-visual" aria-hidden="true">' + barra(fila.a, 'a')
            + '<span class="estadisticas__h2h-deporte">' + escapar(fila.deporte) + '</span>'
            + barra(fila.b, 'b') + '</span></div>';
    }

    function enUnDeporte(fila, nombreA, nombreB) {
        if (fila.a === fila.b) return 'Empatan en ' + escapar(fila.deporte) + '.';
        return (fila.a > fila.b ? nombreA : nombreB) + ' suma más en ' + escapar(fila.deporte) + '.';
    }

    // «CITEC gana en 3, FTE en 2 y empatan en 1.»
    function quienGana(comparacion) {
        const { disciplinas, ganaA, ganaB, empates } = comparacion;
        const nombreA = clave('a') + escapar(comparacion.a.nombre);
        const nombreB = clave('b') + escapar(comparacion.b.nombre);
        if (!disciplinas.length) return 'Ninguna de las dos ha sumado puntos con estos filtros.';
        if (disciplinas.length === 1) return enUnDeporte(disciplinas[0], nombreA, nombreB);
        if (!ganaA && !ganaB) return 'Empatan en las ' + empates + ' disciplinas.';
        const partes = [];
        if (ganaA) partes.push(nombreA + ' gana en ' + ganaA);
        if (ganaB) partes.push(nombreB + (ganaA ? ' en ' : ' gana en ') + ganaB);
        if (empates) partes.push('empatan en ' + empates);
        return partes.slice(0, -1).join(', ') + (partes.length > 1 ? ' y ' : '') + partes[partes.length - 1] + '.';
    }

    function sancionesH2H({ a, b }) {
        if (!a.sanciones && !b.sanciones) return ' Ninguna tiene sanciones.';
        return ' Sanciones: ' + escapar(a.nombre) + ' ' + conSigno(a.sanciones) + ', ' + escapar(b.nombre) + ' ' + conSigno(b.sanciones) + '.';
    }

    // Sin comparación (la misma facultad a los dos lados o menos de dos facultades)
    // se muestra `mensaje`.
    function pintarFrenteAFrente(comparacion, logos, mensaje) {
        const $destino = porId('frente-a-frente');
        if (!$destino) return;
        if (!comparacion) {
            $destino.innerHTML = '<p class="estadisticas__aviso">' + escapar(mensaje) + '</p>';
            return;
        }
        const maximo = Math.max(1, ...comparacion.disciplinas.flatMap((fila) => [fila.a, fila.b]));
        $destino.innerHTML = '<div class="estadisticas__h2h-equipos">'
            + ladoH2H(comparacion.a, logos, '')
            + '<span class="estadisticas__h2h-vs">Total</span>'
            + ladoH2H(comparacion.b, logos, ' estadisticas__h2h-lado--b') + '</div>'
            + comparacion.disciplinas.map((fila) => filaH2H(fila, comparacion, maximo)).join('')
            + '<p class="estadisticas__h2h-resumen">' + quienGana(comparacion) + sancionesH2H(comparacion) + '</p>';
    }

    window.estadisticasGraficos = { pintarCarrera, pintarMapa, pintarSanciones, pintarFrenteAFrente };
})();
