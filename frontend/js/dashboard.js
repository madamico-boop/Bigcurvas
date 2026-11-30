// =====================================
// CONFIGURACIÓN DE GRÁFICOS
// =====================================

const COLOR_PRINCIPAL = '#e0567a';

const PALETA = [
    '#e0567a',
    '#f4a9bc',
    '#c8466a',
    '#f9cdd8',
    '#b07a8c'
];


if (window.Chart) {

    Chart.defaults.font.family =
        'Arial, Helvetica, sans-serif';

    Chart.defaults.font.size = 12;

    Chart.defaults.color = '#8a8086';

    Chart.defaults.plugins.tooltip.backgroundColor =
        '#2b2329';

    Chart.defaults.plugins.tooltip.padding = 10;

    Chart.defaults.plugins.tooltip.cornerRadius = 8;

    Chart.defaults.plugins.tooltip.titleFont = {
        weight: 'bold'
    };

}


// =====================================
// CARGA PRINCIPAL
// =====================================

async function cargarDashboard() {

    mostrarFechaYSaludo();

    try {

        const respuesta =
            await fetch(
                '/api/dashboard',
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

            console.error(
                datos.mensaje
            );

            document.getElementById(
                'bienvenidaDashboard'
            ).textContent =
                'No se pudo cargar el resumen.';

            return;

        }


        document.getElementById(
            'saludoDashboard'
        ).textContent =
            `${obtenerSaludo()}, ${primerNombre(datos.nombre)} 👋`;


        if (
            datos.rol ===
            'vendedora'
        ) {

            document.getElementById(
                'bienvenidaDashboard'
            ).textContent =
                'Este es el resumen de tu día.';

            mostrarDashboardVendedora(
                datos
            );

        } else {

            document.getElementById(
                'bienvenidaDashboard'
            ).textContent =
                'Este es el resumen general de Bigcurvas.';

            mostrarDashboardAdmin(
                datos
            );

        }


    } catch (error) {

        console.error(
            'Error al cargar dashboard:',
            error
        );

        document.getElementById(
            'bienvenidaDashboard'
        ).textContent =
            'Error al conectar con el servidor.';

    }

}


// =====================================
// ADMINISTRADOR
// =====================================

