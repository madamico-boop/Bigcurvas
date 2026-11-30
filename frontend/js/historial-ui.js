// =====================================================
// MEJORAS VISUALES DEL "HISTORIAL DE VENTAS"
// Este archivo no cambia la lógica de historial.js:
// solo observa la página y mejora cómo se ve.
// =====================================================

(function () {

    const tablaVentasUi = document.getElementById('tablaVentas');
    const detalleUi = document.getElementById('detalleVentaSection');
    const cerrarDetalleUi = document.getElementById('cerrarDetalleVenta');
    const detalleEstadoUi = document.getElementById('detalleEstado');
    const tablaDetalleUi = document.getElementById('tablaDetalleVenta');
    const desdeUi = document.getElementById('filtroDesde');
    const hastaUi = document.getElementById('filtroHasta');
    const estadoPagoUi = document.getElementById('filtroEstadoPagoHistorial');
    const limpiarUi = document.getElementById('limpiarFiltrosHistorial');
    const botonesPeriodo = document.querySelectorAll('.his-periodos button');
    const kpiPendientes = document.getElementById('kpiPendientes');


    // =====================================
    // AUXILIARES
    // =====================================

    function textoANumero(texto) {
        return Number(String(texto).replace(/[^\d-]/g, '')) || 0;
    }

    function formatearDineroUi(valor) {
        return Number(valor || 0).toLocaleString('es-CL', {
            style: 'currency',
            currency: 'CLP',
            maximumFractionDigits: 0
        });
    }

    function fechaISO(fecha) {
        const anio = fecha.getFullYear();
        const mes = String(fecha.getMonth() + 1).padStart(2, '0');
        const dia = String(fecha.getDate()).padStart(2, '0');
        return anio + '-' + mes + '-' + dia;
    }

    function iniciales(nombre) {
        return String(nombre)
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(parte => parte.charAt(0).toUpperCase())
            .join('');
    }


    // =====================================
    // DECORAR FILAS + RESUMEN EXTRA
    // =====================================

    let decorando = false;

    function decorarTabla() {

        if (decorando) return;
        decorando = true;

        let totalVentas = 0;
        let sumaTotal = 0;
        let pendientes = 0;
        let montoPendiente = 0;

        tablaVentasUi.querySelectorAll('tr').forEach(fila => {

            const celdas = fila.querySelectorAll('td');
            // Columnas: 0 N°, 1 fecha, 2 cliente, 3 productos, 4 sucursal,
            // 5 canal, 6 estado, 7 total, 8 acciones
            if (celdas.length < 9) return;

            const total = textoANumero(celdas[7].textContent);
            const estado = celdas[6].textContent.trim();

            // Las anuladas no cuentan en el ticket promedio
            if (estado !== 'Anulada') {

                totalVentas++;
                sumaTotal += total;

                if (estado === 'Pendiente') {
                    pendientes++;
                    montoPendiente += total;
                    fila.classList.add('his-fila-pendiente');
                }
            }

            if (fila.dataset.decorada) return;
            fila.dataset.decorada = '1';

            // Fecha en dos líneas: día y hora
            const textoFecha = celdas[1].textContent.trim();
            const partes = textoFecha.split(', ');
            if (partes.length === 2) {
                celdas[1].innerHTML = '';
                const dia = document.createElement('span');
                dia.className = 'his-fecha-dia';
                dia.textContent = partes[0];
                const hora = document.createElement('span');
                hora.className = 'his-fecha-hora';
                hora.textContent = partes[1];
                celdas[1].append(dia, hora);
            }

            // Cliente con iniciales
            const nombreCliente = celdas[2].textContent.trim();
            celdas[2].innerHTML = '';
            const contenedor = document.createElement('span');
            contenedor.className = 'his-cliente';
            const avatar = document.createElement('span');
            avatar.className = 'his-avatar' + (nombreCliente === 'Sin cliente' ? ' his-avatar-vacio' : '');
            avatar.textContent = nombreCliente === 'Sin cliente' ? '—' : iniciales(nombreCliente);
            const nombre = document.createElement('span');
            nombre.textContent = nombreCliente;
            nombre.title = nombreCliente;
            contenedor.append(avatar, nombre);
            celdas[2].appendChild(contenedor);

            // Alinear total y acciones
            celdas[7].classList.add('his-derecha');
            celdas[8].classList.add('his-derecha');

            // El detalle se abre solo con el botón "Ver detalle"
        });

        const ticket = totalVentas > 0 ? Math.round(sumaTotal / totalVentas) : 0;

        document.getElementById('ticketPromedioHistorial').textContent = formatearDineroUi(ticket);
        document.getElementById('pendientesHistorial').textContent = pendientes;
        document.getElementById('montoPendienteHistorial').textContent =
            pendientes > 0 ? formatearDineroUi(montoPendiente) + ' por cobrar' : 'Todo pagado';

        kpiPendientes.classList.toggle('con-pendientes', pendientes > 0);
        kpiPendientes.classList.toggle('activa', estadoPagoUi.value === 'Pendiente');

        decorando = false;
    }

    new MutationObserver(decorarTabla).observe(tablaVentasUi, { childList: true });
    decorarTabla();


    // =====================================
    // PERÍODOS RÁPIDOS
    // =====================================

    function marcarPeriodo(periodo) {
        botonesPeriodo.forEach(boton => {
            boton.classList.toggle('activo', boton.dataset.periodo === periodo);
        });
    }

    botonesPeriodo.forEach(boton => {

        boton.addEventListener('click', () => {

            const hoy = new Date();
            let desde = '';
            let hasta = '';

            if (boton.dataset.periodo === 'hoy') {
                desde = fechaISO(hoy);
                hasta = fechaISO(hoy);
            } else if (boton.dataset.periodo === '7') {
                const inicio = new Date(hoy);
                inicio.setDate(hoy.getDate() - 6);
                desde = fechaISO(inicio);
                hasta = fechaISO(hoy);
            } else if (boton.dataset.periodo === 'mes') {
                desde = fechaISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
                hasta = fechaISO(hoy);
            }

            desdeUi.value = desde;
            hastaUi.value = hasta;
            desdeUi.dispatchEvent(new Event('input', { bubbles: true }));
            hastaUi.dispatchEvent(new Event('input', { bubbles: true }));

            marcarPeriodo(boton.dataset.periodo);
        });
    });

    // Si cambian las fechas a mano, se quita la marca del período
    [desdeUi, hastaUi].forEach(campo => {
        campo.addEventListener('input', event => {
            if (event.isTrusted) {
                marcarPeriodo(!desdeUi.value && !hastaUi.value ? 'todo' : '');
            }
        });
    });

    limpiarUi.addEventListener('click', () => marcarPeriodo('todo'));

    // Período pedido en la dirección (desde las tarjetas del dashboard):
    // historial.html?periodo=hoy | 7 | mes
    // Se marca al abrir; cuando lleguen las ventas ya se filtran por esas fechas.
    const periodoInicial = new URLSearchParams(location.search).get('periodo');

    if (periodoInicial) {
        const boton = [...botonesPeriodo].find(b => b.dataset.periodo === periodoInicial);
        if (boton) boton.click();
    }


    // =====================================
    // TARJETA "PENDIENTES" COMO FILTRO
    // =====================================

    kpiPendientes.addEventListener('click', () => {
        estadoPagoUi.value = estadoPagoUi.value === 'Pendiente' ? '' : 'Pendiente';
        estadoPagoUi.dispatchEvent(new Event('change', { bubbles: true }));
    });


    // =====================================
    // VENTANA DE DETALLE
    // =====================================

    function colorearEstadoDetalle() {
        const estado = detalleEstadoUi.textContent.trim();
        detalleEstadoUi.className =
            estado === 'Pendiente' ? 'his-estado his-estado-pendiente'
            : estado === 'Pagado' ? 'his-estado his-estado-pagado'
            : estado === 'Anulada' ? 'his-estado his-estado-anulada'
            : '';
    }

    new MutationObserver(colorearEstadoDetalle).observe(detalleEstadoUi, { childList: true, characterData: true, subtree: true });

    new MutationObserver(() => {
        document.body.style.overflow = detalleUi.hidden ? '' : 'hidden';
        if (!detalleUi.hidden) cerrarDetalleUi.focus();
    }).observe(detalleUi, { attributes: true, attributeFilter: ['hidden'] });

    // Alinear columnas de precio en el detalle
    new MutationObserver(() => {
        tablaDetalleUi.querySelectorAll('tr').forEach(fila => {
            const celdas = fila.querySelectorAll('td');
            if (celdas.length === 6) {
                celdas[4].classList.add('his-derecha');
                celdas[5].classList.add('his-derecha');
            }
        });
    }).observe(tablaDetalleUi, { childList: true });

    // Cerrar al hacer clic fuera o con Escape
    detalleUi.addEventListener('click', event => {
        if (event.target === detalleUi) cerrarDetalleUi.click();
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !detalleUi.hidden) cerrarDetalleUi.click();
    });

})();
