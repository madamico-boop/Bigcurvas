// =====================================================
// MEJORAS VISUALES DE "CLIENTES"
// Este archivo no cambia la lógica de clientes.js:
// solo convierte los formularios en ventanas emergentes
// y mejora cómo se ve la página.
// =====================================================

(function () {

    const $ = id => document.getElementById(id);

    const tablaClientesUi = $('tablaClientes');
    const modalNuevo = $('modalNuevoCliente');
    const modalEditar = $('editarClienteSection');
    const mensajeNuevo = $('mensajeCliente');
    const mensajeEditar = $('mensajeEdicionCliente');
    const filtroEstadoUi = $('filtroEstadoCliente');
    const tarjetasKpi = document.querySelectorAll('.cli-kpi[data-estado]');

    const modales = [modalEditar, modalNuevo];


    // =====================================
    // AVISO FLOTANTE
    // =====================================

    function mostrarAviso(texto, tipo) {
        const anterior = document.querySelector('.cli-toast');
        if (anterior) anterior.remove();

        const aviso = document.createElement('div');
        aviso.className = 'cli-toast' + (tipo === 'error' ? ' cli-toast-error' : '');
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

    modales.forEach(modal => {
        new MutationObserver(revisarScroll).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
    });

    function cerrarModal(modal) {
        if (modal === modalEditar) return $('cancelarCliente').click();
        modal.hidden = true;
    }

    $('abrirNuevoCliente').addEventListener('click', () => {
        mensajeNuevo.textContent = '';
        mensajeNuevo.classList.remove('mensaje-exito', 'mensaje-error');
        modalNuevo.hidden = false;
        $('nombreCliente').focus();
    });

    // Al abrir la edición, poner el foco en el nombre
    new MutationObserver(() => {
        if (!modalEditar.hidden) {
            mensajeEditar.textContent = '';
            mensajeEditar.classList.remove('mensaje-exito', 'mensaje-error');
            $('editarNombreCliente').focus();
        }
    }).observe(modalEditar, { attributes: true, attributeFilter: ['hidden'] });

    document.querySelectorAll('[data-cerrar]').forEach(boton => {
        boton.addEventListener('click', () => { $(boton.dataset.cerrar).hidden = true; });
    });

    document.querySelectorAll('[data-click]').forEach(boton => {
        boton.addEventListener('click', () => $(boton.dataset.click).click());
    });

    modales.forEach(modal => {
        modal.addEventListener('click', event => {
            if (event.target === modal) cerrarModal(modal);
        });
    });

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const abierto = modales.find(m => !m.hidden);
        if (abierto) cerrarModal(abierto);
    });


    // =====================================
    // MENSAJES
    // clientes.js marca los mensajes con
    // "mensaje-exito" o "mensaje-error"
    // =====================================

    function vigilarMensaje(elemento, modal) {

        new MutationObserver(() => {

            const texto = elemento.textContent.trim();
            if (!texto) return;

            const exito = elemento.classList.contains('mensaje-exito');
            const error = elemento.classList.contains('mensaje-error');

            if (exito) {
                if (modal === modalNuevo) modalNuevo.hidden = true;
                mostrarAviso(texto);
                setTimeout(() => {
                    elemento.textContent = '';
                    elemento.classList.remove('mensaje-exito');
                }, 0);
            } else if (error && modal.hidden) {
                // Error con la ventana cerrada (por ejemplo al desactivar)
                mostrarAviso(texto, 'error');
            }

        }).observe(elemento, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }

    vigilarMensaje(mensajeNuevo, modalNuevo);
    vigilarMensaje(mensajeEditar, modalEditar);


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

    function textoVacio(texto) {
        return !texto || texto === '-';
    }

    function decorarTabla() {

        tablaClientesUi.querySelectorAll('tr').forEach(fila => {

            const celdas = fila.querySelectorAll('td');
            if (celdas.length < 7 || fila.dataset.decorada) return;
            fila.dataset.decorada = '1';

            // Nombre con iniciales
            const nombre = celdas[0].textContent.trim();
            celdas[0].innerHTML = '';
            const contenedor = document.createElement('span');
            contenedor.className = 'cli-nombre';
            const avatar = document.createElement('span');
            avatar.className = 'cli-avatar';
            avatar.textContent = iniciales(nombre);
            const texto = document.createElement('strong');
            texto.textContent = nombre;
            contenedor.append(avatar, texto);
            celdas[0].appendChild(contenedor);

            // Teléfono y correo como enlaces
            const telefono = celdas[2].textContent.trim();
            if (!textoVacio(telefono)) {
                celdas[2].innerHTML = '';
                const enlace = document.createElement('a');
                enlace.className = 'cli-enlace';
                enlace.href = 'tel:' + telefono.replace(/[^\d+]/g, '');
                enlace.textContent = telefono;
                celdas[2].appendChild(enlace);
            }

            const correo = celdas[3].textContent.trim();
            if (!textoVacio(correo)) {
                celdas[3].innerHTML = '';
                const enlace = document.createElement('a');
                enlace.className = 'cli-enlace';
                enlace.href = 'mailto:' + correo;
                enlace.textContent = correo;
                celdas[3].appendChild(enlace);
            }

            // Comuna como etiqueta
            const comuna = celdas[4].textContent.trim();
            if (!textoVacio(comuna)) {
                celdas[4].innerHTML = '';
                const chip = document.createElement('span');
                chip.className = 'cli-chip';
                chip.textContent = comuna;
                celdas[4].appendChild(chip);
            }

            // Guiones en gris
            [celdas[1], celdas[2], celdas[3], celdas[4]].forEach(celda => {
                if (celda.textContent.trim() === '-') celda.classList.add('cli-vacio');
            });

            celdas[6].classList.add('cli-derecha');

            if (fila.querySelector('.estado-cliente-inactivo')) {
                fila.classList.add('cli-fila-inactiva');
            }
        });

        actualizarResumen();
    }

    new MutationObserver(decorarTabla).observe(tablaClientesUi, { childList: true });


    // =====================================
    // TARJETAS DE RESUMEN
    // =====================================

    let temporizador = null;

    function actualizarResumen() {

        tarjetasKpi.forEach(tarjeta => {
            tarjeta.classList.toggle('activa', tarjeta.dataset.estado === filtroEstadoUi.value);
        });

        clearTimeout(temporizador);
        temporizador = setTimeout(async () => {
            try {
                const respuesta = await fetch('/api/clientes', { credentials: 'include' });
                if (!respuesta.ok) return;
                const clientes = await respuesta.json();
                if (!Array.isArray(clientes)) return;

                const activos = clientes.filter(c => c.activo).length;
                const conContacto = clientes.filter(c => c.telefono || c.correo).length;

                $('kpiTotalClientes').textContent = clientes.length;
                $('kpiClientesActivos').textContent = activos;
                $('kpiClientesInactivos').textContent = clientes.length - activos;
                $('kpiClientesContacto').textContent = conContacto;
            } catch (error) {
                console.error('Error al actualizar resumen:', error);
            }
        }, 250);
    }

    tarjetasKpi.forEach(tarjeta => {
        tarjeta.addEventListener('click', () => {
            const estado = tarjeta.dataset.estado;
            filtroEstadoUi.value = filtroEstadoUi.value === estado ? '' : estado;
            filtroEstadoUi.dispatchEvent(new Event('change', { bubbles: true }));
        });
    });

})();