function mostrarDashboardAdmin(datos) {

    document.getElementById(
        'dashboardAdmin'
    ).hidden = false;


    document.getElementById(
        'dashboardVendedora'
    ).hidden = true;


    // ============================
    // TARJETAS
    // ============================

    document.getElementById(
        'ventasHoy'
    ).textContent =
        formatearDinero(
            datos.ventasHoy
        );


    document.getElementById(
        'ventasMes'
    ).textContent =
        formatearDinero(
            datos.ventasMes
        );


    // Si hay ventas sin cobrar se muestra cuánto falta
    document.getElementById(
        'detalleMes'
    ).textContent =
        datos.porCobrarMes > 0
            ? `${formatearDinero(datos.porCobrarMes)} por cobrar`
            : `Acumulado de ${nombreMesActual()}`;


    document.getElementById(
        'stockTotal'
    ).textContent =
        formatearNumero(
            datos.stockTotal
        );


    marcarStockBajo(
        'tarjetaStockBajo',
        'stockBajo',
        'detalleStockBajo',
        datos.stockBajo
    );


    // ============================
    // VENTAS 7 DÍAS
    // ============================

    const fechas =
        datos.ventas7Dias.map(
            item =>
                formatearDiaCorto(
                    item.fecha
                )
        );


    const totalesDias =
        datos.ventas7Dias.map(
            item =>
                Number(
                    item.total
                )
        );


    const totalSemana =
        totalesDias.reduce(
            (suma, valor) =>
                suma + valor,
            0
        );


    document.getElementById(
        'totalSemana'
    ).textContent =
        `Total del período: ${formatearDinero(totalSemana)}`;


    if (totalSemana === 0) {

        mostrarVacio(
            'graficoVentasDias',
            'vacioVentasDias'
        );

    } else {

        const canvasDias =
            document.getElementById(
                'graficoVentasDias'
            );

        const contexto =
            canvasDias.getContext('2d');

        const degradado =
            contexto.createLinearGradient(
                0,
                0,
                0,
                280
            );

        degradado.addColorStop(
            0,
            'rgba(224, 86, 122, 0.28)'
        );

        degradado.addColorStop(
            1,
            'rgba(224, 86, 122, 0)'
        );


        new Chart(

            canvasDias,

            {

                type: 'bar',

                data: {

                    labels:
                        fechas,

                    datasets: [{

                        label:
                            'Ventas',

                        data:
                            totalesDias,

                        // El último día (hoy) va destacado
                        backgroundColor:
                            totalesDias.map((_, i) =>
                                i === totalesDias.length - 1
                                    ? COLOR_PRINCIPAL
                                    : '#f6c3d0'
                            ),

                        hoverBackgroundColor:
                            COLOR_PRINCIPAL,

                        borderRadius: 8,

                        borderSkipped: false,

                        maxBarThickness: 64

                    }]

                },

                options: {

                    responsive: true,

                    maintainAspectRatio: false,

                    interaction: {
                        mode: 'index',
                        intersect: false
                    },

                    plugins: {

                        legend: {
                            display: false
                        },

                        tooltip: {
                            callbacks: {
                                label: contextoTooltip =>
                                    ` ${formatearDinero(contextoTooltip.parsed.y)}`
                            }
                        }

                    },

                    scales: {

                        x: {
                            grid: {
                                display: false
                            },
                            border: {
                                display: false
                            }
                        },

                        y: {
                            beginAtZero: true,
                            grid: {
                                color: '#f2edef'
                            },
                            border: {
                                display: false
                            },
                            ticks: {
                                maxTicksLimit: 5,
                                callback: valor =>
                                    formatearDineroCorto(valor)
                            }
                        }

                    }

                }

            }

        );

    }


    // ============================
    // SUCURSALES (DONA)
    // ============================

    const totalesSucursal =
        datos.ventasSucursal.map(
            item =>
                Number(
                    item.total
                )
        );


    const totalSucursales =
        totalesSucursal.reduce(
            (suma, valor) =>
                suma + valor,
            0
        );


    if (totalSucursales === 0) {

        mostrarVacio(
            'graficoSucursales',
            'vacioSucursales'
        );

    } else {

        new Chart(

            document.getElementById(
                'graficoSucursales'
            ),

            {

                type: 'doughnut',

                data: {

                    labels:
                        datos.ventasSucursal.map(
                            item =>
                                item.sucursal
                        ),

                    datasets: [{

                        data:
                            totalesSucursal,

                        backgroundColor:
                            PALETA,

                        borderColor:
                            '#ffffff',

                        borderWidth: 3,

                        hoverOffset: 6

                    }]

                },

                options: {

                    responsive: true,

                    maintainAspectRatio: false,

                    cutout: '68%',

                    plugins: {

                        legend: {
                            position: 'bottom',
                            labels: {
                                usePointStyle: true,
                                pointStyle: 'circle',
                                padding: 18
                            }
                        },

                        tooltip: {
                            callbacks: {
                                label: contextoTooltip => {

                                    const porcentaje =
                                        Math.round(
                                            contextoTooltip.parsed /
                                            totalSucursales *
                                            100
                                        );

                                    return ` ${formatearDinero(contextoTooltip.parsed)} (${porcentaje}%)`;

                                }
                            }
                        }

                    }

                }

            }

        );

    }


    // ============================
    // PRODUCTOS MÁS VENDIDOS
    // ============================

    if (
        datos.productosMasVendidos.length === 0
    ) {

        mostrarVacio(
            'graficoProductos',
            'vacioProductos'
        );

    } else {

        new Chart(

            document.getElementById(
                'graficoProductos'
            ),

            {

                type: 'bar',

                data: {

                    labels:
                        datos
                            .productosMasVendidos
                            .map(
                                item =>
                                    item.producto
                            ),

                    datasets: [{

                        label:
                            'Unidades vendidas',

                        data:
                            datos
                                .productosMasVendidos
                                .map(
                                    item =>
                                        Number(
                                            item.cantidad
                                        )
                                ),

                        backgroundColor:
                            'rgba(224, 86, 122, 0.85)',

                        hoverBackgroundColor:
                            COLOR_PRINCIPAL,

                        borderRadius: 8,

                        borderSkipped: false,

                        barThickness: 26

                    }]

                },

                options: {

                    indexAxis: 'y',

                    responsive: true,

                    maintainAspectRatio: false,

                    plugins: {

                        legend: {
                            display: false
                        },

                        tooltip: {
                            callbacks: {
                                label: contextoTooltip =>
                                    ` ${contextoTooltip.parsed.x} unidades`
                            }
                        }

                    },

                    scales: {

                        x: {
                            beginAtZero: true,
                            grid: {
                                color: '#f2edef'
                            },
                            border: {
                                display: false
                            },
                            ticks: {
                                precision: 0
                            }
                        },

                        y: {
                            grid: {
                                display: false
                            },
                            border: {
                                display: false
                            },
                            ticks: {
                                color: '#4f484c',
                                font: {
                                    weight: 'bold'
                                }
                            }
                        }

                    }

                }

            }

        );

    }

}


// =====================================
// VENDEDORA
// =====================================

