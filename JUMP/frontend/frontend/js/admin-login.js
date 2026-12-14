// admin-login.js — Submit del modal de login (form-admin).
// Depende de auth.api.js (window.authApi) y api-client.js (window.apiClient).
// NO abre ni cierra el modal (eso lo hace formulario.js).
// Muestra el error de credenciales inline dentro del modal (no alert).
// Con credenciales correctas confirma el acceso (el botón se vuelve verde y
// dibuja una marca) y entra al panel poco después; con movimiento reducido,
// entra casi de inmediato.

document.addEventListener('DOMContentLoaded', () => {
    const formAdmin = document.getElementById('form-admin');
    if (!formAdmin) return;

    const DESTINO = '/jump/frontend/html/admin.html';
    const ESPERA_SALIDA_MS = 650;
    const ESPERA_ENTRADA_MS = 900;
    const ESPERA_ENTRADA_REDUCIDA_MS = 300;

    const modal = document.getElementById('modal-admin');
    const contenido = formAdmin.closest('.modal-admin__contenido');
    const errorBox = document.getElementById('login-error');
    const estadoBox = document.getElementById('login-estado');
    const userInput = document.getElementById('admin-user');
    const passInput = document.getElementById('admin-pass');
    const btnSubmit = formAdmin.querySelector('[type="submit"]');
    const textoBtn = btnSubmit ? (btnSubmit.querySelector('.modal-admin__btn-texto') || btnSubmit) : null;
    const textoInicial = textoBtn ? textoBtn.textContent : '';
    const inputs = [userInput, passInput].filter(Boolean);
    const movimientoReducido = () =>
        Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let enviando = false;
    let temporizadores = [];

    const limpiarErrorCampo = (campo) => {
        if (!campo) return;
        campo.parentElement.classList.remove('modal-admin__grupo--credenciales-error');
        campo.removeAttribute('aria-invalid');
    };
    const limpiarErroresCampos = () => inputs.forEach(limpiarErrorCampo);
    const marcarErrorCampo = (campo) => {
        if (!campo) return;
        campo.parentElement.classList.add('modal-admin__grupo--credenciales-error');
        campo.setAttribute('aria-invalid', 'true');
    };

    const mostrarError = (msg) => {
        if (!errorBox) return;
        errorBox.textContent = msg;
        errorBox.style.display = 'block';
        errorBox.classList.add('modal-admin__error--visible');
    };
    const ocultarError = () => {
        if (!errorBox) return;
        errorBox.textContent = '';
        errorBox.style.display = 'none';
        errorBox.classList.remove('modal-admin__error--visible');
    };

    const anunciar = (msg) => {
        if (estadoBox) estadoBox.textContent = msg;
    };

    const ponerTextoBoton = (texto) => {
        if (textoBtn) textoBtn.textContent = texto;
    };

    const ponerCargando = (activo) => {
        if (!btnSubmit) return;
        btnSubmit.disabled = activo;
        btnSubmit.classList.toggle('modal-admin__btn-submit--cargando', activo);
        if (activo) {
            btnSubmit.setAttribute('aria-busy', 'true');
        } else {
            btnSubmit.removeAttribute('aria-busy');
        }
        ponerTextoBoton(activo ? 'Verificando…' : textoInicial);
    };

    // Sacude el formulario una vez; se reinicia si ya se estaba sacudiendo.
    const sacudir = () => {
        if (movimientoReducido()) return;
        formAdmin.classList.remove('modal-admin__form--error');
        void formAdmin.offsetWidth;
        formAdmin.classList.add('modal-admin__form--error');
    };
    formAdmin.addEventListener('animationend', (e) => {
        if (e.target === formAdmin) formAdmin.classList.remove('modal-admin__form--error');
    });

    const mostrarExito = () => {
        if (btnSubmit) {
            btnSubmit.classList.remove('modal-admin__btn-submit--cargando');
            btnSubmit.classList.add('modal-admin__btn-submit--exito');
            btnSubmit.removeAttribute('aria-busy');
        }
        ponerTextoBoton('Acceso concedido');
        if (contenido) contenido.classList.add('modal-admin__contenido--exito');
        anunciar('Acceso concedido. Entrando al panel de administración.');
    };

    const entrarAlPanel = () => {
        if (movimientoReducido()) {
            temporizadores.push(setTimeout(() => { window.location.href = DESTINO; }, ESPERA_ENTRADA_REDUCIDA_MS));
            return;
        }
        temporizadores.push(setTimeout(() => {
            if (contenido) contenido.classList.add('modal-admin__contenido--saliendo');
        }, ESPERA_SALIDA_MS));
        temporizadores.push(setTimeout(() => { window.location.href = DESTINO; }, ESPERA_ENTRADA_MS));
    };

    // Si el navegador devuelve esta página desde su caché (botón Atrás desde el
    // panel), se deja el modal cerrado y el formulario como al principio.
    const restablecer = () => {
        temporizadores.forEach(clearTimeout);
        temporizadores = [];
        enviando = false;
        if (btnSubmit) btnSubmit.classList.remove('modal-admin__btn-submit--exito');
        ponerCargando(false);
        if (contenido) contenido.classList.remove('modal-admin__contenido--exito', 'modal-admin__contenido--saliendo');
        if (modal) modal.classList.remove('modal-admin--activo');
        if (passInput) passInput.value = '';
        limpiarErroresCampos();
        ocultarError();
        anunciar('');
    };
    window.addEventListener('pageshow', (e) => {
        if (e.persisted) restablecer();
    });

    inputs.forEach((campo) => campo.addEventListener('input', () => {
        limpiarErroresCampos();
        ocultarError();
    }));

    formAdmin.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (enviando) return;
        ocultarError();
        limpiarErroresCampos();

        if (!userInput || !passInput) return;

        const username = userInput.value.trim();
        const password = passInput.value;

        if (!username || !password) {
            if (!username) marcarErrorCampo(userInput);
            if (!password) marcarErrorCampo(passInput);
            mostrarError('Ingresa usuario y contraseña');
            sacudir();
            return;
        }

        enviando = true;
        ponerCargando(true);
        anunciar('Verificando credenciales…');

        try {
            const res = await window.authApi.login(username, password);
            if (res && res.token) {
                window.authApi.setSession(res.token, res.user);
                mostrarExito();
                entrarAlPanel();
                return;
            }
            enviando = false;
            ponerCargando(false);
            anunciar('');
            mostrarError('Respuesta inválida del servidor');
            sacudir();
        } catch (err) {
            enviando = false;
            ponerCargando(false);
            anunciar('');
            // err.status === 401 en credenciales incorrectas
            const mensaje = (err.data && err.data.error) ? err.data.error : 'Credenciales incorrectas';
            if (err.status === 401) {
                marcarErrorCampo(userInput);
                marcarErrorCampo(passInput);
            }
            mostrarError(mensaje);
            sacudir();
            // Limpiar el campo de contraseña
            passInput.value = '';
            passInput.focus();
        }
    });
});
