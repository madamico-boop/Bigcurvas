const tablaVentas =
    document.getElementById('tablaVentas');

const detalleVentaSection =
    document.getElementById('detalleVentaSection');

const tablaDetalleVenta =
    document.getElementById('tablaDetalleVenta');

const buscarVenta =
    document.getElementById('buscarVenta');

const filtroDesde =
    document.getElementById('filtroDesde');

const filtroHasta =
    document.getElementById('filtroHasta');

const filtroSucursalHistorial =
    document.getElementById('filtroSucursalHistorial');

const filtroClienteHistorial =
    document.getElementById('filtroClienteHistorial');

const filtroCanalHistorial =
    document.getElementById('filtroCanalHistorial');

const filtroEstadoPagoHistorial =
    document.getElementById('filtroEstadoPagoHistorial');

const limpiarFiltrosHistorial =
    document.getElementById('limpiarFiltrosHistorial');

const cantidadVentasHistorial =
    document.getElementById('cantidadVentasHistorial');

const totalHistorial =
    document.getElementById('totalHistorial');

const resumenDetalleVenta =
    document.getElementById('resumenDetalleVenta');

const detalleCliente =
    document.getElementById('detalleCliente');

const detalleSucursal =
    document.getElementById('detalleSucursal');

const detalleCanal =
    document.getElementById('detalleCanal');

const detalleEstado =
    document.getElementById('detalleEstado');

const detalleTotal =
    document.getElementById('detalleTotal');

const cerrarDetalleVenta =
    document.getElementById('cerrarDetalleVenta');


let ventasCompletas = [];


// =====================================
// UTILIDADES
// =====================================

