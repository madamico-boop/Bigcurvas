const formulario = document.getElementById('filtrosReporte');
const desdeInput = document.getElementById('desde');
const hastaInput = document.getElementById('hasta');
const sucursalSelect = document.getElementById('sucursalReporte');
const categoriaSelect = document.getElementById('categoriaReporte');
const usuarioSelect = document.getElementById('usuarioReporte');
const campoUsuarioReporte = document.getElementById('campoUsuarioReporte');
const limpiarFiltros = document.getElementById('limpiarFiltros');
const mensaje = document.getElementById('mensajeReporte');
const tabla = document.getElementById('tablaReporte');
const tablaStockCritico = document.getElementById('tablaStockCritico');
const contadorDetalleReporte = document.getElementById('contadorDetalleReporte');
const exportarExcel = document.getElementById('exportarExcel');
const exportarPdf = document.getElementById('exportarPdf');

let graficoDias = null;
let graficoProductos = null;
let datosReporteActual = null;
let usuarioActual = null;


// ==============================
// UTILIDADES
// ==============================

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


function fechaLocalISO(fecha = new Date()) {

    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;

}


function formatearFechaPdf(fecha) {

    return new Date(fecha)
        .toLocaleDateString(
            'es-CL'
        );

}


function obtenerFechaArchivo() {

    return fechaLocalISO(
        new Date()
    );

}


function mostrarMensaje(
    texto,
    tipo = ''
) {

    mensaje.textContent =
        texto;

    mensaje.classList.remove(
        'mensaje-exito',
        'mensaje-error'
    );

    if (tipo) {

        mensaje.classList.add(
            tipo === 'exito'
                ? 'mensaje-exito'
                : 'mensaje-error'
        );

    }

}


// ==============================
// USUARIO ACTUAL
// ==============================

async function cargarUsuarioActual() {

    const respuesta =
        await fetch(
            '/api/auth/me',
            {
                credentials: 'include'
            }
        );

    if (!respuesta.ok) {

        window.location.href =
            'index.html';

        return false;

    }

    const datos =
        await respuesta.json();

    usuarioActual =
        datos.usuario;

    if (
        usuarioActual.rol ===
        'administrador'
    ) {

        campoUsuarioReporte.hidden =
            false;

    }

    return true;

}


// ==============================
// CARGAR FILTROS
// ==============================

async function cargarFiltros() {

    try {

        const solicitudes = [
            fetch(
                '/api/sucursales',
                {
                    credentials: 'include'
                }
            ),
            fetch(
                '/api/categorias',
                {
                    credentials: 'include'
                }
            )
        ];

        if (
            usuarioActual &&
            usuarioActual.rol ===
                'administrador'
        ) {

            solicitudes.push(
                fetch(
                    '/api/reportes/vendedores',
                    {
                        credentials: 'include'
                    }
                )
            );

        }

        const respuestas =
            await Promise.all(
                solicitudes
            );

        if (
            respuestas.some(
                respuesta =>
                    !respuesta.ok
            )
        ) {

            throw new Error(
                'No se pudieron cargar los filtros'
            );

        }

        const sucursales =
            await respuestas[0].json();

        const categorias =
            await respuestas[1].json();

        sucursales.forEach(
            sucursal => {

                const opcion =
                    document.createElement(
                        'option'
                    );

                opcion.value =
                    sucursal.id_sucursal;

                opcion.textContent =
                    sucursal.nombre;

                sucursalSelect
                    .appendChild(
                        opcion
                    );

            }
        );

        categorias.forEach(
            categoria => {

                const opcion =
                    document.createElement(
                        'option'
                    );

                opcion.value =
                    categoria.id_categoria;

                opcion.textContent =
                    categoria.nombre;

                categoriaSelect
                    .appendChild(
                        opcion
                    );

            }
        );

        if (
            respuestas[2]
        ) {

            const usuarios =
                await respuestas[2].json();

            usuarios.forEach(
                usuario => {

                    const opcion =
                        document.createElement(
                            'option'
                        );

                    opcion.value =
                        usuario.id_usuario;

                    opcion.textContent =
                        usuario.nombre;

                    usuarioSelect
                        .appendChild(
                            opcion
                        );

                }
            );

        }

    } catch (error) {

        console.error(
            'Error al cargar filtros:',
            error
        );

        mostrarMensaje(
            'No se pudieron cargar los filtros del reporte.',
            'error'
        );

    }

}


