const tablaInventario = document.getElementById('tablaInventario');
const editarInventarioSection = document.getElementById('editarInventarioSection');
const editarInventarioForm = document.getElementById('editarInventarioForm');
const inventarioSeleccionado = document.getElementById('inventarioSeleccionado');
const editarStockActual = document.getElementById('editarStockActual');
const editarStockMinimo = document.getElementById('editarStockMinimo');
const cancelarInventario = document.getElementById('cancelarInventario');
const cerrarModalInventario = document.getElementById('cerrarModalInventario');
const mensajeInventario = document.getElementById('mensajeInventario');
const vistaPreviaEstado = document.getElementById('vistaPreviaEstado');
const buscarInventario = document.getElementById('buscarInventario');
const filtroSucursal = document.getElementById('filtroSucursal');
const filtroEstado = document.getElementById('filtroEstado');
const limpiarFiltrosInventario = document.getElementById('limpiarFiltrosInventario');
const contadorInventario = document.getElementById('contadorInventario');
const tarjetasResumen = document.querySelectorAll('.inv-resumen-card');

let inventarioEditandoId = null;
let usuarioActual = null;
let inventarioCompleto = [];


// =====================================
// ÍCONOS
// =====================================

const ICONO_EDITAR =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';

const ICONO_HISTORIAL =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>';

const ICONO_SUCURSAL =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/></svg>';


// =====================================
// COLORES CONOCIDOS (punto de color)
// =====================================

const COLORES = {
    negro: '#222222',
    blanco: '#ffffff',
    gris: '#9e9e9e',
    rosado: '#f4a6c0',
    rosa: '#f4a6c0',
    fucsia: '#d63384',
    rojo: '#d64545',
    burdeo: '#7d1f3a',
    naranjo: '#f08c3a',
    naranja: '#f08c3a',
    amarillo: '#f2cf4a',
    verde: '#4f9a65',
    'verde agua': '#7fd1c1',
    celeste: '#8ec9ee',
    azul: '#3b63b8',
    'azul marino': '#1f2f5c',
    marino: '#1f2f5c',
    morado: '#7a52b3',
    lila: '#c3a6e3',
    beige: '#e3cfb0',
    cafe: '#7a5236',
    café: '#7a5236',
    camel: '#c19a6b',
    crema: '#f6ecd6',
    mostaza: '#d4a42a',
    terracota: '#c46a4a',
    dorado: '#d4af37',
    plateado: '#c0c0c0'
};

function obtenerHexColor(nombre) {
    const clave = String(nombre || '').trim().toLowerCase();
    return COLORES[clave] || '#d9d2d6';
}


// =====================================
// AUXILIARES
// =====================================

