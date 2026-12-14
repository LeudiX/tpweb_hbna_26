// admin.busqueda.js — Barra de búsqueda en vivo para los listados del panel.
//
// La búsqueda se hace en el navegador sobre los datos que cada pestaña ya
// tiene cargados: no hay llamadas nuevas a la API.
// - Ignora mayúsculas, tildes y espacios repetidos ("educacion" encuentra
//   "Educación"). Con varias palabras, cada una debe aparecer en la fila.
// - Escape o el botón ✕ vacían la búsqueda.
//
// Uso en tablas (sin tocar el script que pinta la tabla):
//   window.adminBusqueda.enlazarTabla({ inputId, tbodyId, columnas: [1, 2] });
//   La tabla se vuelve a filtrar sola cada vez que su script la repinta.
//
// Uso en listados con su propio filtrado (Eventos):
//   const campo = window.adminBusqueda.enlazarCampo(input, () => aplicar());
//   campo.valor(); campo.limpiar(); campo.mostrarContador(visibles, total);
//   window.adminBusqueda.coincide(['texto', 'otro'], campo.valor());

window.adminBusqueda = (function () {
    function normalizar(texto) {
        return String(texto == null ? '' : texto)
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .trim();
    }

    function coincide(textos, consulta) {
        const q = normalizar(consulta);
        if (!q) return true;
        const pajar = normalizar((textos || []).join(' '));
        return q.split(' ').every(palabra => pajar.includes(palabra));
    }

    function enlazarCampo(input, onCambio) {
        if (!input) return null;
        if (input._adminBusqueda) return input._adminBusqueda;

        const barra = input.closest('.admin-busqueda');
        const btnLimpiar = barra ? barra.querySelector('.admin-busqueda__limpiar') : null;
        const contador = barra ? barra.querySelector('.admin-busqueda__contador') : null;
        const avisar = typeof onCambio === 'function' ? onCambio : () => {};

        function sincronizarBoton() {
            if (btnLimpiar) btnLimpiar.hidden = input.value === '';
        }

        function limpiar(silencioso) {
            input.value = '';
            sincronizarBoton();
            if (!silencioso) avisar();
        }

        input.addEventListener('input', () => { sincronizarBoton(); avisar(); });
        input.addEventListener('keydown', ev => {
            if (ev.key === 'Escape' && input.value !== '') {
                ev.preventDefault();
                limpiar();
            }
        });
        // Evita que Enter envíe un formulario que envuelva la barra
        input.addEventListener('keydown', ev => { if (ev.key === 'Enter') ev.preventDefault(); });

        if (btnLimpiar) {
            btnLimpiar.addEventListener('click', () => {
                limpiar();
                input.focus();
            });
        }
        sincronizarBoton();

        const api = {
            valor: () => input.value,
            limpiar,
            mostrarContador(visibles, total) {
                if (!contador) return;
                contador.textContent = normalizar(input.value)
                    ? visibles + ' de ' + total
                    : '';
            }
        };
        input._adminBusqueda = api;
        return api;
    }

    function enlazarTabla(opciones) {
        const { inputId, tbodyId, columnas } = opciones || {};
        const input = document.getElementById(inputId);
        const tbody = document.getElementById(tbodyId);
        if (!input || !tbody) return null;

        // Aviso "Sin resultados" debajo de la tabla (fuera del tbody, para no
        // mezclarse con las filas que pinta cada pestaña).
        const ancla = tbody.closest('.admin-tabla-scroll') || tbody.closest('table');
        const vacio = document.createElement('p');
        vacio.className = 'admin-busqueda__vacio';
        vacio.setAttribute('role', 'status');
        vacio.hidden = true;
        ancla.insertAdjacentElement('afterend', vacio);

        let campo = null;

        function textosDeFila(tr) {
            const celdas = tr.cells;
            if (!Array.isArray(columnas) || columnas.length === 0) return [tr.textContent];
            return columnas.map(i => (celdas[i] ? celdas[i].textContent : ''));
        }

        function aplicar() {
            const consulta = campo ? campo.valor() : '';
            // Las filas de aviso ("Sin equipos.", etc.) ocupan toda la fila con colspan
            const filas = Array.from(tbody.rows).filter(tr => !tr.querySelector('td[colspan]'));
            let visibles = 0;
            filas.forEach(tr => {
                const ok = coincide(textosDeFila(tr), consulta);
                tr.hidden = !ok;
                if (ok) visibles++;
            });
            if (campo) campo.mostrarContador(visibles, filas.length);

            const hayConsulta = normalizar(consulta) !== '';
            const sinResultados = hayConsulta && filas.length > 0 && visibles === 0;
            vacio.hidden = !sinResultados;
            vacio.textContent = sinResultados ? 'Sin resultados para «' + consulta.trim() + '».' : '';
        }

        campo = enlazarCampo(input, aplicar);
        new MutationObserver(aplicar).observe(tbody, { childList: true });
        aplicar();
        return { aplicar, limpiar: () => campo.limpiar() };
    }

    // Tablas del panel que se filtran con su barra (columnas en las que se busca)
    const TABLAS = [
        { inputId: 'busqueda-sanciones', tbodyId: 'sanciones-tbody', columnas: [1, 2, 3, 5, 6] },
        { inputId: 'busqueda-facultades', tbodyId: 'facultades-tbody', columnas: [1] },
        { inputId: 'busqueda-equipos', tbodyId: 'equipos-tbody', columnas: [1, 2] },
        { inputId: 'busqueda-integrantes', tbodyId: 'integrantes-tbody', columnas: [1, 2, 3] },
        { inputId: 'busqueda-disciplinas', tbodyId: 'disciplinas-tbody', columnas: [1] },
        { inputId: 'busqueda-auditoria', tbodyId: 'auditoria-tbody', columnas: [2, 3, 4, 6] }
    ];

    function init() {
        TABLAS.forEach(enlazarTabla);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    return { normalizar, coincide, enlazarCampo, enlazarTabla };
})();
