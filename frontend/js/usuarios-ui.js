// =====================================================
// MEJORAS VISUALES DE "USUARIOS"
// Este archivo no cambia la lógica de usuarios.js:
// solo convierte los formularios en ventanas emergentes
// y mejora cómo se ve la página.
// =====================================================

(function () {

    const $ = id => document.getElementById(id);

    const tablaUsuariosUi = $('tablaUsuarios');
    const modalNuevo = $('modalNuevoUsuario');
    const modalEditar = $('editarUsuarioSection');
    const modalPassword = $('passwordUsuarioSection');
    const tarjetasKpi = document.querySelectorAll('.usu-kpi');

    const modales = [modalPassword, modalEditar, modalNuevo];


    // =====================================
    // AVISO FLOTANTE
    // =====================================

    function mostrarAviso(texto, tipo) {
        const anterior = document.querySelector('.usu-toast');
        if (anterior) anterior.remove();

        const aviso = document.createElement('div');
        aviso.className = 'usu-toast' + (tipo === 'error' ? ' usu-toast-error' : '');
        aviso.textContent = (tipo === 'error' ? '⚠ ' : '✓ ') + texto;
        document.body.appendChild(aviso);

        setTimeout(() => aviso.remove(), 3800);
    }


    // =====================================
    // ABRIR Y CERRAR VENTANAS
    // =====================================

    function revisarScroll() {
        document.body.style.overflow = modales.some(m => !m.hidden) ? 'hidden' : '';
    }

    function cerrarModal(modal) {
        if (modal === modalEditar) return $('cancelarEdicionUsuario').click();
        if (modal === modalPassword) return $('cancelarPasswordUsuario').click();
        modal.hidden = true;
    }

    modales.forEach(modal => {
        new MutationObserver(() => {
            revisarScroll();
            if (!modal.hidden) {
                const primerCampo = modal.querySelector('input');
                if (primerCampo) primerCampo.focus();
                actualizarCoincidencia();
            }
        }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });

        modal.addEventListener('click', event => {
            if (event.target === modal) cerrarModal(modal);
        });
    });

    $('abrirNuevoUsuario').addEventListener('click', () => {
        const mensaje = $('mensajeUsuario');
        mensaje.textContent = '';
        mensaje.classList.remove('mensaje-exito', 'mensaje-error');
        modalNuevo.hidden = false;
    });

    document.querySelectorAll('[data-cerrar]').forEach(boton => {
        boton.addEventListener('click', () => { $(boton.dataset.cerrar).hidden = true; });
    });

    document.querySelectorAll('[data-click]').forEach(boton => {
        boton.addEventListener('click', () => $(boton.dataset.click).click());
    });

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const abierto = modales.find(m => !m.hidden);
        if (abierto) cerrarModal(abierto);
    });


    // =====================================
    // ROL COMO DOS TARJETAS (Vendedora / Admin)
    // El valor se sigue guardando en el <select>
    // =====================================

    const DESCRIPCION_ROL = {
        vendedora: 'Registra ventas, clientes y consulta inventario.',
        administrador: 'Acceso total: productos, stock, reportes y usuarios.'
    };

    document.querySelectorAll('.usu-rol-origen').forEach(select => {

        const grupo = document.createElement('div');
        grupo.className = 'usu-roles';
        grupo.setAttribute('role', 'radiogroup');

        [...select.options].forEach(opcion => {
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.className = 'usu-rol-opcion usu-rol-' + opcion.value;
            boton.dataset.valor = opcion.value;
            boton.setAttribute('role', 'radio');

            const titulo = document.createElement('strong');
            titulo.textContent = opcion.textContent.trim();
            const detalle = document.createElement('span');
            detalle.textContent = DESCRIPCION_ROL[opcion.value] || '';
            boton.append(titulo, detalle);

            boton.addEventListener('click', () => {
                select.value = opcion.value;
                select.dispatchEvent(new Event('change', { bubbles: true }));
                marcar();
            });

            grupo.appendChild(boton);
        });

        function marcar() {
            grupo.querySelectorAll('button').forEach(boton => {
                const activo = boton.dataset.valor === select.value;
                boton.classList.toggle('activo', activo);
                boton.setAttribute('aria-checked', activo ? 'true' : 'false');
            });
        }

        select.addEventListener('change', marcar);
        select.classList.add('usu-oculto');
        select.insertAdjacentElement('afterend', grupo);

        // usuarios.js cambia el valor al abrir "Editar" y al
        // limpiar el formulario: se revisa al abrir cada ventana
        // y después de un reset.
        modales.forEach(modal => {
            new MutationObserver(marcar).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
        });
        select.form.addEventListener('reset', () => setTimeout(marcar, 0));

        marcar();
    });


    // =====================================
    // MOSTRAR / OCULTAR CONTRASEÑA
    // =====================================

    document.querySelectorAll('.usu-ver-password').forEach(boton => {
        boton.addEventListener('click', () => {
            const campo = $(boton.dataset.para);
            const mostrar = campo.type === 'password';
            campo.type = mostrar ? 'text' : 'password';
            boton.textContent = mostrar ? 'Ocultar' : 'Ver';
            boton.setAttribute('aria-label', mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña');
        });
    });

    // Volver a ocultarlas al cerrar cualquier ventana
    modales.forEach(modal => {
        new MutationObserver(() => {
            if (!modal.hidden) return;
            modal.querySelectorAll('.usu-ver-password').forEach(boton => {
                $(boton.dataset.para).type = 'password';
                boton.textContent = 'Ver';
            });
        }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
    });


    // =====================================
    // ¿COINCIDEN LAS CONTRASEÑAS?
    // =====================================

    const nuevaPassword = $('nuevaPasswordUsuario');
    const confirmarPassword = $('confirmarPasswordUsuario');
    const coincidencia = $('coincidenciaPassword');

    function actualizarCoincidencia() {
        coincidencia.classList.remove('ok', 'error');

        if (!confirmarPassword.value) {
            coincidencia.textContent = '';
            return;
        }

        const iguales = nuevaPassword.value === confirmarPassword.value;
        coincidencia.textContent = iguales ? '✓ Las contraseñas coinciden' : 'Las contraseñas no coinciden';
        coincidencia.classList.add(iguales ? 'ok' : 'error');
    }

    nuevaPassword.addEventListener('input', actualizarCoincidencia);
    confirmarPassword.addEventListener('input', actualizarCoincidencia);


    // =====================================
    // MENSAJES
    // usuarios.js marca los mensajes con
    // "mensaje-exito" o "mensaje-error"
    // =====================================

    function vigilarMensaje(idMensaje, modal, alExito) {

        const elemento = $(idMensaje);

        new MutationObserver(() => {

            const texto = elemento.textContent.trim();
            if (!texto) return;

            if (elemento.classList.contains('mensaje-exito')) {
                mostrarAviso(texto);
                alExito();
                setTimeout(() => {
                    elemento.textContent = '';
                    elemento.classList.remove('mensaje-exito');
                }, 0);
            } else if (elemento.classList.contains('mensaje-error') && modal.hidden) {
                // Error con la ventana cerrada (por ejemplo al desactivar)
                mostrarAviso(texto, 'error');
            }

        }).observe(elemento, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }

    vigilarMensaje('mensajeUsuario', modalNuevo, () => { modalNuevo.hidden = true; });
    vigilarMensaje('mensajeEdicionUsuario', modalEditar, () => {});
    vigilarMensaje('mensajePasswordUsuario', modalPassword, () => {
        setTimeout(() => $('cancelarPasswordUsuario').click(), 0);
    });


    // =====================================
    // DECORAR LA TABLA
    // =====================================

    function iniciales(nombre) {
        return String(nombre)
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(parte => parte.charAt(0).toUpperCase())
            .join('');
    }

    function decorarTabla() {

        tablaUsuariosUi.querySelectorAll('tr').forEach(fila => {

            const celdas = fila.querySelectorAll('td');
            if (celdas.length < 5 || fila.dataset.decorada) return;
            fila.dataset.decorada = '1';

            // Avatar con iniciales delante del nombre
            const nombre = celdas[0].querySelector('strong');
            if (nombre) {
                const contenedor = document.createElement('span');
                contenedor.className = 'usu-nombre';

                const avatar = document.createElement('span');
                avatar.className = 'usu-avatar';
                if (celdas[2].querySelector('.rol-administrador')) {
                    avatar.classList.add('usu-avatar-admin');
                }
                avatar.textContent = iniciales(nombre.textContent);

                const textos = document.createElement('span');
                textos.className = 'usu-nombre-textos';

                while (celdas[0].firstChild) {
                    textos.appendChild(celdas[0].firstChild);
                }

                contenedor.append(avatar, textos);
                celdas[0].appendChild(contenedor);
            }

            celdas[4].classList.add('usu-derecha');

            if (fila.querySelector('.estado-cliente-inactivo')) {
                fila.classList.add('usu-fila-inactiva');
            }

            if (fila.querySelector('.usuario-actual-etiqueta')) {
                fila.classList.add('usu-fila-actual');
                const botonEstado = fila.querySelector('.boton-estado[disabled]');
                if (botonEstado) {
                    botonEstado.title = 'No puedes desactivar tu propia cuenta';
                }
            }
        });

        actualizarResumen();
    }

    new MutationObserver(decorarTabla).observe(tablaUsuariosUi, { childList: true });


    // =====================================
    // TARJETAS DE RESUMEN
    // =====================================

    let temporizador = null;

    function marcarTarjetas() {
        tarjetasKpi.forEach(tarjeta => {
            const filtro = $(tarjeta.dataset.filtro);
            const otroFiltro = tarjeta.dataset.filtro === 'filtroRolUsuario'
                ? $('filtroEstadoUsuario')
                : $('filtroRolUsuario');

            const activa = tarjeta.dataset.valor === ''
                ? !$('filtroRolUsuario').value && !$('filtroEstadoUsuario').value
                : filtro.value === tarjeta.dataset.valor && !otroFiltro.value;

            tarjeta.classList.toggle('activa', activa);
        });
    }

    function actualizarResumen() {

        marcarTarjetas();

        clearTimeout(temporizador);
        temporizador = setTimeout(async () => {
            try {
                const respuesta = await fetch('/api/usuarios', { credentials: 'include' });
                if (!respuesta.ok) return;
                const usuarios = await respuesta.json();
                if (!Array.isArray(usuarios)) return;

                $('kpiTotalUsuarios').textContent = usuarios.length;
                $('kpiAdministradores').textContent = usuarios.filter(u => u.rol === 'administrador' && u.activo).length;
                $('kpiVendedoras').textContent = usuarios.filter(u => u.rol === 'vendedora' && u.activo).length;
                $('kpiUsuariosInactivos').textContent = usuarios.filter(u => !u.activo).length;
            } catch (error) {
                console.error('Error al actualizar resumen:', error);
            }
        }, 250);
    }

    tarjetasKpi.forEach(tarjeta => {
        tarjeta.addEventListener('click', () => {
            const rol = $('filtroRolUsuario');
            const estado = $('filtroEstadoUsuario');
            const yaActiva = tarjeta.classList.contains('activa');

            rol.value = '';
            estado.value = '';

            if (!yaActiva && tarjeta.dataset.valor !== '') {
                $(tarjeta.dataset.filtro).value = tarjeta.dataset.valor;
            }

            rol.dispatchEvent(new Event('change', { bubbles: true }));
            estado.dispatchEvent(new Event('change', { bubbles: true }));
        });
    });

})();