function escaparHtml(valor) {

    return String(valor ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');

}


function formatearDinero(valor) {

    return Number(valor)
        .toLocaleString(
            'es-CL',
            {
                style: 'currency',
                currency: 'CLP',
                maximumFractionDigits: 0
            }
        );

}


function obtenerFechaLocal(fecha) {

    const fechaVenta =
        new Date(fecha);

    return fechaVenta
        .toLocaleString(
            'es-CL'
        );

}


function obtenerFechaISO(fecha) {

    const fechaVenta =
        new Date(fecha);

    const anio =
        fechaVenta.getFullYear();

    const mes =
        String(
            fechaVenta.getMonth() + 1
        ).padStart(2, '0');

    const dia =
        String(
            fechaVenta.getDate()
        ).padStart(2, '0');

    return (
        anio +
        '-' +
        mes +
        '-' +
        dia
    );

}


// =====================================
// COMPROBAR SESIÓN
// =====================================


let esAdministrador =
    false;

async function comprobarSesion() {

    try {

        const respuesta =
            await fetch(
                '/api/auth/me',
                {
                    credentials:
                        'include'
                }
            );

        if (!respuesta.ok) {

            window.location.href =
                'index.html';

            return false;

        }

        const datosSesion =
            await respuesta.json();

        // Solo el administrador puede anular ventas
        esAdministrador =
            datosSesion.usuario &&
            datosSesion.usuario.rol ===
                'administrador';
        
        return true;

    } catch (error) {

        console.error(
            'Error al comprobar sesión:',
            error
        );

        window.location.href =
            'index.html';

        return false;

    }

}


// =====================================
// OPCIONES DE FILTRO
// =====================================

function cargarOpcionesFiltros() {

    const sucursales = [
        ...new Set(
            ventasCompletas
                .map(
                    venta =>
                        venta.sucursal
                )
                .filter(Boolean)
        )
    ].sort();

    const clientes = [
        ...new Set(
            ventasCompletas
                .map(
                    venta =>
                        venta.cliente ||
                        'Sin cliente'
                )
        )
    ].sort();

    filtroSucursalHistorial.innerHTML =
        '<option value="">Todas las sucursales</option>';

    sucursales.forEach(sucursal => {

        const opcion =
            document.createElement(
                'option'
            );

        opcion.value =
            sucursal;

        opcion.textContent =
            sucursal;

        filtroSucursalHistorial
            .appendChild(opcion);

    });

    filtroClienteHistorial.innerHTML =
        '<option value="">Todos los clientes</option>';

    clientes.forEach(cliente => {

        const opcion =
            document.createElement(
                'option'
            );

        opcion.value =
            cliente;

        opcion.textContent =
            cliente;

        filtroClienteHistorial
            .appendChild(opcion);

    });

}


// =====================================
// FILTRAR VENTAS
// =====================================

function aplicarFiltros() {

    const texto =
        buscarVenta.value
            .trim()
            .toLowerCase();

    const desde =
        filtroDesde.value;

    const hasta =
        filtroHasta.value;

    const sucursal =
        filtroSucursalHistorial.value;

    const cliente =
        filtroClienteHistorial.value;

    const canal =
        filtroCanalHistorial.value;

    const estadoPago =
        filtroEstadoPagoHistorial.value;

    const filtradas =
        ventasCompletas.filter(
            venta => {

                const clienteVenta =
                    venta.cliente ||
                    'Sin cliente';

                const idVenta =
                    String(
                        venta.id_venta
                    );

                const fechaVenta =
                    obtenerFechaISO(
                        venta.fecha
                    );

                const coincideTexto =
                    !texto ||
                    idVenta.includes(
                        texto
                    ) ||
                    clienteVenta
                        .toLowerCase()
                        .includes(
                            texto
                        );

                const coincideDesde =
                    !desde ||
                    fechaVenta >=
                        desde;

                const coincideHasta =
                    !hasta ||
                    fechaVenta <=
                        hasta;

                const coincideSucursal =
                    !sucursal ||
                    venta.sucursal ===
                        sucursal;

                const coincideCliente =
                    !cliente ||
                    clienteVenta ===
                        cliente;

                const coincideCanal =
                    !canal ||
                    venta.canal ===
                        canal;

                // "Anulada" se filtra aparte; Pagado/Pendiente
                // solo muestran ventas que no están anuladas
                const coincideEstadoPago =
                    !estadoPago ||
                    (
                        estadoPago === 'Anulada'
                            ? venta.anulada
                            : !venta.anulada &&
                              venta.estado_pago ===
                                estadoPago
                    );

                return (
                    coincideTexto &&
                    coincideDesde &&
                    coincideHasta &&
                    coincideSucursal &&
                    coincideCliente &&
                    coincideCanal &&
                    coincideEstadoPago
                );

            }
        );

    mostrarVentas(
        filtradas
    );

}


// =====================================
// MOSTRAR VENTAS
// =====================================

function mostrarVentas(ventas) {

    tablaVentas.innerHTML =
        '';

        // Las ventas anuladas no suman al total
    const total =
        ventas.reduce(
            (acumulado, venta) =>
                venta.anulada
                    ? acumulado
                    : acumulado +
                    Number(
                        venta.total
                    ),
            0
        );
    cantidadVentasHistorial
        .textContent =
            ventas.length;

    totalHistorial
        .textContent =
            formatearDinero(
                total
            );

    if (
        ventas.length === 0
    ) {

        tablaVentas.innerHTML =
            '<tr>' +
                '<td colspan="8" class="sin-resultados">' +
                    'No hay ventas que coincidan con los filtros seleccionados.' +
                '</td>' +
            '</tr>';

        return;

    }

    ventas.forEach(
        venta => {

            const fila =
                document.createElement(
                    'tr'
                );

            const cliente =
                venta.cliente ||
                'Sin cliente';

            const estado =
                venta.anulada
                    ? 'Anulada'
                    : venta.estado_pago ||
                    '-';

            const canalClase =
                venta.canal ===
                'Online'
                    ? 'canal-online'
                    : 'canal-local';

            const estadoClase =
                estado === 'Anulada'
                    ? 'estado-pago-anulada'
                    : estado === 'Pendiente'
                        ? 'estado-pago-pendiente'
                        : 'estado-pago-pagado';

            fila.innerHTML =
                '<td>' +
                    '<strong>#' +
                        escaparHtml(
                            venta.id_venta
                        ) +
                    '</strong>' +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        obtenerFechaLocal(
                            venta.fecha
                        )
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        cliente
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        venta.sucursal
                    ) +
                '</td>' +
                '<td>' +
                    '<span class="canal-venta ' +
                        canalClase +
                    '">' +
                        escaparHtml(
                            venta.canal
                        ) +
                    '</span>' +
                '</td>' +
                '<td>' +
                    '<span class="estado-pago-historial ' +
                        estadoClase +
                    '">' +
                        escaparHtml(
                            estado
                        ) +
                    '</span>' +
                '</td>' +
                '<td>' +
                    '<strong>' +
                        formatearDinero(
                            venta.total
                        ) +
                    '</strong>' +
                                '<td>' +
                    (
                        estado === 'Pendiente'
                            ? '<button type="button" class="boton-marcar-pagada">' +
                                'Marcar pagada' +
                            '</button>'
                            : ''
                    ) +
                    '<button type="button" class="boton-detalle">' +
                        'Ver detalle' +
                    '</button>' +
                '</td>';

            tablaVentas
                .appendChild(
                    fila
                );

            const botonDetalle =
                fila.querySelector(
                    '.boton-detalle'
                );

            botonDetalle
                .addEventListener(
                    'click',
                    () =>
                        cargarDetalleVenta(
                            venta
                        )
                );

                
            // Fecha de pago o de anulación como ayuda al pasar el mouse
            if (venta.anulada) {

                fila.classList.add(
                    'his-fila-anulada'
                );

                fila.querySelector(
                    '.estado-pago-historial'
                ).title =
                    'Anulada el ' +
                    obtenerFechaLocal(
                        venta.fecha_anulacion
                    );

            } else if (venta.fecha_pago) {

                fila.querySelector(
                    '.estado-pago-historial'
                ).title =
                    'Pagada el ' +
                    obtenerFechaLocal(
                        venta.fecha_pago
                    );

            }

            const botonPagar =
                fila.querySelector(
                    '.boton-marcar-pagada'
                );

            if (botonPagar) {

                botonPagar
                    .addEventListener(
                        'click',
                        () =>
                            pedirConfirmacionPago(
                                venta
                            )
                    );

            }

        }
    );

}