// ==============================
// FILTROS RÁPIDOS
// ==============================

function aplicarPeriodoRapido(
    periodo
) {

    const hoy =
        new Date();

    if (
        periodo === 'todo'
    ) {

        desdeInput.value =
            '';

        hastaInput.value =
            '';

    } else if (
        periodo === 'hoy'
    ) {

        const fecha =
            fechaLocalISO(
                hoy
            );

        desdeInput.value =
            fecha;

        hastaInput.value =
            fecha;

    } else if (
        periodo === '7dias'
    ) {

        const desde =
            new Date(
                hoy
            );

        desde.setDate(
            hoy.getDate() - 6
        );

        desdeInput.value =
            fechaLocalISO(
                desde
            );

        hastaInput.value =
            fechaLocalISO(
                hoy
            );

    } else if (
        periodo === 'mes'
    ) {

        const primerDia =
            new Date(
                hoy.getFullYear(),
                hoy.getMonth(),
                1
            );

        desdeInput.value =
            fechaLocalISO(
                primerDia
            );

        hastaInput.value =
            fechaLocalISO(
                hoy
            );

    }

    cargarReporte();

}


document
    .querySelectorAll(
        '.filtro-rapido-reporte'
    )
    .forEach(
        boton => {

            boton.addEventListener(
                'click',
                () => {

                    aplicarPeriodoRapido(
                        boton.dataset.periodo
                    );

                }
            );

        }
    );


// ==============================
// CARGAR REPORTE
// ==============================

