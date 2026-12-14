// admin.tabs.js — Controlador: cambio de pestañas del admin.
// Reutilizable por todos los tabs. mostrar(id) también lo usan el Inicio (cada
// cuadro lleva a su pestaña) y el controlador (el panel siempre abre en Inicio).

window.adminTabs = (function () {
    function mostrar(targetId) {
        const tabs = document.querySelectorAll('.admin-tab');
        if (!Array.prototype.some.call(tabs, tab => tab.id === targetId)) return false;
        document.querySelectorAll('.header__nav-link--admin').forEach(nav => {
            nav.classList.toggle('active', nav.getAttribute('data-target') === targetId);
        });
        tabs.forEach(tab => tab.classList.toggle('active-tab', tab.id === targetId));
        return true;
    }

    function init() {
        document.querySelectorAll('.header__nav-link--admin').forEach(link => {
            link.addEventListener('click', (evento) => {
                evento.preventDefault();
                mostrar(link.getAttribute('data-target'));
            });
        });
    }

    return { init, mostrar };
})();