// =====================================
// CARGAR HISTORIAL
// =====================================

async function cargarVentas() {

    try {

        const respuesta =
            await fetch(
                '/api/ventas',
                {
                    credentials:
                        'include'
                }
            );

        if (
            respuesta.status === 401
        ) {

            window.location.href =
                'index.html';

            return;

        }

        const ventas =
            await respuesta.json();

        if (!respuesta.ok) {

            console.error(
                ventas.mensaje
            );

            return;

        }

        ventasCompletas =
            ventas;

        cargarOpcionesFiltros();

        aplicarFiltros();

    } catch (error) {

        console.error(
            'Error al cargar historial:',
            error
        );

    }

}


// =====================================
// DETALLE DE VENTA
// =====================================

async function cargarDetalleVenta(
    venta
) {

    try {

        const respuesta =
            await fetch(
                '/api/ventas/' +
                venta.id_venta +
                '/detalle',
                {
                    credentials:
                        'include'
                }
            );

        if (
            respuesta.status === 401
        ) {

            window.location.href =
                'index.html';

            return;

        }

        const detalles =
            await respuesta.json();

        if (!respuesta.ok) {

            console.error(
                detalles.mensaje
            );

            return;

        }

        tablaDetalleVenta.innerHTML =
            '';

        if (
            detalles.length === 0
        ) {

            tablaDetalleVenta.innerHTML =
                '<tr>' +
                    '<td colspan="6" class="sin-resultados">' +
                        'Esta venta no tiene productos asociados.' +
                    '</td>' +
                '</tr>';

        }

        detalles.forEach(
            detalle => {

                const fila =
                    document.createElement(
                        'tr'
                    );

                fila.innerHTML =
                    '<td>' +
                        escaparHtml(
                            detalle.producto
                        ) +
                    '</td>' +
                    '<td>' +
                        escaparHtml(
                            detalle.color
                        ) +
                    '</td>' +
                    '<td>' +
                        escaparHtml(
                            detalle.talla
                        ) +
                    '</td>' +
                    '<td>' +
                        escaparHtml(
                            detalle.cantidad
                        ) +
                    '</td>' +
                    '<td>' +
                        formatearDinero(
                            detalle.precio_unitario
                        ) +
                    '</td>' +
                    '<td>' +
                        '<strong>' +
                            formatearDinero(
                                detalle.subtotal
                            ) +
                        '</strong>' +
                    '</td>';

                tablaDetalleVenta
                    .appendChild(
                        fila
                    );

            }
        );

        resumenDetalleVenta
            .textContent =
                'Venta #' +
                venta.id_venta +
                ' · ' +
                obtenerFechaLocal(
                    venta.fecha
                );

        detalleCliente
            .textContent =
                venta.cliente ||
                'Sin cliente';

        detalleSucursal
            .textContent =
                venta.sucursal ||
                '-';

        detalleCanal
            .textContent =
                venta.canal ||
                '-';

        detalleEstado
            .textContent =
                venta.estado_pago ||
                '-';

        detalleTotal
            .textContent =
                formatearDinero(
                    venta.total
                );
                
        ventaEnDetalle =
            venta;

        mostrarInfoPago(
            venta
        );
                

        detalleVentaSection.hidden =
            false;

        detalleVentaSection
            .scrollIntoView({
                behavior:
                    'smooth'
            });

    } catch (error) {

        console.error(
            'Error al cargar detalle:',
            error
        );

    }

}