function escaparHtml(valor) {
    return String(valor ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function calcularEstado(stockActual, stockMinimo) {
    if (Number(stockActual) === 0) return 'Sin stock';
    if (stockMinimo !== null && stockMinimo !== '' && Number(stockActual) <= Number(stockMinimo)) return 'Stock bajo';
    return 'Disponible';
}

function obtenerEstado(item) {
    return calcularEstado(item.stock_actual, item.stock_minimo);
}

function obtenerSufijoEstado(estado) {
    if (estado === 'Sin stock') return 'sin';
    if (estado === 'Stock bajo') return 'bajo';
    return 'disponible';
}

function calcularPorcentajeBarra(item) {
    const stock = Number(item.stock_actual);
    const minimo = item.stock_minimo === null ? 0 : Number(item.stock_minimo);

    // La barra se llena al tener el triple del mínimo (o 20 unidades si no hay mínimo)
    const referencia = minimo > 0 ? minimo * 3 : 20;

    return Math.max(4, Math.min(100, Math.round(stock / referencia * 100)));
}

function mostrarAviso(texto) {
    const anterior = document.querySelector('.inv-aviso');
    if (anterior) anterior.remove();

    const aviso = document.createElement('div');
    aviso.className = 'inv-aviso';
    aviso.textContent = '✓ ' + texto;
    document.body.appendChild(aviso);

    setTimeout(() => aviso.remove(), 3000);
}


// =====================================
// USUARIO
// =====================================

async function cargarUsuario() {
    try {
        const respuesta = await fetch('/api/auth/me', { credentials: 'include' });
        if (!respuesta.ok) {
            window.location.href = 'index.html';
            return false;
        }
        const datos = await respuesta.json();
        usuarioActual = datos.usuario;
        return true;
    } catch (error) {
        console.error('Error al obtener usuario:', error);
        window.location.href = 'index.html';
        return false;
    }
}


// =====================================
// RESUMEN Y FILTROS
// =====================================

function actualizarResumen() {
    let disponibles = 0;
    let bajos = 0;
    let sinStock = 0;
    let unidades = 0;

    inventarioCompleto.forEach(item => {
        const estado = obtenerEstado(item);
        unidades += Number(item.stock_actual) || 0;
        if (estado === 'Sin stock') sinStock++;
        else if (estado === 'Stock bajo') bajos++;
        else disponibles++;
    });

    document.getElementById('resumenTotal').textContent = inventarioCompleto.length;
    document.getElementById('resumenUnidades').textContent = unidades.toLocaleString('es-CL') + ' unidades en total';
    document.getElementById('resumenDisponible').textContent = disponibles;
    document.getElementById('resumenBajo').textContent = bajos;
    document.getElementById('resumenSinStock').textContent = sinStock;
}

function marcarTarjetaActiva() {
    tarjetasResumen.forEach(tarjeta => {
        tarjeta.classList.toggle('activa', tarjeta.dataset.estado === filtroEstado.value);
    });
}

function cargarSucursalesFiltro() {
    const valorActual = filtroSucursal.value;
    const sucursales = [...new Set(inventarioCompleto.map(item => item.sucursal))].sort();
    filtroSucursal.innerHTML = '<option value="">Todas las sucursales</option>';
    sucursales.forEach(sucursal => {
        const opcion = document.createElement('option');
        opcion.value = sucursal;
        opcion.textContent = sucursal;
        filtroSucursal.appendChild(opcion);
    });
    if (sucursales.includes(valorActual)) filtroSucursal.value = valorActual;
}

function aplicarFiltros() {
    const texto = textoBusqueda(buscarInventario.value);
    const sucursal = filtroSucursal.value;
    const estado = filtroEstado.value;

    const filtrado = inventarioCompleto.filter(item => {
        const coincideTexto =
            !texto ||
            textoBusqueda(item.producto).includes(texto) ||
            textoBusqueda(item.color).includes(texto) ||
            textoBusqueda(item.talla).includes(texto);

        const coincideSucursal = !sucursal || item.sucursal === sucursal;
        // "Por reponer": stock igual o menor al mínimo (incluye los que están en 0).
        // Es la misma regla que usa la tarjeta "Stock bajo" del dashboard.
        const coincideEstado =
            !estado ||
            (estado === 'Por reponer'
                ? item.stock_minimo !== null && item.stock_minimo !== '' &&
                  Number(item.stock_actual) <= Number(item.stock_minimo)
                : obtenerEstado(item) === estado);

        return coincideTexto && coincideSucursal && coincideEstado;
    });

    marcarTarjetaActiva();
    mostrarInventario(filtrado);
}


// =====================================
// TABLA
// =====================================

function mostrarInventario(inventario) {
    tablaInventario.innerHTML = '';

    contadorInventario.textContent =
        inventario.length === inventarioCompleto.length
            ? inventarioCompleto.length + ' registros'
            : 'Mostrando ' + inventario.length + ' de ' + inventarioCompleto.length + ' registros';

    if (inventario.length === 0) {
        tablaInventario.innerHTML =
            '<tr><td colspan="8" class="inv-vacio">' +
            '<strong>No hay resultados</strong>' +
            'Prueba con otra búsqueda o limpia los filtros.' +
            '</td></tr>';
        return;
    }

    const esAdmin = usuarioActual && usuarioActual.rol === 'administrador';

    inventario.forEach(item => {
        const estado = obtenerEstado(item);
        const sufijo = obtenerSufijoEstado(estado);
        const fila = document.createElement('tr');

        if (estado === 'Sin stock') fila.classList.add('inv-fila-sin');
        else if (estado === 'Stock bajo') fila.classList.add('inv-fila-bajo');

        // "Historial" lo ven todos; "Editar" solo el administrador
        const acciones =
            '<div class="inv-acciones">' +
                '<button class="inv-boton-historial" type="button" title="Ver movimientos de stock" aria-label="Ver movimientos de stock">' + ICONO_HISTORIAL + '</button>' +
                (esAdmin
                    ? '<button class="inv-boton-editar" type="button">' + ICONO_EDITAR + 'Editar</button>'
                    : '') +
            '</div>';

        const minimo = item.stock_minimo === null
            ? '<span class="inv-minimo-vacio">—</span>'
            : item.stock_minimo;

        fila.innerHTML =
            '<td class="inv-producto"><span class="bc-con-foto">' + htmlFotoProducto(item.id_producto, item.imagen_version, item.producto, 'bc-foto-chica') + '<span>' + escaparHtml(item.producto) + '</span></span></td>' +
            '<td><span class="inv-color">' +
                '<span class="inv-color-punto" style="background:' + obtenerHexColor(item.color) + '"></span>' +
                escaparHtml(item.color) +
            '</span></td>' +
            '<td><span class="inv-talla">' + escaparHtml(item.talla) + '</span></td>' +
            '<td><span class="inv-sucursal">' + ICONO_SUCURSAL + escaparHtml(item.sucursal) + '</span></td>' +
            '<td><div class="inv-stock">' +
                '<span class="inv-stock-numero">' + Number(item.stock_actual) + '</span>' +
                '<span class="inv-barra"><span class="inv-barra-' + sufijo + '" style="width:' + calcularPorcentajeBarra(item) + '%"></span></span>' +
            '</div></td>' +
            '<td>' + minimo + '</td>' +
            '<td><span class="inv-estado inv-estado-' + sufijo + '">' + estado + '</span></td>' +
            '<td class="inv-derecha">' + acciones + '</td>';

        tablaInventario.appendChild(fila);

        fila.querySelector('.inv-boton-historial').addEventListener('click', () => abrirMovimientos(item));

        if (!esAdmin) return;

        fila.querySelector('.inv-boton-editar').addEventListener('click', () => abrirModal(item));
    });
}


// =====================================
// MODAL DE EDICIÓN
// =====================================

function actualizarVistaPrevia() {
    const stock = editarStockActual.value === '' ? 0 : Number(editarStockActual.value);
    const minimo = editarStockMinimo.value === '' ? null : Number(editarStockMinimo.value);
    const estado = calcularEstado(stock, minimo);

    vistaPreviaEstado.textContent = estado;
    vistaPreviaEstado.className = 'inv-estado inv-estado-' + obtenerSufijoEstado(estado);
}

function abrirModal(item) {
    inventarioEditandoId = item.id_inventario;
    inventarioSeleccionado.textContent = item.producto + ' · ' + item.color + ' · ' + item.talla + ' · ' + item.sucursal;
    editarStockActual.value = item.stock_actual;
    editarStockMinimo.value = item.stock_minimo === null ? '' : item.stock_minimo;
    mensajeInventario.textContent = '';
    actualizarVistaPrevia();

    editarInventarioSection.hidden = false;
    document.body.style.overflow = 'hidden';
    editarStockActual.focus();
    editarStockActual.select();
}

function cerrarModal() {
    inventarioEditandoId = null;
    editarInventarioSection.hidden = true;
    editarInventarioForm.reset();
    mensajeInventario.textContent = '';
    document.body.style.overflow = '';
}

document.querySelectorAll('.inv-paso').forEach(boton => {
    boton.addEventListener('click', () => {
        const actual = Number(editarStockActual.value) || 0;
        editarStockActual.value = Math.max(0, actual + Number(boton.dataset.paso));
        actualizarVistaPrevia();
    });
});

editarStockActual.addEventListener('input', actualizarVistaPrevia);
editarStockMinimo.addEventListener('input', actualizarVistaPrevia);

cancelarInventario.addEventListener('click', cerrarModal);
cerrarModalInventario.addEventListener('click', cerrarModal);

// Cerrar al hacer clic fuera del recuadro
editarInventarioSection.addEventListener('click', event => {
    if (event.target === editarInventarioSection) cerrarModal();
});

// Cerrar con la tecla Escape
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !editarInventarioSection.hidden) cerrarModal();
});

editarInventarioForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (!usuarioActual || usuarioActual.rol !== 'administrador') {
        mensajeInventario.textContent = 'No tiene permisos para editar inventario';
        return;
    }

    if (!inventarioEditandoId) return;

    const datos = {
        stock_actual: Number(editarStockActual.value),
        stock_minimo: editarStockMinimo.value,
        motivo: document.getElementById('motivoAjuste').value
    };

    const botonGuardar = editarInventarioForm.querySelector('button[type="submit"]');
    botonGuardar.disabled = true;
    botonGuardar.textContent = 'Guardando...';

    try {
        const respuesta = await fetch('/api/inventario/' + inventarioEditandoId, {
            method: 'PATCH',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });

        const resultado = await respuesta.json();

        if (respuesta.ok) {
            cerrarModal();
            mostrarAviso(resultado.mensaje || 'Inventario actualizado');
            await cargarInventario();
        } else {
            mensajeInventario.textContent = resultado.mensaje || 'No se pudo actualizar el inventario';
        }
    } catch (error) {
        console.error('Error al actualizar inventario:', error);
        mensajeInventario.textContent = 'Error al actualizar inventario';
    } finally {
        botonGuardar.disabled = false;
        botonGuardar.textContent = 'Guardar cambios';
    }
});


// =====================================
// MOVIMIENTOS DE STOCK
// =====================================