function mostrarDashboardVendedora(datos) {

    document.getElementById(
        'dashboardAdmin'
    ).hidden = true;


    document.getElementById(
        'dashboardVendedora'
    ).hidden = false;


    document.getElementById(
        'ventasHoyVendedora'
    ).textContent =
        formatearDinero(
            datos.ventasHoy
        );


    document.getElementById(
        'cantidadVentasVendedora'
    ).textContent =
        formatearNumero(
            datos.cantidadVentasHoy
        );


    marcarStockBajo(
        'tarjetaStockBajoVendedora',
        'stockBajoVendedora',
        'detalleStockBajoVendedora',
        datos.stockBajo
    );


    const tabla =
        document.getElementById(
            'ultimasVentasVendedora'
        );


    tabla.innerHTML = '';


    if (
        datos.ultimasVentas.length === 0
    ) {

        tabla.innerHTML = `
            <tr>
                <td colspan="4" class="db-tabla-vacia">
                    Aún no has registrado ventas.
                </td>
            </tr>
        `;

        return;

    }


    datos.ultimasVentas.forEach(
        venta => {

            const fila =
                document.createElement(
                    'tr'
                );


            fila.innerHTML = `

                <td>
                    ${escaparHtml(
                        new Date(
                            venta.fecha
                        ).toLocaleString(
                            'es-CL',
                            {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit'
                            }
                        )
                    )}
                </td>

                <td>
                    ${escaparHtml(
                        venta.cliente ||
                        'Sin cliente'
                    )}
                </td>

                <td>
                    <span class="db-chip">
                        ${escaparHtml(
                            venta.sucursal
                        )}
                    </span>
                </td>

                <td class="db-derecha">
                    ${formatearDinero(
                        venta.total
                    )}
                </td>

            `;


            tabla.appendChild(
                fila
            );

        }
    );

}


// =====================================
// AUXILIARES DE INTERFAZ
// =====================================

function marcarStockBajo(
    idTarjeta,
    idValor,
    idDetalle,
    cantidad
) {

    const tarjeta =
        document.getElementById(idTarjeta);

    const detalle =
        document.getElementById(idDetalle);

    const total =
        Number(cantidad) || 0;


    document.getElementById(
        idValor
    ).textContent =
        formatearNumero(total);


    tarjeta.classList.remove(
        'alerta',
        'ok'
    );


    if (total > 0) {

        tarjeta.classList.add('alerta');

        detalle.textContent =
            total === 1
                ? '1 variante por reponer →'
                : `${total} variantes por reponer →`;

    } else {

        tarjeta.classList.add('ok');

        detalle.textContent =
            'Todo el inventario en orden';

    }

}


function mostrarVacio(idCanvas, idVacio) {

    document.getElementById(
        idCanvas
    ).hidden = true;

    document.getElementById(
        idVacio
    ).hidden = false;

}


function mostrarFechaYSaludo() {

    const hoy =
        new Date().toLocaleDateString(
            'es-CL',
            {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }
        );

    document.getElementById(
        'fechaDashboard'
    ).textContent = hoy;

    document.getElementById(
        'saludoDashboard'
    ).textContent =
        `${obtenerSaludo()} 👋`;

}


function obtenerSaludo() {

    const hora =
        new Date().getHours();

    if (hora < 12) {
        return 'Buenos días';
    }

    if (hora < 20) {
        return 'Buenas tardes';
    }

    return 'Buenas noches';

}


function primerNombre(nombre) {

    return String(
        nombre || ''
    ).trim().split(/\s+/)[0] ||
        'equipo';

}


function nombreMesActual() {

    return new Date().toLocaleDateString(
        'es-CL',
        {
            month: 'long'
        }
    );

}


function formatearDiaCorto(fecha) {

    const fechaTexto =
        String(fecha).slice(0, 10);

    const [
        anio,
        mes,
        dia
    ] =
        fechaTexto.split('-').map(Number);

    const fechaLocal =
        new Date(anio, mes - 1, dia);

    const diaSemana =
        fechaLocal.toLocaleDateString(
            'es-CL',
            {
                weekday: 'short'
            }
        ).replace('.', '');

    return `${diaSemana} ${String(dia).padStart(2, '0')}`;

}


// =====================================
// FORMATOS
// =====================================

function formatearDinero(valor) {

    return Number(
        valor || 0
    ).toLocaleString(
        'es-CL',
        {
            style:
                'currency',

            currency:
                'CLP',

            maximumFractionDigits:
                0
        }
    );

}


function formatearDineroCorto(valor) {

    const numero =
        Number(valor) || 0;

    if (numero >= 1000000) {
        return `$${(numero / 1000000).toLocaleString('es-CL', { maximumFractionDigits: 1 })}M`;
    }

    if (numero >= 1000) {
        return `$${Math.round(numero / 1000)}k`;
    }

    return `$${numero}`;

}


function formatearNumero(valor) {

    return Number(
        valor || 0
    ).toLocaleString('es-CL');

}


function escaparHtml(valor) {

    return String(valor ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');

}


cargarDashboard();