// =====================================
// ESTADO DE PAGO (marcar como pagada)
// =====================================

const detallePagoInfo =
    document.getElementById('detallePagoInfo');

const confirmarPagoSection =
    document.getElementById('confirmarPagoSection');

const textoConfirmarPago =
    document.getElementById('textoConfirmarPago');

const aceptarPago =
    document.getElementById('aceptarPago');

const cancelarPago =
    document.getElementById('cancelarPago');

let ventaEnDetalle =
    null;

let ventaPorPagar =
    null;


function mostrarAvisoHistorial(texto, tipo) {

    const anterior =
        document.querySelector('.his-toast');

    if (anterior) {
        anterior.remove();
    }

    const aviso =
        document.createElement('div');

    aviso.className =
        'his-toast' +
        (tipo === 'error' ? ' his-toast-error' : '');

    aviso.setAttribute('role', 'status');

    aviso.textContent =
        texto;

    document.body.appendChild(aviso);

    setTimeout(
        () => aviso.remove(),
        3500
    );

}


// Muestra en el detalle si la venta está pagada (y cuándo)
// o el botón para marcarla como pagada
function mostrarInfoPago(venta) {

    // El botón "Anular venta" solo aparece al administrador
    // y en ventas que todavía no están anuladas
    detalleAnularZona.hidden =
        !esAdministrador ||
        venta.anulada;

    if (venta.anulada) {

        detallePagoInfo.className =
            'his-pago-info his-pago-anulada';

        detallePagoInfo.innerHTML =
            '<span>' +
                '<strong>Venta anulada</strong>' +
                escaparHtml(
                    obtenerFechaLocal(
                        venta.fecha_anulacion
                    )
                ) +
                (
                    venta.anulada_por
                        ? ' · por ' +
                        escaparHtml(
                            venta.anulada_por
                        )
                        : ''
                ) +
                '<em>Motivo: ' +
                    escaparHtml(
                        venta.motivo_anulacion ||
                            '-'
                    ) +
                '</em>' +
            '</span>';

        return;

    }

    if (venta.estado_pago === 'Pendiente') {

        detallePagoInfo.className =
            'his-pago-info his-pago-pendiente';

        detallePagoInfo.innerHTML =
            '<span>' +
                '<strong>Pago pendiente</strong>' +
                'Esta venta todavía no se ha cobrado.' +
            '</span>' +
            '<button type="button" class="his-boton-pagar" id="botonPagarDetalle">' +
                'Marcar como pagada' +
            '</button>';

        document
            .getElementById('botonPagarDetalle')
            .addEventListener(
                'click',
                () => pedirConfirmacionPago(venta)
            );

        return;

    }

    detallePagoInfo.className =
        'his-pago-info his-pago-ok';

    detallePagoInfo.innerHTML =
        '<span>' +
            '<strong>Pagada</strong>' +
            (
                venta.fecha_pago
                    ? 'Fecha de pago: ' +
                      escaparHtml(
                          obtenerFechaLocal(
                              venta.fecha_pago
                          )
                      )
                    : 'Sin fecha de pago registrada.'
            ) +
        '</span>';

}


function pedirConfirmacionPago(venta) {

    ventaPorPagar =
        venta;

    textoConfirmarPago.innerHTML =
        'Venta <strong>#' +
            escaparHtml(venta.id_venta) +
        '</strong> de <strong>' +
            escaparHtml(venta.cliente || 'Sin cliente') +
        '</strong> por <strong>' +
            formatearDinero(venta.total) +
        '</strong>.';

    aceptarPago.disabled =
        false;

    confirmarPagoSection.hidden =
        false;

    aceptarPago.focus();

}