const movimientosSection = document.getElementById('movimientosSection');
const tablaMovimientos = document.getElementById('tablaMovimientos');
const subtituloMovimientos = document.getElementById('subtituloMovimientos');
const columnaProductoMov = document.getElementById('columnaProductoMov');

const CLASE_TIPO_MOVIMIENTO = {
    'Venta': 'venta',
    'Anulación de venta': 'anulacion',
    'Ajuste manual': 'ajuste',
    'Stock inicial': 'inicial',
    'Edición de variante': 'edicion'
};

function formatearFechaMovimiento(fecha) {
    return new Date(fecha).toLocaleString('es-CL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function mostrarMovimientos(movimientos, conProducto) {
    columnaProductoMov.hidden = !conProducto;
    const columnas = conProducto ? 7 : 6;

    if (movimientos.length === 0) {
        tablaMovimientos.innerHTML =
            '<tr><td colspan="' + columnas + '" class="inv-vacio">' +
            '<strong>Sin movimientos registrados</strong>' +
            'Los cambios de stock aparecerán aquí desde ahora.' +
            '</td></tr>';
        return;
    }

    tablaMovimientos.innerHTML = movimientos.map(mov => {
        const diferencia = Number(mov.diferencia);
        const claseCambio = diferencia > 0 ? 'inv-cambio-sube' : 'inv-cambio-baja';
        const textoCambio = (diferencia > 0 ? '+' : '−') + Math.abs(diferencia);
        const claseTipo = CLASE_TIPO_MOVIMIENTO[mov.tipo] || 'ajuste';

        const detalle = [];
        if (mov.id_venta) detalle.push('Venta #' + mov.id_venta);
        if (mov.motivo) detalle.push(escaparHtml(mov.motivo));

        return '<tr>' +
            '<td class="inv-mov-fecha">' + formatearFechaMovimiento(mov.fecha) + '</td>' +
            (conProducto
                ? '<td><strong>' + escaparHtml(mov.producto) + '</strong>' +
                  '<small>' + escaparHtml(mov.color) + ' · ' + escaparHtml(mov.talla) + ' · ' + escaparHtml(mov.sucursal) + '</small></td>'
                : '') +
            '<td><span class="inv-tipo-mov inv-tipo-' + claseTipo + '">' + escaparHtml(mov.tipo) + '</span></td>' +
            '<td><span class="inv-cambio ' + claseCambio + '">' + textoCambio + '</span></td>' +
            '<td class="inv-mov-stock">' + Number(mov.stock_anterior) + ' → <strong>' + Number(mov.stock_nuevo) + '</strong></td>' +
            '<td>' + escaparHtml(mov.usuario || '—') + '</td>' +
            '<td class="inv-mov-detalle">' + (detalle.join(' · ') || '—') + '</td>' +
        '</tr>';
    }).join('');
}

async function cargarMovimientos(url, conProducto) {
    tablaMovimientos.innerHTML =
        '<tr><td colspan="7" class="inv-vacio">Cargando movimientos...</td></tr>';

    try {
        const respuesta = await fetch(url, { credentials: 'include' });

        if (respuesta.status === 401) {
            window.location.href = 'index.html';
            return;
        }

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            tablaMovimientos.innerHTML =
                '<tr><td colspan="7" class="inv-vacio">' +
                escaparHtml(datos.mensaje || 'No se pudieron cargar los movimientos') +
                '</td></tr>';
            return;
        }

        mostrarMovimientos(datos, conProducto);
    } catch (error) {
        console.error('Error al cargar movimientos:', error);
        tablaMovimientos.innerHTML =
            '<tr><td colspan="7" class="inv-vacio">Error al conectar con el servidor</td></tr>';
    }
}

