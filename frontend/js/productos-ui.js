// =====================================================
// MEJORAS VISUALES DE "PRODUCTOS"
// Este archivo no cambia la lógica de productos.js:
// solo convierte los formularios en ventanas emergentes,
// agrega accesos directos y mejora cómo se ve la página.
// =====================================================

(function () {

    const $ = id => document.getElementById(id);

    const tablaProductosUi = $('tablaProductos');
    const agregarProductoUi = $('agregarProductoSection');
    const accionesAdmin = $('accionesAdminProductos');
    const modalNuevoProducto = $('modalNuevoProducto');
    const modalNuevaVariante = $('modalNuevaVariante');
    const editarProductoUi = $('editarProductoSection');
    const variantesUi = $('variantesProductoSection');
    const editarVarianteUi = $('editarVarianteSection');
    const productoVarianteUi = $('productoVariante');
    const filtroEstadoUi = $('filtroEstadoProducto');
    const botonVarianteDesdeLista = $('agregarVarianteDesdeLista');
    const tarjetasKpi = document.querySelectorAll('.pro-kpi[data-estado]');

    const todosLosModales = [
        modalNuevoProducto,
        editarProductoUi,
        modalNuevaVariante,
        variantesUi,
        editarVarianteUi
    ];

    // Orden para cerrar con Escape: primero el que está más "encima"
    const ordenCierre = [
        editarVarianteUi,
        editarProductoUi,
        modalNuevaVariante,
        modalNuevoProducto,
        variantesUi
    ];

    let esAdmin = false;


    // =====================================
    // AVISO FLOTANTE
    // =====================================

    function mostrarAviso(texto, tipo) {
        const anterior = document.querySelector('.pro-toast');
        if (anterior) anterior.remove();

        const aviso = document.createElement('div');
        aviso.className = 'pro-toast' + (tipo === 'error' ? ' pro-toast-error' : '');
        aviso.textContent = (tipo === 'error' ? '⚠ ' : '✓ ') + texto;
        document.body.appendChild(aviso);

        setTimeout(() => aviso.remove(), 3800);
    }


    // =====================================
    // ABRIR Y CERRAR VENTANAS
    // =====================================

    function revisarScroll() {
        const hayAbierto = todosLosModales.some(modal => !modal.hidden);
        document.body.style.overflow = hayAbierto ? 'hidden' : '';
    }

    todosLosModales.forEach(modal => {
        new MutationObserver(revisarScroll).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
    });

    function cerrarModal(modal) {
        if (modal === editarProductoUi) return $('cancelarEdicion').click();
        if (modal === editarVarianteUi) return $('cancelarEdicionVariante').click();
        if (modal === variantesUi) return $('cerrarVariantesProducto').click();
        modal.hidden = true;
    }

    function abrirNuevoProducto() {
        $('mensajeProducto').textContent = '';
        modalNuevoProducto.hidden = false;
        $('nombreProducto').focus();
    }

    function abrirNuevaVariante(nombreProducto) {
        $('mensajeVariante').textContent = '';

        if (nombreProducto) {
            const opcion = [...productoVarianteUi.options].find(
                o => o.textContent.trim() === nombreProducto.trim()
            );
            productoVarianteUi.value = opcion ? opcion.value : '';
        }

        modalNuevaVariante.hidden = false;
        (productoVarianteUi.value ? $('colorVariante') : productoVarianteUi).focus();
    }

    $('abrirNuevoProducto').addEventListener('click', abrirNuevoProducto);
    $('abrirNuevaVariante').addEventListener('click', () => abrirNuevaVariante(''));

    botonVarianteDesdeLista.addEventListener('click', () => {
        const nombre = $('productoVariantesSeleccionado').textContent;
        cerrarModal(variantesUi);
        abrirNuevaVariante(nombre);
    });

    // Botones con data-cerrar="idDelModal"
    document.querySelectorAll('[data-cerrar]').forEach(boton => {
        boton.addEventListener('click', () => {
            $(boton.dataset.cerrar).hidden = true;
        });
    });

    // Botones con data-click="idDeOtroBoton"
    document.querySelectorAll('[data-click]').forEach(boton => {
        boton.addEventListener('click', () => $(boton.dataset.click).click());
    });

    // Clic fuera del recuadro
    todosLosModales.forEach(modal => {
        modal.addEventListener('click', event => {
            if (event.target === modal) cerrarModal(modal);
        });
    });

    // Tecla Escape
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const abierto = ordenCierre.find(modal => !modal.hidden);
        if (abierto) cerrarModal(abierto);
    });


    // =====================================
    // PERMISOS: mostrar botones solo al admin
    // (productos.js muestra agregarProductoSection
    //  únicamente si el usuario es administrador)
    // =====================================

    function revisarPermisos() {
        esAdmin = !agregarProductoUi.hidden;
        accionesAdmin.hidden = !esAdmin;
        botonVarianteDesdeLista.hidden = !esAdmin;
        decorarTabla();
    }

    new MutationObserver(revisarPermisos).observe(agregarProductoUi, { attributes: true, attributeFilter: ['hidden'] });


    // =====================================
    // DECORAR LA TABLA DE PRODUCTOS
    // =====================================

    function decorarTabla() {

        tablaProductosUi.querySelectorAll('tr').forEach(fila => {

            const celdas = fila.querySelectorAll('td');
            if (celdas.length < 6) return;

            if (!fila.dataset.decorada) {
                fila.dataset.decorada = '1';

                celdas[0].classList.add('pro-nombre');

                const categoria = celdas[1].textContent.trim();
                celdas[1].innerHTML = '';
                const chip = document.createElement('span');
                chip.className = 'pro-chip';
                chip.textContent = categoria;
                celdas[1].appendChild(chip);

                celdas[2].classList.add('pro-precio');
                celdas[5].classList.add('pro-derecha');

                if (fila.querySelector('.estado-producto-inactivo')) {
                    fila.classList.add('pro-fila-inactiva');
                }
            }

            // Acceso directo "+ Variante" (solo admin y productos activos)
            const activo = !!fila.querySelector('.estado-producto-activo');
            const yaTieneBoton = !!fila.querySelector('.pro-boton-variante-rapida');

            if (esAdmin && activo && !yaTieneBoton) {
                const boton = document.createElement('button');
                boton.type = 'button';
                boton.className = 'pro-boton-variante-rapida';
                boton.textContent = '+ Variante';
                boton.title = 'Agregar una variante a este producto';
                boton.addEventListener('click', () => abrirNuevaVariante(celdas[0].textContent));
                celdas[5].prepend(boton);
            }
        });

        actualizarResumen();
    }

    new MutationObserver(decorarTabla).observe(tablaProductosUi, { childList: true });


    // =====================================
    // TARJETAS DE RESUMEN
    // =====================================

    let temporizadorResumen = null;

    function actualizarResumen() {
        clearTimeout(temporizadorResumen);
        temporizadorResumen = setTimeout(async () => {
            try {
                const respuesta = await fetch('/api/productos', { credentials: 'include' });
                if (!respuesta.ok) return;
                const productos = await respuesta.json();

                const activos = productos.filter(p => p.activo).length;
                const categorias = new Set(productos.map(p => p.categoria)).size;

                $('kpiTotalProductos').textContent = productos.length;
                $('kpiActivos').textContent = activos;
                $('kpiInactivos').textContent = productos.length - activos;
                $('kpiCategorias').textContent = categorias;
            } catch (error) {
                console.error('Error al actualizar resumen:', error);
            }
        }, 250);

        tarjetasKpi.forEach(tarjeta => {
            tarjeta.classList.toggle('activa', tarjeta.dataset.estado === filtroEstadoUi.value);
        });
    }

    tarjetasKpi.forEach(tarjeta => {
        tarjeta.addEventListener('click', () => {
            const estado = tarjeta.dataset.estado;
            filtroEstadoUi.value = filtroEstadoUi.value === estado ? '' : estado;
            filtroEstadoUi.dispatchEvent(new Event('change', { bubbles: true }));
        });
    });


    // =====================================
    // MENSAJES: éxito cierra la ventana y
    // muestra un aviso; error queda en rojo
    // =====================================

    const REGEX_EXITO = /correctamente|exitosamente|agregad|actualizad|desactivad|reactivad|registrad|guardad/i;

    function vigilarMensaje(idMensaje, alExito) {

        const elemento = $(idMensaje);

        new MutationObserver(() => {

            const texto = elemento.textContent.trim();
            elemento.classList.remove('exito', 'error');

            if (!texto) return;

            const exito = REGEX_EXITO.test(texto);
            elemento.classList.add(exito ? 'exito' : 'error');

            if (exito) {
                alExito(texto);
            } else if (elemento.closest('.pro-modal-fondo') && elemento.closest('.pro-modal-fondo').hidden) {
                // Error mientras la ventana está cerrada: avisar igual
                mostrarAviso(texto, 'error');
            }

        }).observe(elemento, { childList: true, characterData: true, subtree: true });
    }

    vigilarMensaje('mensajeProducto', texto => {
        modalNuevoProducto.hidden = true;
        mostrarAviso(texto);
        setTimeout(() => { $('mensajeProducto').textContent = ''; }, 0);
    });

    vigilarMensaje('mensajeVariante', texto => {
        modalNuevaVariante.hidden = true;
        mostrarAviso(texto);
        setTimeout(() => { $('mensajeVariante').textContent = ''; }, 0);
    });

    vigilarMensaje('mensajeEdicion', texto => {
        mostrarAviso(texto);
        setTimeout(() => { $('mensajeEdicion').textContent = ''; }, 0);
    });

    vigilarMensaje('mensajeEdicionVariante', texto => {
        mostrarAviso(texto);
        setTimeout(() => { $('mensajeEdicionVariante').textContent = ''; }, 0);
    });


    // =====================================
    // VARIANTES: alinear columna de acciones
    // =====================================

    new MutationObserver(() => {
        $('tablaVariantesProducto').querySelectorAll('tr').forEach(fila => {
            const celdas = fila.querySelectorAll('td');
            if (celdas.length === 6) {
                celdas[5].classList.add('pro-derecha');
                [celdas[3], celdas[4]].forEach(celda => {
                    const stock = Number(celda.textContent.trim());
                    celda.classList.add('pro-stock-celda');
                    celda.classList.toggle('pro-stock-cero', stock === 0);
                });
            }
        });
    }).observe($('tablaVariantesProducto'), { childList: true });


    revisarPermisos();

})();