function cerrarConfirmacionPago() {

    confirmarPagoSection.hidden =
        true;

    ventaPorPagar =
        null;

}


async function marcarVentaPagada() {

    if (!ventaPorPagar) {
        return;
    }

    const venta =
        ventaPorPagar;

    aceptarPago.disabled =
        true;

    try {

        const respuesta =
            await fetch(
                '/api/ventas/' +
                    venta.id_venta +
                    '/pago',
                {
                    method: 'PUT',
                    credentials: 'include'
                }
            );

        if (respuesta.status === 401) {

            window.location.href =
                'index.html';

            return;

        }

        const datos =
            await respuesta.json();

        if (!respuesta.ok) {

            cerrarConfirmacionPago();

            mostrarAvisoHistorial(
                datos.mensaje ||
                    'No se pudo actualizar el pago',
                'error'
            );

            // Si ya estaba pagada, se recarga para ver el dato real
            if (respuesta.status === 409) {
                cargarVentas();
            }

            return;

        }

        // Se actualiza la venta en memoria y se redibuja la tabla
        venta.estado_pago =
            datos.venta.estado_pago;

        venta.fecha_pago =
            datos.venta.fecha_pago;

        cerrarConfirmacionPago();

        aplicarFiltros();

        if (
            !detalleVentaSection.hidden &&
            ventaEnDetalle &&
            ventaEnDetalle.id_venta === venta.id_venta
        ) {

            detalleEstado
            .textContent =
                venta.anulada
                    ? 'Anulada'
                    : venta.estado_pago ||
                    '-';

            mostrarInfoPago(
                venta
            );

        }

        mostrarAvisoHistorial(
            'Venta #' +
                venta.id_venta +
                ' marcada como pagada'
        );

    } catch (error) {

        console.error(
            'Error al marcar pago:',
            error
        );

        aceptarPago.disabled =
            false;

        mostrarAvisoHistorial(
            'No se pudo conectar con el servidor',
            'error'
        );

    }

}


aceptarPago
    .addEventListener(
        'click',
        marcarVentaPagada
    );

cancelarPago
    .addEventListener(
        'click',
        cerrarConfirmacionPago
    );

confirmarPagoSection
    .addEventListener(
        'click',
        event => {
            if (event.target === confirmarPagoSection) {
                cerrarConfirmacionPago();
            }
        }
    );

document
    .addEventListener(
        'keydown',
        event => {
            if (
                event.key === 'Escape' &&
                !confirmarPagoSection.hidden
            ) {
                event.stopImmediatePropagation();
                cerrarConfirmacionPago();
            }
        },
        true
    );

// =====================================
// ANULAR VENTA (solo administrador)
// =====================================

const detalleAnularZona =
    document.getElementById('detalleAnularZona');

const botonAnularDetalle =
    document.getElementById('botonAnularDetalle');

const anularVentaSection =
    document.getElementById('anularVentaSection');

const textoAnularVenta =
    document.getElementById('textoAnularVenta');

const motivoAnulacion =
    document.getElementById('motivoAnulacion');

const errorAnulacion =
    document.getElementById('errorAnulacion');

const aceptarAnulacion =
    document.getElementById('aceptarAnulacion');

const cancelarAnulacion =
    document.getElementById('cancelarAnulacion');

let ventaPorAnular =
    null;


function pedirAnulacion(venta) {

    ventaPorAnular =
        venta;

    textoAnularVenta.innerHTML =
        'Venta <strong>#' +
            escaparHtml(venta.id_venta) +
        '</strong> de <strong>' +
            escaparHtml(venta.cliente || 'Sin cliente') +
        '</strong> por <strong>' +
            formatearDinero(venta.total) +
        '</strong>.';

    motivoAnulacion.value =
        '';

    errorAnulacion.hidden =
        true;

    aceptarAnulacion.disabled =
        false;

    anularVentaSection.hidden =
        false;

    motivoAnulacion.focus();

}


function cerrarAnulacion() {

    anularVentaSection.hidden =
        true;

    ventaPorAnular =
        null;

}


function mostrarErrorAnulacion(texto) {

    errorAnulacion.textContent =
        texto;

    errorAnulacion.hidden =
        false;

}


