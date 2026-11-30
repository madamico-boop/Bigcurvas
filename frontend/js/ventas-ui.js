// =====================================================
// MEJORAS VISUALES DE "REGISTRAR VENTA"
// Este archivo no cambia la lógica de ventas.js:
// solo observa la página y mejora cómo se ve.
// =====================================================

(function () {

    const mensajeVentaUi = document.getElementById('mensajeVenta');
    const confirmarVentaUi = document.getElementById('confirmarVenta');
    const tablaCarritoUi = document.getElementById('tablaCarrito');
    const avisoSinConfirmar = document.getElementById('avisoSinConfirmar');
    const barraConfirmar = document.querySelector('.vta-barra-confirmar');
    const pasos = document.querySelectorAll('.vta-pasos li');
    const productoSelectUi = document.getElementById('producto');


    // =====================================
    // CONTROLES SEGMENTADOS (Canal / Pago)
    // Reemplazan visualmente a los <select>,
    // pero el valor se sigue guardando en ellos.
    // =====================================

    document.querySelectorAll('.vta-segmentado-origen').forEach(select => {

        const grupo = document.createElement('div');
        grupo.className = 'vta-segmentado';
        grupo.setAttribute('role', 'radiogroup');

        [...select.options].forEach(opcion => {

            const boton = document.createElement('button');
            boton.type = 'button';
            boton.textContent = opcion.textContent;
            boton.dataset.valor = opcion.value;
            boton.setAttribute('role', 'radio');

            if (opcion.value === 'Pendiente') boton.classList.add('vta-seg-pendiente');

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
        select.classList.add('vta-oculto');
        select.insertAdjacentElement('afterend', grupo);
        marcar();
    });


    // =====================================
    // ESTADO DEL CARRITO
    // =====================================

    function hayProductosEnCarrito() {
        return !confirmarVentaUi.disabled && tablaCarritoUi.querySelector('.eliminar-item') !== null;
    }

    function actualizarEstadoCarrito() {

        const conProductos = tablaCarritoUi.querySelector('.eliminar-item') !== null;

        avisoSinConfirmar.hidden = !conProductos;
        barraConfirmar.classList.toggle('con-productos', conProductos);

        // Pasos del encabezado
        const productoElegido = productoSelectUi.value !== '';
        pasos.forEach(paso => {
            const numero = Number(paso.dataset.paso);
            paso.classList.toggle(
                'activo',
                (numero === 1) ||
                (numero === 2 && (productoElegido || conProductos)) ||
                (numero === 3 && conProductos)
            );
        });
    }

    new MutationObserver(actualizarEstadoCarrito).observe(tablaCarritoUi, { childList: true });
    productoSelectUi.addEventListener('change', actualizarEstadoCarrito);
    actualizarEstadoCarrito();


    // =====================================
    // MENSAJES: ÉXITO (verde) O ERROR (rojo)
    // =====================================

    function mostrarAvisoFlotante(texto) {
        const anterior = document.querySelector('.vta-toast');
        if (anterior) anterior.remove();

        const toast = document.createElement('div');
        toast.className = 'vta-toast';
        toast.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
        toast.appendChild(document.createTextNode(texto));
        document.body.appendChild(toast);

        setTimeout(() => toast.remove(), 4500);
    }

    let ultimoMensaje = '';

    new MutationObserver(() => {

        const texto = mensajeVentaUi.textContent.trim();

        mensajeVentaUi.classList.remove('exito', 'error');

        if (!texto) {
            ultimoMensaje = '';
            return;
        }

        const esExito = /registrada|correctamente|exitosa/i.test(texto);

        mensajeVentaUi.classList.add(esExito ? 'exito' : 'error');

        if (esExito && texto !== ultimoMensaje) {
            mostrarAvisoFlotante(texto);
        }

        if (!esExito) {
            mensajeVentaUi.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        ultimoMensaje = texto;

    }).observe(mensajeVentaUi, { childList: true, characterData: true, subtree: true });


    // =====================================
    // AVISO AL SALIR CON PRODUCTOS SIN CONFIRMAR
    // =====================================

    let salidaConfirmada = false;

    window.addEventListener('beforeunload', event => {
        if (!salidaConfirmada && hayProductosEnCarrito()) {
            event.preventDefault();
            event.returnValue = '';
        }
    });

    document.querySelectorAll('.sidebar a').forEach(enlace => {
        enlace.addEventListener('click', event => {
            if (!hayProductosEnCarrito()) return;

            if (window.confirm('Tienes productos en el carrito sin confirmar. ¿Salir de todas formas?')) {
                salidaConfirmada = true;
            } else {
                event.preventDefault();
            }
        });
    });

})();