function abrirVentanaMovimientos() {
    movimientosSection.hidden = false;
    document.body.style.overflow = 'hidden';
}

// Movimientos de una fila (producto + color + talla + sucursal)
function abrirMovimientos(item) {
    subtituloMovimientos.textContent =
        item.producto + ' · ' + item.color + ' · ' + item.talla + ' · ' + item.sucursal;
    abrirVentanaMovimientos();
    cargarMovimientos('/api/inventario/' + item.id_inventario + '/movimientos', false);
}

// Últimos 100 movimientos de todo el inventario
function abrirMovimientosRecientes() {
    subtituloMovimientos.textContent = 'Últimos 100 cambios de stock en todas las sucursales';
    abrirVentanaMovimientos();
    cargarMovimientos('/api/movimientos-stock', true);
}

function cerrarMovimientos() {
    movimientosSection.hidden = true;
    document.body.style.overflow = '';
}

document.getElementById('botonMovimientosRecientes').addEventListener('click', abrirMovimientosRecientes);
document.getElementById('cerrarMovimientos').addEventListener('click', cerrarMovimientos);

movimientosSection.addEventListener('click', event => {
    if (event.target === movimientosSection) cerrarMovimientos();
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !movimientosSection.hidden) cerrarMovimientos();
});


// =====================================
// CARGA
// =====================================

async function cargarInventario() {
    try {
        const respuesta = await fetch('/api/inventario', { credentials: 'include' });
        if (respuesta.status === 401) {
            window.location.href = 'index.html';
            return;
        }

        const inventario = await respuesta.json();
        if (!respuesta.ok) {
            console.error(inventario.mensaje);
            return;
        }

        inventarioCompleto = inventario;
        actualizarResumen();
        cargarSucursalesFiltro();
        aplicarFiltros();
    } catch (error) {
        console.error('Error al cargar inventario:', error);
    }
}

buscarInventario.addEventListener('input', aplicarFiltros);
filtroSucursal.addEventListener('change', aplicarFiltros);
filtroEstado.addEventListener('change', aplicarFiltros);

tarjetasResumen.forEach(tarjeta => {
    tarjeta.addEventListener('click', () => {
        const estado = tarjeta.dataset.estado;
        // Un segundo clic sobre la tarjeta activa quita el filtro
        filtroEstado.value = filtroEstado.value === estado ? '' : estado;
        aplicarFiltros();
    });
});

limpiarFiltrosInventario.addEventListener('click', () => {
    buscarInventario.value = '';
    filtroSucursal.value = '';
    filtroEstado.value = '';
    aplicarFiltros();
});

async function iniciar() {
    editarInventarioSection.hidden = true;
    movimientosSection.hidden = true;
    const autenticado = await cargarUsuario();
    if (!autenticado) return;
    await cargarInventario();
}

iniciar();