async function anularVenta() {

    if (!ventaPorAnular) {
        return;
    }

    const venta =
        ventaPorAnular;

    const motivo =
        motivoAnulacion.value.trim();

    if (motivo.length < 5) {

        mostrarErrorAnulacion(
            'Escribe el motivo (mínimo 5 caracteres).'
        );

        motivoAnulacion.focus();

        return;

    }

    aceptarAnulacion.disabled =
        true;

    try {

        const respuesta =
            await fetch(
                '/api/ventas/' +
                    venta.id_venta +
                    '/anular',
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type':
                            'application/json'
                    },
                    body: JSON.stringify({
                        motivo
                    })
                }
            );

        if (respuesta.status === 401) {

            window.location.href =
                'index.html';

            return;

        }

        const datos =
            await respuesta.json();

        if (!respuesta.ok) {

            aceptarAnulacion.disabled =
                false;

            mostrarErrorAnulacion(
                datos.mensaje ||
                    'No se pudo anular la venta'
            );

            if (respuesta.status === 409) {
                cargarVentas();
            }

            return;

        }

        // Se actualiza la venta en memoria y se redibuja todo
        venta.anulada =
            true;

        venta.fecha_anulacion =
            datos.venta.fecha_anulacion;

        venta.motivo_anulacion =
            datos.venta.motivo_anulacion;

        venta.anulada_por =
            datos.venta.anulada_por;

        cerrarAnulacion();

        aplicarFiltros();

        if (
            !detalleVentaSection.hidden &&
            ventaEnDetalle &&
            ventaEnDetalle.id_venta === venta.id_venta
        ) {

            detalleEstado.textContent =
                'Anulada';

            mostrarInfoPago(
                venta
            );

        }

        mostrarAvisoHistorial(
            'Venta #' +
                venta.id_venta +
                ' anulada. El stock fue devuelto.'
        );

    } catch (error) {

        console.error(
            'Error al anular venta:',
            error
        );

        aceptarAnulacion.disabled =
            false;

        mostrarErrorAnulacion(
            'No se pudo conectar con el servidor'
        );

    }

}


// Al escribir se oculta el mensaje de error
motivoAnulacion
    .addEventListener(
        'input',
        () => {
            errorAnulacion.hidden = true;
        }
    );

botonAnularDetalle
    .addEventListener(
        'click',
        () => {
            if (ventaEnDetalle) {
                pedirAnulacion(ventaEnDetalle);
            }
        }
    );

aceptarAnulacion
    .addEventListener(
        'click',
        anularVenta
    );

cancelarAnulacion
    .addEventListener(
        'click',
        cerrarAnulacion
    );

anularVentaSection
    .addEventListener(
        'click',
        event => {
            if (event.target === anularVentaSection) {
                cerrarAnulacion();
            }
        }
    );

document
    .addEventListener(
        'keydown',
        event => {
            if (
                event.key === 'Escape' &&
                !anularVentaSection.hidden
            ) {
                event.stopImmediatePropagation();
                cerrarAnulacion();
            }
        },
        true
    );

// =====================================
// EVENTOS
// =====================================

[
    buscarVenta,
    filtroDesde,
    filtroHasta,
    filtroSucursalHistorial,
    filtroClienteHistorial,
    filtroCanalHistorial,
    filtroEstadoPagoHistorial
].forEach(control => {

    control.addEventListener(
        control.tagName === 'INPUT'
            ? 'input'
            : 'change',
        aplicarFiltros
    );

});


limpiarFiltrosHistorial
    .addEventListener(
        'click',
        () => {

            buscarVenta.value =
                '';

            filtroDesde.value =
                '';

            filtroHasta.value =
                '';

            filtroSucursalHistorial.value =
                '';

            filtroClienteHistorial.value =
                '';

            filtroCanalHistorial.value =
                '';

            filtroEstadoPagoHistorial.value =
                '';

            aplicarFiltros();

        }
    );


cerrarDetalleVenta
    .addEventListener(
        'click',
        () => {

            detalleVentaSection.hidden =
                true;

            tablaDetalleVenta.innerHTML =
                '';

        }
    );


// =====================================
// INICIAR
// =====================================

async function iniciar() {

    detalleVentaSection.hidden =
        true;

    const autenticado =
        await comprobarSesion();

    if (!autenticado) {

        return;

    }

    await cargarVentas();

}


iniciar();
