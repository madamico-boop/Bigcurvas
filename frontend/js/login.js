// Al llegar al login se olvidan los datos del usuario anterior (ver js/marco.js)
try { sessionStorage.removeItem('bcUsuario'); } catch (e) {}

const loginForm =
    document.getElementById('loginForm');

const correoInput =
    document.getElementById('correo');

const passwordInput =
    document.getElementById('password');

const mensaje =
    document.getElementById('mensajeLogin');

const botonLogin =
    document.getElementById('botonLogin');

const textoBoton =
    botonLogin.querySelector('.login-boton-texto');

const togglePassword =
    document.getElementById('togglePassword');

const tarjeta =
    document.querySelector('.login-tarjeta');


const ICONO_OJO =
    '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';

const ICONO_OJO_TACHADO =
    '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2"/><path d="M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>';


// =====================================
// MENSAJES
// =====================================

function mostrarMensaje(texto, tipo = 'error') {

    mensaje.textContent = texto;

    mensaje.className =
        `login-mensaje visible ${tipo}`;

}


function ocultarMensaje() {

    mensaje.textContent = '';

    mensaje.className =
        'login-mensaje';

}


function sacudirTarjeta() {

    tarjeta.classList.remove('sacudir');

    // Fuerza el reinicio de la animación
    void tarjeta.offsetWidth;

    tarjeta.classList.add('sacudir');

}


function setCargando(cargando) {

    botonLogin.disabled = cargando;

    botonLogin.classList.toggle(
        'cargando',
        cargando
    );

    textoBoton.textContent =
        cargando
            ? 'Ingresando...'
            : 'Iniciar sesión';

}


// =====================================
// MOSTRAR / OCULTAR CONTRASEÑA
// =====================================

togglePassword.addEventListener('click', () => {

    const mostrar =
        passwordInput.type === 'password';

    passwordInput.type =
        mostrar ? 'text' : 'password';

    togglePassword.querySelector('svg').innerHTML =
        mostrar ? ICONO_OJO_TACHADO : ICONO_OJO;

    const etiqueta =
        mostrar
            ? 'Ocultar contraseña'
            : 'Mostrar contraseña';

    togglePassword.setAttribute('aria-label', etiqueta);
    togglePassword.setAttribute('title', etiqueta);

    passwordInput.focus();

});


// Al escribir de nuevo se limpia el error
[correoInput, passwordInput].forEach(input => {

    input.addEventListener('input', ocultarMensaje);

});


// =====================================
// ENVÍO DEL FORMULARIO
// =====================================

loginForm.addEventListener(
    'submit',
    async event => {

        event.preventDefault();

        const correo =
            correoInput.value.trim();

        const password =
            passwordInput.value;


        if (!correo || !password) {

            mostrarMensaje(
                'Ingresa tu correo y contraseña.'
            );

            sacudirTarjeta();

            return;

        }


        if (!correoInput.checkValidity()) {

            mostrarMensaje(
                'El correo no tiene un formato válido.'
            );

            sacudirTarjeta();

            correoInput.focus();

            return;

        }


        ocultarMensaje();

        setCargando(true);


        try {

            const respuesta =
                await fetch(
                    '/api/auth/login',
                    {
                        method: 'POST',

                        credentials: 'include',

                        headers: {
                            'Content-Type':
                                'application/json'
                        },

                        body:
                            JSON.stringify({
                                correo,
                                password
                            })

                    }
                );


            const resultado =
                await respuesta.json();


            if (!respuesta.ok) {

                mostrarMensaje(
                    resultado.mensaje ||
                    'No se pudo iniciar sesión'
                );

                sacudirTarjeta();

                passwordInput.select();

                setCargando(false);

                return;

            }


            textoBoton.textContent =
                '¡Listo! Entrando...';

            window.location.href =
                'dashboard.html';

        } catch (error) {

            console.error(error);

            mostrarMensaje(
                'Error al conectar con el servidor. Revisa que esté encendido.'
            );

            sacudirTarjeta();

            setCargando(false);

        }

    }
);
