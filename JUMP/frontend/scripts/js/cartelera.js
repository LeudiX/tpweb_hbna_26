document.addEventListener("DOMContentLoaded", () => {
    const grid = document.getElementById("calendario-grid");
    const mesActualTexto = document.getElementById("mes-actual");
    const btnPrev = document.getElementById("btn-prev");
    const btnNext = document.getElementById("btn-next");

    const modal = document.getElementById("modal-eventos");
    const btnCerrar = document.querySelector(".modal__cerrar");
    const tituloModal = document.getElementById("modal-fecha-titulo");
    const listaModal = document.getElementById("modal-lista");

    const btnHoy = document.getElementById("btn-hoy");

    // Fecha inicial: el mes en curso según la fecha local del navegador.
    // Si la URL trae ?fecha=YYYY-MM-DD (enlaces de Inicio), se abre en el mes de esa fecha.
    const hoy = new Date();
    const claveHoy = claveDeFecha(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    let fechaActual = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    try {
        const params = new URLSearchParams(window.location.search);
        const fechaParam = params.get('fecha');
        if (fechaParam) {
            const m = fechaParam.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            if (m) {
                fechaActual = new Date(parseInt(m[1]), parseInt(m[2]) - 1, 1);
            }
        }
    } catch {
        // Si la fecha de la URL no es válida, se conserva el mes inicial.
    }

    const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

    // Datos cargados desde /api/eventos via cartelera.controller.js
    // Se poblarán al llamar window.actualizarEventos(data)
    // 'data' es un objeto {fecha: [eventos]}, ya filtrado y agrupado
    let baseDeDatosEventos = {};

    // Función pública para que el controller poblé los datos y re-renderice
    window.actualizarEventos = (data) => {
        // data ya viene filtrada y agrupada {fecha: [eventos]} por el controller
        baseDeDatosEventos = data;
        renderizarCalendario();
    };

    // YYYY-MM-DD de un día (mes de 0 a 11), igual que las fechas de /api/eventos
    function claveDeFecha(año, mes, dia) {
        return `${año}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    }

    function esMesDeHoy() {
        return fechaActual.getFullYear() === hoy.getFullYear() && fechaActual.getMonth() === hoy.getMonth();
    }

    function renderizarCalendario() {
        // Limpiar el calendario actual
        grid.innerHTML = "";

        const año = fechaActual.getFullYear();
        const mes = fechaActual.getMonth();

        // Actualizar el título (Ej: Octubre 2026)
        mesActualTexto.textContent = `${meses[mes]} ${año}`;

        // El botón «Hoy» solo hace falta cuando se está viendo otro mes
        if (btnHoy) btnHoy.hidden = esMesDeHoy();

        // Cálculos matemáticos para armar el mes
        const primerDiaDelMes = new Date(año, mes, 1).getDay(); // Día de la semana en que cae el 1 (0-6)
        const diasEnElMes = new Date(año, mes + 1, 0).getDate(); // Total de días del mes actual
        const diasMesAnterior = new Date(año, mes, 0).getDate(); // Total de días del mes previo

        // 1. Rellenar los días inactivos del mes anterior para alinear la cuadrícula
        for (let i = primerDiaDelMes; i > 0; i--) {
            const diaAnterior = diasMesAnterior - i + 1;
            grid.innerHTML += `<div class="calendario__celda calendario__celda--inactiva">${diaAnterior}</div>`;
        }

        // 2. Rellenar los días activos del mes actual
        for (let i = 1; i <= diasEnElMes; i++) {
            // Formatear la fecha en YYYY-MM-DD para buscar en la base de datos
            const fechaClave = claveDeFecha(año, mes, i);

            // Buscar eventos para esta fecha específica
            const eventosDelDia = baseDeDatosEventos[fechaClave] || [];

            // Crear el HTML de las etiquetas (chips) si hay eventos
            let chipsHTML = "";
            eventosDelDia.forEach(evento => {
                chipsHTML += `<div class="calendario__evento-chip">${evento.deporte}: ${(evento.participantes || []).map(p => p.facultad).join(" vs ")}</div>`;
            });

            // Crear el elemento de la celda
            const celda = document.createElement("div");
            celda.className = "calendario__celda";
            if (fechaClave === claveHoy) {
                celda.classList.add("calendario__celda--hoy");
                celda.setAttribute("aria-current", "date");
                celda.title = "Hoy";
            }
            celda.innerHTML = `
                <span class="calendario__numero">${i}</span>
                ${chipsHTML}
            `;

            // Añadir el evento de clic a la celda para abrir el modal
            const fechaTexto = `${i} de ${meses[mes]}, ${año}`;
            celda.addEventListener("click", () => abrirModal(fechaTexto, eventosDelDia));

            grid.appendChild(celda);
        }
    }

    function abrirModal(fechaTexto, eventos) {
        tituloModal.textContent = fechaTexto;
        listaModal.innerHTML = ""; // Limpiar contenido anterior

        if (eventos.length > 0) {
            // Inyectar tarjetas por cada evento del día
            eventos.forEach(evento => {
                listaModal.innerHTML += `
                    <div class="evento-detalle">
                        <h3>${(evento.participantes || []).map(p => p.facultad).join(" vs ")}</h3>
                        <p><strong>Deporte:</strong> ${evento.deporte}</p>
                        <p><strong>Lugar:</strong> ${evento.lugar}</p>
                        <p><strong>Estado:</strong> ${evento.estado}</p>
                    </div>
                `;
            });
        } else {
            listaModal.innerHTML = "<p>No hay eventos deportivos programados para este día.</p>";
        }

        modal.classList.add("modal--activo");
    }

    // Controles de navegación
    btnPrev.addEventListener("click", () => {
        fechaActual.setMonth(fechaActual.getMonth() - 1);
        renderizarCalendario();
    });

    btnNext.addEventListener("click", () => {
        fechaActual.setMonth(fechaActual.getMonth() + 1);
        renderizarCalendario();
    });

    if (btnHoy) {
        btnHoy.addEventListener("click", () => {
            fechaActual = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
            renderizarCalendario();
        });
    }

    // Cerrar el modal
    btnCerrar.addEventListener("click", () => modal.classList.remove("modal--activo"));
    window.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("modal--activo");
    });

    // Cargar el calendario por primera vez al entrar a la página
    renderizarCalendario();
});