async function cargarReporte() {

    try {

        mostrarMensaje(
            ''
        );

        if (
            desdeInput.value &&
            hastaInput.value &&
            desdeInput.value >
                hastaInput.value
        ) {

            mostrarMensaje(
                'La fecha inicial no puede ser posterior a la fecha final.',
                'error'
            );

            return;

        }

        const parametros =
            new URLSearchParams();

        if (
            desdeInput.value
        ) {

            parametros.append(
                'desde',
                desdeInput.value
            );

        }

        if (
            hastaInput.value
        ) {

            parametros.append(
                'hasta',
                hastaInput.value
            );

        }

        if (
            sucursalSelect.value
        ) {

            parametros.append(
                'id_sucursal',
                sucursalSelect.value
            );

        }

        if (
            categoriaSelect.value
        ) {

            parametros.append(
                'id_categoria',
                categoriaSelect.value
            );

        }

        if (
            usuarioActual &&
            usuarioActual.rol ===
                'administrador' &&
            usuarioSelect.value
        ) {

            parametros.append(
                'id_usuario',
                usuarioSelect.value
            );

        }

        const url =
            parametros.toString()
                ? (
                    '/api/reportes?' +
                    parametros.toString()
                )
                : '/api/reportes';

        const respuesta =
            await fetch(
                url,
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

        const datos =
            await respuesta.json();

        if (!respuesta.ok) {

            mostrarMensaje(
                datos.mensaje ||
                    'Error al generar reporte.',
                'error'
            );

            return;

        }

        datosReporteActual =
            datos;

        mostrarResumen(
            datos.resumen
        );

        mostrarGraficos(
            datos
        );

        mostrarDetalle(
            datos.detalle
        );

        mostrarStockCritico(
            datos.stockCritico
        );

    } catch (error) {

        console.error(
            'Error al generar reporte:',
            error
        );

        mostrarMensaje(
            'Error al generar reporte.',
            'error'
        );

    }

}


// ==============================
// RESUMEN
// ==============================

function mostrarResumen(
    resumen
) {

    document
        .getElementById(
            'reporteTotal'
        )
        .textContent =
            formatearDinero(
                resumen.total
            );


            // Cuánto se cobró y cuánto falta por cobrar
    const detalleCobro =
        document.getElementById(
            'detalleCobroReporte'
        );

    detalleCobro.textContent =
        resumen.totalPorCobrar > 0
            ? formatearDinero(resumen.totalPorCobrar) +
            ' por cobrar'
            : 'Todo cobrado';

    detalleCobro.title =
        'Cobrado: ' +
        formatearDinero(resumen.totalCobrado) +
        ' · Por cobrar: ' +
        formatearDinero(resumen.totalPorCobrar);

    detalleCobro.classList.toggle(
        'rep-por-cobrar',
        resumen.totalPorCobrar > 0
    );

    document
        .getElementById(
            'reporteVentas'
        )
        .textContent =
            resumen.cantidadVentas;

    document
        .getElementById(
            'reporteUnidades'
        )
        .textContent =
            resumen.unidades;

    document
        .getElementById(
            'reporteTicket'
        )
        .textContent =
            formatearDinero(
                resumen.ticketPromedio
            );

    document
        .getElementById(
            'reporteStockCritico'
        )
        .textContent =
            resumen.cantidadStockCritico;

}


// ==============================
// GRÁFICOS
// ==============================

let graficoSucursalesReporte = null;

const COLOR_MARCA_REPORTE = '#e0567a';

const PALETA_REPORTE = [
    '#e0567a',
    '#f4a9bc',
    '#c8466a',
    '#f9cdd8',
    '#b07a8c'
];


function formatearDineroCortoReporte(valor) {

    const numero =
        Number(valor) || 0;

    if (numero >= 1000000) {
        return '$' + (numero / 1000000).toLocaleString('es-CL', { maximumFractionDigits: 1 }) + 'M';
    }

    if (numero >= 1000) {
        return '$' + Math.round(numero / 1000) + 'k';
    }

    return '$' + numero;

}


function mostrarVacioGrafico(
    idCanvas,
    hayDatos
) {

    const canvas =
        document.getElementById(idCanvas);

    const vacio =
        document.getElementById(idCanvas + 'Vacio');

    canvas.hidden =
        !hayDatos;

    if (vacio) {
        vacio.hidden =
            hayDatos;
    }

}


function mostrarGraficos(
    datos
) {

    [
        graficoDias,
        graficoProductos,
        graficoSucursalesReporte
    ].forEach(grafico => {
        if (grafico) {
            grafico.destroy();
        }
    });

    graficoDias = null;
    graficoProductos = null;
    graficoSucursalesReporte = null;


    if (window.Chart) {
        Chart.defaults.font.family = 'Arial, Helvetica, sans-serif';
        Chart.defaults.color = '#8a8086';
        Chart.defaults.plugins.tooltip.backgroundColor = '#2b2329';
        Chart.defaults.plugins.tooltip.padding = 10;
        Chart.defaults.plugins.tooltip.cornerRadius = 8;
    }


    // ----------------------------
    // VENTAS POR DÍA (barras)
    // ----------------------------

    const ventasPorDia =
        datos.ventasPorDia || [];

    const fechas =
        ventasPorDia.map(item => {
            const [anio, mes, dia] =
                String(item.fecha).slice(0, 10).split('-');
            return dia + '/' + mes;
        });

    const totalesDia =
        ventasPorDia.map(item => Number(item.total));

    const hayVentasDia =
        totalesDia.some(total => total > 0);

    mostrarVacioGrafico(
        'graficoReporteDias',
        hayVentasDia
    );

    if (hayVentasDia) {

        graficoDias =
            new Chart(
                document.getElementById('graficoReporteDias'),
                {
                    type: 'bar',
                    data: {
                        labels: fechas,
                        datasets: [{
                            label: 'Ventas',
                            data: totalesDia,
                            backgroundColor: 'rgba(224, 86, 122, 0.85)',
                            hoverBackgroundColor: COLOR_MARCA_REPORTE,
                            borderRadius: 8,
                            borderSkipped: false,
                            maxBarThickness: 46
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                callbacks: {
                                    label: contexto => ' ' + formatearDinero(contexto.parsed.y)
                                }
                            }
                        },
                        scales: {
                            x: {
                                grid: { display: false },
                                border: { display: false }
                            },
                            y: {
                                beginAtZero: true,
                                grid: { color: '#f2edef' },
                                border: { display: false },
                                ticks: {
                                    maxTicksLimit: 5,
                                    callback: valor => formatearDineroCortoReporte(valor)
                                }
                            }
                        }
                    }
                }
            );

    }


    // ----------------------------
    // PRODUCTOS MÁS VENDIDOS (barras horizontales)
    // ----------------------------

    const productos =
        datos.productosMasVendidos || [];

    mostrarVacioGrafico(
        'graficoReporteProductos',
        productos.length > 0
    );

    if (productos.length > 0) {

        graficoProductos =
            new Chart(
                document.getElementById('graficoReporteProductos'),
                {
                    type: 'bar',
                    data: {
                        labels: productos.map(item => item.producto),
                        datasets: [{
                            label: 'Unidades vendidas',
                            data: productos.map(item => Number(item.cantidad)),
                            backgroundColor: 'rgba(244, 169, 188, 0.9)',
                            hoverBackgroundColor: '#e0567a',
                            borderRadius: 8,
                            borderSkipped: false,
                            maxBarThickness: 28
                        }]
                    },
                    options: {
                        indexAxis: 'y',
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                callbacks: {
                                    label: contexto => ' ' + contexto.parsed.x + ' unidades'
                                }
                            }
                        },
                        scales: {
                            x: {
                                beginAtZero: true,
                                grid: { color: '#f2edef' },
                                border: { display: false },
                                ticks: { precision: 0 }
                            },
                            y: {
                                grid: { display: false },
                                border: { display: false },
                                ticks: {
                                    color: '#4f484c',
                                    font: { weight: 'bold' }
                                }
                            }
                        }
                    }
                }
            );

    }


    // ----------------------------
    // VENTAS POR SUCURSAL (dona)
    // Se calcula con el detalle de ventas
    // ----------------------------

    const totalesSucursal = {};

    (datos.detalle || []).forEach(detalle => {
        const sucursal = detalle.sucursal || 'Sin sucursal';
        totalesSucursal[sucursal] =
            (totalesSucursal[sucursal] || 0) + Number(detalle.subtotal || 0);
    });

    const nombresSucursal =
        Object.keys(totalesSucursal);

    const montosSucursal =
        nombresSucursal.map(nombre => totalesSucursal[nombre]);

    const totalSucursales =
        montosSucursal.reduce((suma, valor) => suma + valor, 0);

    mostrarVacioGrafico(
        'graficoReporteSucursales',
        totalSucursales > 0
    );

    if (totalSucursales > 0) {

        graficoSucursalesReporte =
            new Chart(
                document.getElementById('graficoReporteSucursales'),
                {
                    type: 'doughnut',
                    data: {
                        labels: nombresSucursal,
                        datasets: [{
                            data: montosSucursal,
                            backgroundColor: PALETA_REPORTE,
                            borderColor: '#ffffff',
                            borderWidth: 3,
                            hoverOffset: 6
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: '66%',
                        plugins: {
                            legend: {
                                position: 'bottom',
                                labels: {
                                    usePointStyle: true,
                                    pointStyle: 'circle',
                                    padding: 16
                                }
                            },
                            tooltip: {
                                callbacks: {
                                    label: contexto => {
                                        const porcentaje =
                                            Math.round(contexto.parsed / totalSucursales * 100);
                                        return ' ' + formatearDinero(contexto.parsed) + ' (' + porcentaje + '%)';
                                    }
                                }
                            }
                        }
                    }
                }
            );

    }

}

// ==============================
// DETALLE DE VENTAS
// ==============================

function mostrarDetalle(
    detalles
) {

    tabla.innerHTML =
        '';

    contadorDetalleReporte
        .textContent =
            detalles.length === 1
                ? '1 registro'
                : (
                    detalles.length +
                    ' registros'
                );

    if (
        detalles.length === 0
    ) {

        tabla.innerHTML =
            '<tr>' +
                '<td colspan="11" class="sin-resultados">' +
                    'No existen ventas para los filtros seleccionados.' +
                '</td>' +
            '</tr>';

        return;

    }

    detalles.forEach(
        detalle => {

            const fila =
                document.createElement(
                    'tr'
                );

            const fecha =
                new Date(
                    detalle.fecha
                ).toLocaleString(
                    'es-CL'
                );

            fila.innerHTML =
                '<td>' +
                    escaparHtml(
                        fecha
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        detalle.cliente
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        detalle.sucursal
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        detalle.vendedor
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        detalle.canal ||
                        '-'
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        detalle.categoria
                    ) +
                '</td>' +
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
                '<td><strong>' +
                    formatearDinero(
                        detalle.subtotal
                    ) +
                '</strong></td>';

            tabla.appendChild(
                fila
            );

        }
    );

}


// ==============================
// STOCK CRÍTICO
// ==============================

function mostrarStockCritico(
    registros
) {

    tablaStockCritico.innerHTML =
        '';

    if (
        registros.length === 0
    ) {

        tablaStockCritico.innerHTML =
            '<tr>' +
                '<td colspan="6" class="sin-resultados">' +
                    'No hay variantes con stock crítico para los filtros seleccionados.' +
                '</td>' +
            '</tr>';

        return;

    }

    registros.forEach(
        item => {

            const fila =
                document.createElement(
                    'tr'
                );

            fila.classList.add(
                Number(
                    item.stock_actual
                ) === 0
                    ? 'fila-sin-stock'
                    : 'fila-stock-bajo'
            );

            fila.innerHTML =
                '<td>' +
                    escaparHtml(
                        item.producto
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        item.color
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        item.talla
                    ) +
                '</td>' +
                '<td>' +
                    escaparHtml(
                        item.sucursal
                    ) +
                '</td>' +
                '<td><strong>' +
                    escaparHtml(
                        item.stock_actual
                    ) +
                '</strong></td>' +
                '<td>' +
                    escaparHtml(
                        item.stock_minimo
                    ) +
                '</td>';

            tablaStockCritico
                .appendChild(
                    fila
                );

        }
    );

}


// ==============================
// TEXTO DE FILTROS
// ==============================

function obtenerTextoFiltros() {

    const desde =
        desdeInput.value ||
        'Inicio';

    const hasta =
        hastaInput.value ||
        'Actualidad';

    const sucursal =
        sucursalSelect.options[
            sucursalSelect.selectedIndex
        ].text;

    const categoria =
        categoriaSelect.options[
            categoriaSelect.selectedIndex
        ].text;

    const usuario =
        usuarioActual &&
        usuarioActual.rol ===
            'administrador'
            ? usuarioSelect.options[
                usuarioSelect.selectedIndex
            ].text
            : usuarioActual.nombre;

    return (
        'Periodo: ' +
        desde +
        ' a ' +
        hasta +
        ' | Sucursal: ' +
        sucursal +
        ' | Categoria: ' +
        categoria +
        ' | Registrado por: ' +
        usuario
    );

}


// ==============================
// FORMULARIO
// ==============================

formulario.addEventListener(
    'submit',
    event => {

        event.preventDefault();

        cargarReporte();

    }
);


limpiarFiltros.addEventListener(
    'click',
    () => {

        formulario.reset();

        mostrarMensaje(
            ''
        );

        cargarReporte();

    }
);


// ==============================
// EXPORTAR EXCEL
// ==============================

exportarExcel.addEventListener(
    'click',
    () => {

        if (
            !datosReporteActual ||
            (
                datosReporteActual.detalle.length === 0 &&
                datosReporteActual.stockCritico.length === 0
            )
        ) {

            mostrarMensaje(
                'No existen datos para exportar.',
                'error'
            );

            return;

        }

        const resumen = [
            {
                Indicador:
                    'Total vendido',
                Valor:
                    datosReporteActual.resumen.total
            },

            {
                Indicador:
                    'Total cobrado',
                Valor:
                    datosReporteActual.resumen.totalCobrado
            },
            {
                Indicador:
                    'Total por cobrar',
                Valor:
                    datosReporteActual.resumen.totalPorCobrar
            },

            {
                Indicador:
                    'Cantidad de ventas',
                Valor:
                    datosReporteActual.resumen.cantidadVentas
            },
            {
                Indicador:
                    'Unidades vendidas',
                Valor:
                    datosReporteActual.resumen.unidades
            },
            {
                Indicador:
                    'Ticket promedio',
                Valor:
                    datosReporteActual.resumen.ticketPromedio
            },
            {
                Indicador:
                    'Stock crítico',
                Valor:
                    datosReporteActual.resumen.cantidadStockCritico
            }
        ];

        const detalle =
            datosReporteActual.detalle.map(
                item => ({
                    Venta:
                        item.id_venta,
                    Fecha:
                        new Date(
                            item.fecha
                        ).toLocaleString(
                            'es-CL'
                        ),
                    Cliente:
                        item.cliente,
                    Sucursal:
                        item.sucursal,
                    Registrado_por:
                        item.vendedor,
                    Canal:
                        item.canal,
                    Categoria:
                        item.categoria,
                    Producto:
                        item.producto,
                    Color:
                        item.color,
                    Talla:
                        item.talla,
                    Cantidad:
                        Number(
                            item.cantidad
                        ),
                    Precio:
                        Number(
                            item.precio_unitario
                        ),
                    Subtotal:
                        Number(
                            item.subtotal
                        )
                })
            );

        const stock =
            datosReporteActual.stockCritico.map(
                item => ({
                    Producto:
                        item.producto,
                    Color:
                        item.color,
                    Talla:
                        item.talla,
                    Sucursal:
                        item.sucursal,
                    Stock_actual:
                        Number(
                            item.stock_actual
                        ),
                    Stock_minimo:
                        Number(
                            item.stock_minimo
                        )
                })
            );

        const libro =
            XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            libro,
            XLSX.utils.json_to_sheet(
                resumen
            ),
            'Resumen'
        );

        XLSX.utils.book_append_sheet(
            libro,
            XLSX.utils.json_to_sheet(
                detalle
            ),
            'Ventas'
        );

        XLSX.utils.book_append_sheet(
            libro,
            XLSX.utils.json_to_sheet(
                stock
            ),
            'Stock critico'
        );

        XLSX.writeFile(
            libro,
            'Reporte_Bigcurvas_' +
                obtenerFechaArchivo() +
                '.xlsx'
        );

    }
);


