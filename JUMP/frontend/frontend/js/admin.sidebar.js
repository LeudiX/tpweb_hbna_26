// admin.sidebar.js — Sidebar del admin: menú en tablet y móvil, y cierre de sesión.
// El cambio de pestañas sigue en admin.tabs.js.

window.adminSidebar = (function () {
    const CLASE_ABIERTO = 'admin-sidebar--abierto';
    const pantallaCompacta = window.matchMedia('(max-width: 1024px)');
    let $sidebar = null;
    let $menu = null;

    function estaAbierto() {
        return $sidebar.classList.contains(CLASE_ABIERTO);
    }

    function abrir() {
        $sidebar.classList.add(CLASE_ABIERTO);
        $menu.setAttribute('aria-expanded', 'true');
        $menu.setAttribute('aria-label', 'Cerrar menú');
        document.body.classList.add('admin-menu-abierto');
        const $activa = $sidebar.querySelector('.header__nav-link--admin.active');
        if ($activa) $activa.focus();
    }

    function cerrar(devolverFoco) {
        $sidebar.classList.remove(CLASE_ABIERTO);
        $menu.setAttribute('aria-expanded', 'false');
        $menu.setAttribute('aria-label', 'Abrir menú');
        document.body.classList.remove('admin-menu-abierto');
        if (devolverFoco) $menu.focus();
    }

    function enlazarMenu($fondo) {
        $menu.addEventListener('click', () => (estaAbierto() ? cerrar(false) : abrir()));
        if ($fondo) $fondo.addEventListener('click', () => cerrar(true));
        document.addEventListener('keydown', (evento) => {
            if (evento.key === 'Escape' && estaAbierto()) cerrar(true);
        });
        // Elegir una pestaña o salir del menú con el teclado lo cierra.
        $sidebar.querySelectorAll('.header__nav-link--admin').forEach((enlace) => {
            enlace.addEventListener('click', () => { if (estaAbierto()) cerrar(false); });
        });
        $sidebar.addEventListener('focusout', (evento) => {
            if (estaAbierto() && evento.relatedTarget && !$sidebar.contains(evento.relatedTarget)) cerrar(false);
        });
        // Al pasar a pantalla de PC el sidebar queda fijo: no hay menú que cerrar.
        pantallaCompacta.addEventListener('change', (evento) => {
            if (!evento.matches && estaAbierto()) cerrar(false);
        });
    }

    async function cerrarSesion(evento) {
        const $boton = evento.currentTarget;
        const $texto = $boton.querySelector('.header__admin-label');
        $boton.disabled = true;
        if ($texto) $texto.textContent = 'Cerrando sesión…';
        // authApi.logout avisa al servidor y borra la sesión guardada aunque el servidor no responda.
        await window.authApi.logout();
        window.location.href = 'index.html';
    }

    function init() {
        $sidebar = document.getElementById('admin-sidebar');
        if (!$sidebar) return;
        $menu = document.getElementById('admin-menu');
        if ($menu) enlazarMenu(document.getElementById('admin-sidebar-fondo'));
        const $salir = document.getElementById('btn-cerrar-sesion');
        if ($salir) $salir.addEventListener('click', cerrarSesion);
    }

    return { init };
})();