// ==============================
// EXPORTAR PDF
// ==============================

exportarPdf.addEventListener(
    'click',
    () => {

        if (
            !datosReporteActual ||
            (
                datosReporteActual.detalle.length === 0 &&
                datosReporteActual.stockCritico.length === 0
            )
        ) {

            mostrarMensaje(
                'No existen datos para exportar.',
                'error'
            );

            return;

        }

        const {
            jsPDF
        } = window.jspdf;

        const documento =
            new jsPDF({
                orientation:
                    'landscape',
                unit:
                    'mm',
                format:
                    'a4'
            });

        documento.setFontSize(
            18
        );

        documento.text(
            'Reporte de ventas - Bigcurvas',
            14,
            15
        );

        documento.setFontSize(
            9
        );

        documento.text(
            obtenerTextoFiltros(),
            14,
            23
        );

        documento.text(
            'Total vendido: ' +
                formatearDinero(
                    datosReporteActual.resumen.total
                ),
            14,
            31
        );

        documento.text(
            'Ventas: ' +
                datosReporteActual.resumen.cantidadVentas,
            80,
            31
        );

        documento.text(
            'Unidades: ' +
                datosReporteActual.resumen.unidades,
            120,
            31
        );

        documento.text(
            'Ticket promedio: ' +
                formatearDinero(
                    datosReporteActual.resumen.ticketPromedio
                ),
            165,
            31
        );

        documento.text(
            'Stock critico: ' +
                datosReporteActual.resumen.cantidadStockCritico,
            240,
            31
        );

        const filasVentas =
            datosReporteActual.detalle.map(
                item => [
                    formatearFechaPdf(
                        item.fecha
                    ),
                    item.cliente,
                    item.sucursal,
                    item.vendedor,
                    item.canal,
                    item.categoria,
                    item.producto,
                    item.color,
                    item.talla,
                    item.cantidad,
                    formatearDinero(
                        item.subtotal
                    )
                ]
            );

        documento.autoTable({
            startY:
                38,
            head: [[
                'Fecha',
                'Cliente',
                'Sucursal',
                'Registrado por',
                'Canal',
                'Categoria',
                'Producto',
                'Color',
                'Talla',
                'Cant.',
                'Subtotal'
            ]],
            body:
                filasVentas,
            styles: {
                fontSize:
                    7
            },
            headStyles: {
                fontSize:
                    7
            },
            margin: {
                left:
                    8,
                right:
                    8
            }
        });

        const inicioStock =
            documento.lastAutoTable
                ? documento.lastAutoTable.finalY + 10
                : 45;

        documento.setFontSize(
            12
        );

        documento.text(
            'Stock critico',
            14,
            inicioStock
        );

        const filasStock =
            datosReporteActual.stockCritico.map(
                item => [
                    item.producto,
                    item.color,
                    item.talla,
                    item.sucursal,
                    item.stock_actual,
                    item.stock_minimo
                ]
            );

        documento.autoTable({
            startY:
                inicioStock + 4,
            head: [[
                'Producto',
                'Color',
                'Talla',
                'Sucursal',
                'Stock actual',
                'Stock minimo'
            ]],
            body:
                filasStock,
            styles: {
                fontSize:
                    8
            },
            margin: {
                left:
                    10,
                right:
                    10
            }
        });

        documento.save(
            'Reporte_Bigcurvas_' +
                obtenerFechaArchivo() +
                '.pdf'
        );

    }
);


// ==============================
// INICIO
// ==============================

async function iniciar() {

    const autenticado =
        await cargarUsuarioActual();

    if (!autenticado) {

        return;

    }

    await cargarFiltros();

    await cargarReporte();

}


iniciar();
