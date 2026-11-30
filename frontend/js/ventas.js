// =====================================================
// REGISTRAR VENTA - BIGCURVAS
//
// Flujo:
//   1. Se elige la sucursal (una por venta).
//   2. Se busca un producto: aparecen sus colores y tallas
//      como botones, con el stock de esa sucursal.
//   3. Se agrega al resumen de la derecha y se confirma.
//
// La venta se envía a POST /api/ventas con
// { id_cliente, canal, estado_pago, items[] }.
// =====================================================

(function () {

    // =====================================
    // ELEMENTOS
    // =====================================

    const $ = id => document.getElementById(id);

    const sucursalesVenta = $('sucursalesVenta');

    const buscarClienteVenta = $('buscarClienteVenta');
    const resultadosClienteVenta = $('resultadosClienteVenta');
    const buscadorCliente = $('buscadorCliente');
    const clienteElegido = $('clienteElegido');
    const clienteElegidoIniciales = $('clienteElegidoIniciales');
    const clienteElegidoNombre = $('clienteElegidoNombre');
    const clienteElegidoRut = $('clienteElegidoRut');
    const quitarCliente = $('quitarCliente');

    const buscarProductoVenta = $('buscarProductoVenta');
    const resultadosProductoVenta = $('resultadosProductoVenta');
    const formulario = $('ventaForm');
    const productoElegidoNombre = $('productoElegidoNombre');
    const productoElegidoPrecio = $('productoElegidoPrecio');
    const productoElegidoFoto = $('productoElegidoFoto');
    const cerrarProducto = $('cerrarProducto');
    const variantesProducto = $('variantesProducto');

    const cantidadInput = $('cantidad');
    const disminuirCantidad = $('disminuirCantidad');
    const aumentarCantidad = $('aumentarCantidad');
    const calculoLinea = $('calculoLinea');
    const botonAgregar = $('botonAgregar');

    const resumenDatos = $('resumenDatos');
    const listaCarrito = $('listaCarrito');
    const resumenUnidades = $('resumenUnidades');
    const totalVenta = $('totalVenta');
    const mensaje = $('mensajeVenta');
    const confirmarVenta = $('confirmarVenta');
    const vaciarCarrito = $('vaciarCarrito');

    const campoMetodoPago = $('campoMetodoPago');
    const avisoPendiente = $('avisoPendiente');

    const subtotalVenta = $('subtotalVenta');
    const filaDescuentos = $('filaDescuentos');
    const descuentosVenta = $('descuentosVenta');
    const abrirNota = $('abrirNota');
    const campoNota = $('campoNota');
    const notaVenta = $('notaVenta');

    const abrirNuevoCliente = $('abrirNuevoCliente');
    const modalNuevoCliente = $('modalNuevoCliente');
    const formNuevoCliente = $('formNuevoCliente');
    const errorNuevoCliente = $('errorNuevoCliente');
    const guardarNuevoCliente = $('guardarNuevoCliente');

    const modalComprobante = $('modalComprobante');
    const comprobante = $('comprobante');
    const imprimirComprobante = $('imprimirComprobante');
    const nuevaVenta = $('nuevaVenta');

    const CLAVE_SUCURSAL = 'bc-sucursal-venta';
    const STOCK_BAJO = 2;


    // =====================================
    // ESTADO
    // =====================================

    let sucursales = [];
    let idSucursal = null;

    let clientes = [];
    let cliente = null;

    let canal = 'Local';
    let estadoPago = 'Pagado';

    // Sin valor por defecto: se elige en cada venta para que la caja cuadre
    let metodoPago = null;

    // Filas de /api/opciones-venta: una por variante y sucursal con stock
    let opciones = [];

    let productoElegido = null;
    let varianteElegida = null;

    let carrito = [];

    let registrando = false;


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
        return Number(valor || 0).toLocaleString('es-CL', {
            style: 'currency',
            currency: 'CLP',
            maximumFractionDigits: 0
        });
    }

    function plural(n, singular, varios) {
        return n + ' ' + (n === 1 ? singular : varios);
    }

    function iniciales(nombre) {
        return String(nombre || '')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(parte => parte.charAt(0).toUpperCase())
            .join('');
    }

    // Orden natural de tallas: XS, S, M, L, XL, 2XL, 3XL...
    function ordenTalla(talla) {
        const t = String(talla).toUpperCase().replace(/\s+/g, '');
        const base = { XXS: 1, XS: 2, S: 3, M: 4, L: 5, XL: 6 };
        if (base[t]) return base[t];
        const multi = t.match(/^(\d+)XL$/);
        if (multi) return 5 + Number(multi[1]);
        const numero = Number(t);
        return Number.isFinite(numero) ? 100 + numero : 1000;
    }

    function compararTallas(a, b) {
        return ordenTalla(a) - ordenTalla(b) || String(a).localeCompare(String(b));
    }

    function nombreSucursal() {
        const s = sucursales.find(x => x.id_sucursal === idSucursal);
        return s ? s.nombre : '';
    }

    // Busca sin tildes ni mayúsculas (función de js/marca.js)
    const normalizar =
        typeof textoBusqueda === 'function'
            ? textoBusqueda
            : valor => String(valor ?? '').toLowerCase().trim();

    async function pedir(url, opcionesFetch) {
        const respuesta = await fetch(url, { credentials: 'include', ...opcionesFetch });

        if (respuesta.status === 401) {
            window.location.href = 'index.html';
            throw new Error('Sesión expirada');
        }

        let datos = null;
        try { datos = await respuesta.json(); } catch (e) { datos = null; }

        return { ok: respuesta.ok, datos };
    }

    function mostrarMensaje(texto, tipo) {
        mensaje.textContent = texto || '';
        mensaje.className = 'vta-mensaje' + (tipo ? ' ' + tipo : '');
    }


    // =====================================
    // STOCK
    // =====================================

    function enCarrito(idVariante) {
        const linea = carrito.find(l => l.id_variante === idVariante && l.id_sucursal === idSucursal);
        return linea ? linea.cantidad : 0;
    }

    function disponible(opcion) {
        return Number(opcion.stock_actual) - enCarrito(opcion.id_variante);
    }

    function opcionesDeSucursal() {
        return opciones.filter(o => o.id_sucursal === idSucursal);
    }


    // =====================================
    // CONTROLES SEGMENTADOS
    // =====================================

    function marcarSegmentado(grupo, valor) {
        grupo.querySelectorAll('button').forEach(boton => {
            const activo = boton.dataset.valor === String(valor);
            boton.classList.toggle('activo', activo);
            boton.setAttribute('aria-checked', activo ? 'true' : 'false');
        });
    }

    const grupoCanal = document.querySelector('[data-grupo="canal"]');
    const grupoEstado = document.querySelector('[data-grupo="estado"]');

    grupoCanal.addEventListener('click', event => {
        const boton = event.target.closest('button');
        if (!boton) return;
        canal = boton.dataset.valor;
        marcarSegmentado(grupoCanal, canal);
        mostrarResumenDatos();
    });

    const grupoMetodo = document.querySelector('[data-grupo="metodo"]');

    // El método de pago solo se pide si la venta se cobra ahora
    function mostrarCampoMetodo() {
        const pagado = estadoPago === 'Pagado';
        campoMetodoPago.hidden = !pagado;
        avisoPendiente.hidden = pagado;
        marcarSegmentado(grupoMetodo, metodoPago);
    }

    grupoEstado.addEventListener('click', event => {
        const boton = event.target.closest('button');
        if (!boton) return;
        estadoPago = boton.dataset.valor;
        marcarSegmentado(grupoEstado, estadoPago);
        mostrarCampoMetodo();
        mostrarResumenDatos();
    });

    grupoMetodo.addEventListener('click', event => {
        const boton = event.target.closest('button');
        if (!boton) return;
        metodoPago = boton.dataset.valor;
        campoMetodoPago.classList.remove('vta-campo-falta');
        marcarSegmentado(grupoMetodo, metodoPago);
        if (mensaje.classList.contains('error')) mostrarMensaje('');
        mostrarResumenDatos();
    });


    // =====================================
    // SUCURSAL
    // =====================================

    function mostrarSucursales() {

        if (sucursales.length === 0) {
            sucursalesVenta.innerHTML = '<span class="vta-cargando">No hay sucursales activas</span>';
            return;
        }

        sucursalesVenta.innerHTML = sucursales.map(s => {
            const unidades = opciones
                .filter(o => o.id_sucursal === s.id_sucursal)
                .reduce((suma, o) => suma + Number(o.stock_actual), 0);

            return (
                '<button type="button" role="radio" data-valor="' + s.id_sucursal + '">' +
                    escaparHtml(s.nombre) +
                    '<small>' + plural(unidades, 'prenda', 'prendas') + '</small>' +
                '</button>'
            );
        }).join('');

        marcarSegmentado(sucursalesVenta, idSucursal);
    }

    function elegirSucursal(id) {

        if (id === idSucursal) return;

        if (carrito.length > 0) {
            const seguir = window.confirm(
                'La venta tiene prendas de ' + nombreSucursal() + '. ' +
                'Una venta solo puede ser de una sucursal.\n\n' +
                '¿Cambiar de sucursal y vaciar la venta?'
            );
            if (!seguir) return;
            carrito = [];
        }

        idSucursal = id;
        localStorage.setItem(CLAVE_SUCURSAL, String(id));

        marcarSegmentado(sucursalesVenta, idSucursal);
        cerrarProductoElegido();
        mostrarCarrito();
        mostrarMensaje('');
    }

    sucursalesVenta.addEventListener('click', event => {
        const boton = event.target.closest('button');
        if (!boton) return;
        elegirSucursal(Number(boton.dataset.valor));
    });


    // =====================================
    // LISTAS DESPLEGABLES (cliente y producto)
    // Navegables con flechas, Enter y Escape
    // =====================================

    function prepararDesplegable(input, lista, alAbrir) {

        let activo = -1;

        function items() {
            return [...lista.querySelectorAll('[role="option"]')];
        }

        function marcar(indice) {
            const todos = items();
            activo = Math.max(-1, Math.min(indice, todos.length - 1));
            todos.forEach((item, i) => item.classList.toggle('activo', i === activo));
            if (todos[activo]) todos[activo].scrollIntoView({ block: 'nearest' });
        }

        function abrir() {
            alAbrir();
            lista.hidden = false;
            input.setAttribute('aria-expanded', 'true');
            activo = -1;
        }

        function cerrar() {
            lista.hidden = true;
            input.setAttribute('aria-expanded', 'false');
            activo = -1;
        }

        input.addEventListener('focus', abrir);
        input.addEventListener('input', abrir);

        input.addEventListener('keydown', event => {
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                if (lista.hidden) abrir();
                marcar(activo + 1);
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                marcar(activo - 1);
            } else if (event.key === 'Enter') {
                const todos = items();
                const elegido = todos[activo] || (todos.length === 1 ? todos[0] : null);
                if (!lista.hidden && elegido) {
                    event.preventDefault();
                    elegido.click();
                }
            } else if (event.key === 'Escape') {
                cerrar();
            }
        });

        document.addEventListener('click', event => {
            if (event.target !== input && !lista.contains(event.target)) cerrar();
        });

        return { cerrar };
    }


    // =====================================
    // CLIENTE
    // =====================================

    function mostrarResultadosCliente() {

        const texto = normalizar(buscarClienteVenta.value);

        const coincidencias = clientes
            .filter(c => !texto || normalizar(c.nombre).includes(texto) || normalizar(c.rut).includes(texto))
            .slice(0, 8);

        if (clientes.length === 0) {
            resultadosClienteVenta.innerHTML = '<div class="vta-resultado-vacio">No hay clientes registrados</div>';
            return;
        }

        if (coincidencias.length === 0) {
            resultadosClienteVenta.innerHTML = '<div class="vta-resultado-vacio">No se encontraron clientes</div>';
            return;
        }

        resultadosClienteVenta.innerHTML = coincidencias.map(c =>
            '<button type="button" role="option" class="vta-resultado" data-id="' + c.id_cliente + '">' +
                '<span class="vta-avatar">' + escaparHtml(iniciales(c.nombre)) + '</span>' +
                '<span class="vta-resultado-texto">' +
                    '<strong>' + escaparHtml(c.nombre) + '</strong>' +
                    '<span>' + escaparHtml(c.rut || 'Sin RUT') + '</span>' +
                '</span>' +
            '</button>'
        ).join('');
    }

    const desplegableCliente = prepararDesplegable(buscarClienteVenta, resultadosClienteVenta, mostrarResultadosCliente);

    resultadosClienteVenta.addEventListener('click', event => {
        const boton = event.target.closest('[data-id]');
        if (!boton) return;
        elegirCliente(clientes.find(c => c.id_cliente === Number(boton.dataset.id)) || null);
        desplegableCliente.cerrar();
    });

    function elegirCliente(nuevo) {

        cliente = nuevo;

        clienteElegido.hidden = !cliente;
        buscadorCliente.hidden = !!cliente;

        if (cliente) {
            clienteElegidoIniciales.textContent = iniciales(cliente.nombre);
            clienteElegidoNombre.textContent = cliente.nombre;
            clienteElegidoRut.textContent = cliente.rut || 'Sin RUT';
        } else {
            buscarClienteVenta.value = '';
        }

        mostrarResumenDatos();
    }

    quitarCliente.addEventListener('click', () => {
        elegirCliente(null);
        buscarClienteVenta.focus();
    });


    // =====================================
    // PRODUCTO: BUSCADOR
    // =====================================

    function productosDeSucursal() {

        const porNombre = new Map();

        opcionesDeSucursal().forEach(o => {
            if (!porNombre.has(o.producto)) {
                porNombre.set(o.producto, { nombre: o.producto, id: o.id_producto, version: o.imagen_version, precio: Number(o.precio), unidades: 0, colores: new Set() });
            }
            const p = porNombre.get(o.producto);
            p.unidades += disponible(o);
            p.colores.add(o.color);
        });

        return [...porNombre.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    }

    function mostrarResultadosProducto() {

        if (!idSucursal) {
            resultadosProductoVenta.innerHTML = '<div class="vta-resultado-vacio">Primero elige una sucursal</div>';
            return;
        }

        const texto = normalizar(buscarProductoVenta.value);

        const coincidencias = productosDeSucursal()
            .filter(p => !texto || normalizar(p.nombre).includes(texto));

        if (coincidencias.length === 0) {
            resultadosProductoVenta.innerHTML =
                '<div class="vta-resultado-vacio">' +
                    (texto ? 'No hay productos con ese nombre' : 'No hay productos con stock') +
                    ' en ' + escaparHtml(nombreSucursal()) +
                '</div>';
            return;
        }

        resultadosProductoVenta.innerHTML = coincidencias.map(p =>
            '<button type="button" role="option" class="vta-resultado' + (p.unidades <= 0 ? ' vta-resultado-agotado' : '') + '" data-producto="' + escaparHtml(p.nombre) + '">' +
                htmlFotoProducto(p.id, p.version, p.nombre) +
                '<span class="vta-resultado-texto">' +
                    '<strong>' + escaparHtml(p.nombre) + '</strong>' +
                    '<span>' +
                        (p.unidades > 0 ? plural(p.unidades, 'disponible', 'disponibles') : 'Todo en la venta') +
                        ' · ' + plural(p.colores.size, 'color', 'colores') +
                    '</span>' +
                '</span>' +
                '<span class="vta-resultado-precio">' + formatearDinero(p.precio) + '</span>' +
            '</button>'
        ).join('');
    }

    const desplegableProducto = prepararDesplegable(buscarProductoVenta, resultadosProductoVenta, mostrarResultadosProducto);

    resultadosProductoVenta.addEventListener('click', event => {
        const boton = event.target.closest('[data-producto]');
        if (!boton) return;
        elegirProducto(boton.dataset.producto);
        desplegableProducto.cerrar();
    });


    // =====================================
    // PRODUCTO: COLORES Y TALLAS
    // =====================================

    function elegirProducto(nombre) {

        productoElegido = nombre;
        varianteElegida = null;
        buscarProductoVenta.value = '';

        const muestra = opcionesDeSucursal().find(o => o.producto === nombre);

        productoElegidoNombre.textContent = nombre;
        productoElegidoPrecio.textContent = muestra ? formatearDinero(muestra.precio) + ' c/u' : '';
        productoElegidoFoto.innerHTML = muestra ? htmlFotoProducto(muestra.id_producto, muestra.imagen_version, nombre, 'bc-foto-grande') : '';

        formulario.hidden = false;

        mostrarVariantes();

        // Si hay una sola opción con stock, se elige sola
        const conStock = opcionesDeSucursal().filter(o => o.producto === nombre && disponible(o) > 0);
        if (conStock.length === 1) elegirVariante(conStock[0].id_variante);
    }

    function cerrarProductoElegido() {
        productoElegido = null;
        varianteElegida = null;
        formulario.hidden = true;
        variantesProducto.innerHTML = '';
        cantidadInput.value = 1;
        mostrarCalculo();
    }

    cerrarProducto.addEventListener('click', () => {
        cerrarProductoElegido();
        buscarProductoVenta.focus();
    });

    function mostrarVariantes() {

        if (!productoElegido) return;

        const delProducto = opcionesDeSucursal().filter(o => o.producto === productoElegido);

        if (delProducto.length === 0) {
            variantesProducto.innerHTML = '<p class="vta-ayuda">Este producto ya no tiene stock en ' + escaparHtml(nombreSucursal()) + '.</p>';
            return;
        }

        const colores = [...new Set(delProducto.map(o => o.color))].sort((a, b) => a.localeCompare(b, 'es'));

        variantesProducto.innerHTML = colores.map(color => {

            const tallas = delProducto
                .filter(o => o.color === color)
                .sort((a, b) => compararTallas(a.talla, b.talla));

            return (
                '<div class="vta-color">' +
                    '<span class="vta-color-nombre">' + escaparHtml(color) + '</span>' +
                    '<div class="vta-tallas">' +
                        tallas.map(o => {
                            const libre = disponible(o);
                            const clases = [
                                'vta-talla',
                                varianteElegida && varianteElegida.id_variante === o.id_variante ? 'activo' : '',
                                libre > 0 && libre <= STOCK_BAJO ? 'bajo' : ''
                            ].join(' ');
                            return (
                                '<button type="button" class="' + clases + '" data-variante="' + o.id_variante + '"' +
                                    (libre <= 0 ? ' disabled title="Todo el stock ya está en la venta"' : '') +
                                    ' aria-pressed="' + (varianteElegida && varianteElegida.id_variante === o.id_variante) + '">' +
                                    '<strong>' + escaparHtml(o.talla) + '</strong>' +
                                    '<span>' + (libre > 0 ? libre : 'en venta') + '</span>' +
                                '</button>'
                            );
                        }).join('') +
                    '</div>' +
                '</div>'
            );
        }).join('');
    }

    variantesProducto.addEventListener('click', event => {
        const boton = event.target.closest('[data-variante]');
        if (!boton || boton.disabled) return;
        elegirVariante(Number(boton.dataset.variante));
    });

    function elegirVariante(idVariante) {
        varianteElegida = opcionesDeSucursal().find(o => o.id_variante === idVariante) || null;
        cantidadInput.value = 1;
        mostrarVariantes();
        mostrarCalculo();
        if (varianteElegida) botonAgregar.focus();
    }


    // =====================================
    // CANTIDAD Y CÁLCULO
    // =====================================

    function limiteCantidad() {
        return varianteElegida ? Math.max(disponible(varianteElegida), 0) : 0;
    }

    function cantidadValida() {
        const n = Number(cantidadInput.value);
        return Number.isInteger(n) && n >= 1 && n <= limiteCantidad();
    }

    function mostrarCalculo() {

        const limite = limiteCantidad();

        cantidadInput.max = Math.max(limite, 1);
        disminuirCantidad.disabled = !varianteElegida || Number(cantidadInput.value) <= 1;
        aumentarCantidad.disabled = !varianteElegida || Number(cantidadInput.value) >= limite;

        if (!varianteElegida) {
            calculoLinea.textContent = 'Elige color y talla';
            calculoLinea.className = 'vta-calculo';
            botonAgregar.disabled = true;
            return;
        }

        const cantidad = Number(cantidadInput.value);

        if (!cantidadValida()) {
            calculoLinea.textContent =
                limite > 0
                    ? 'Puedes agregar entre 1 y ' + limite
                    : 'Todo el stock ya está en la venta';
            calculoLinea.className = 'vta-calculo error';
            botonAgregar.disabled = true;
            return;
        }

        calculoLinea.innerHTML =
            '<span>' + escaparHtml(varianteElegida.talla + ' · ' + varianteElegida.color) + '</span>' +
            '<strong>' + formatearDinero(varianteElegida.precio) + ' × ' + cantidad + ' = ' +
                formatearDinero(Number(varianteElegida.precio) * cantidad) + '</strong>';
        calculoLinea.className = 'vta-calculo listo';
        botonAgregar.disabled = false;
    }

    disminuirCantidad.addEventListener('click', () => {
        cantidadInput.value = Math.max(1, (Number(cantidadInput.value) || 1) - 1);
        mostrarCalculo();
    });

    aumentarCantidad.addEventListener('click', () => {
        cantidadInput.value = Math.min(limiteCantidad(), (Number(cantidadInput.value) || 0) + 1);
        mostrarCalculo();
    });

    cantidadInput.addEventListener('input', mostrarCalculo);


    // =====================================
    // AGREGAR A LA VENTA
    // =====================================

    formulario.addEventListener('submit', event => {

        event.preventDefault();

        if (!varianteElegida || !cantidadValida()) {
            mostrarCalculo();
            return;
        }

        const cantidad = Number(cantidadInput.value);
        const existente = carrito.find(l => l.id_variante === varianteElegida.id_variante && l.id_sucursal === idSucursal);

        if (existente) {
            existente.cantidad += cantidad;
        } else {
            carrito.push({
                id_variante: varianteElegida.id_variante,
                id_sucursal: idSucursal,
                producto: varianteElegida.producto,
                id_producto: varianteElegida.id_producto,
                imagen_version: varianteElegida.imagen_version,
                color: varianteElegida.color,
                talla: varianteElegida.talla,
                precio: Number(varianteElegida.precio),
                stock_actual: Number(varianteElegida.stock_actual),
                cantidad: cantidad,
                // Descuento de esta prenda
                descTipo: 'porcentaje',
                descValor: '',
                descAbierto: false
            });
        }

        mostrarMensaje('');

        // El producto queda abierto por si se agrega otra talla o color
        varianteElegida = null;
        cantidadInput.value = 1;
        mostrarVariantes();
        mostrarCalculo();
        mostrarCarrito();
    });


    // =====================================
    // SUBTOTAL, DESCUENTO Y TOTAL
    // Mismo cálculo que hace el servidor al guardar
    // =====================================

    // Descuento de una prenda (sobre cantidad x precio). Igual que el servidor.
    function calcularLinea(linea) {

        const bruto = linea.precio * linea.cantidad;
        const texto = String(linea.descValor ?? '').trim();
        const valor = texto === '' ? 0 : Number(texto);

        let error = '';
        let descuento = 0;

        if (!Number.isFinite(valor) || valor < 0) {
            error = 'Descuento no válido';
        } else if (linea.descTipo === 'porcentaje') {
            if (valor > 100) error = 'Máximo 100%';
            else descuento = Math.round(bruto * (Math.round(valor * 100) / 100) / 100);
        } else {
            if (!Number.isInteger(valor)) error = 'Usa un número entero';
            else if (valor > bruto) error = 'Supera el precio';
            else descuento = valor;
        }

        return { bruto, descuento, neto: bruto - descuento, error, valor };
    }

    // Subtotal (precio normal), descuentos de las prendas y total a cobrar
    function calcularMontos() {

        const lineas = carrito.map(calcularLinea);
        const subtotal = lineas.reduce((suma, l) => suma + l.bruto, 0);
        const descuentos = lineas.reduce((suma, l) => suma + (l.error ? 0 : l.descuento), 0);
        const conError = carrito.find((l, i) => lineas[i].error);
        const errorLineas = conError ? 'Revisa el descuento de ' + conError.producto : '';

        return { subtotal, descuentos, total: subtotal - descuentos, errorLineas };
    }

    function mostrarMontos() {

        const { subtotal, descuentos, total } = calcularMontos();
        const unidades = carrito.reduce((suma, l) => suma + l.cantidad, 0);

        resumenUnidades.textContent = 'Subtotal · ' + plural(unidades, 'prenda', 'prendas');
        subtotalVenta.textContent = formatearDinero(subtotal);
        filaDescuentos.hidden = descuentos <= 0;
        descuentosVenta.textContent = '−' + formatearDinero(descuentos);
        totalVenta.textContent = formatearDinero(total);
    }

    abrirNota.addEventListener('click', () => {
        campoNota.hidden = false;
        abrirNota.hidden = true;
        notaVenta.focus();
    });


    // =====================================
    // RESUMEN DE LA VENTA
    // =====================================

    function mostrarResumenDatos() {
        const partes = [
            [nombreSucursal() || 'Sin sucursal', ''],
            [cliente ? cliente.nombre : 'Sin cliente', ''],
            [canal, ''],
            estadoPago === 'Pendiente'
                ? ['Pendiente de pago', 'vta-dato-pendiente']
                : metodoPago
                    ? ['Pagado · ' + metodoPago, '']
                    : ['Falta método de pago', carrito.length > 0 ? 'vta-dato-falta' : '']
        ];
        resumenDatos.innerHTML = partes
            .map(([texto, clase]) =>
                '<span' + (clase ? ' class="' + clase + '"' : '') + '>' +
                    escaparHtml(texto) +
                '</span>'
            )
            .join('');
    }

    function mostrarCarrito() {

        let total = 0;
        let unidades = 0;

        if (carrito.length === 0) {
            listaCarrito.innerHTML =
                '<li class="vta-lista-vacia">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
                    '<span>Todavía no hay prendas en la venta</span>' +
                '</li>';
        } else {
            listaCarrito.innerHTML = carrito.map((linea, indice) => {
                const calculo = calcularLinea(linea);
                total += calculo.neto;
                unidades += linea.cantidad;
                return (
                    '<li class="vta-linea" data-linea="' + indice + '">' +
                        '<div class="vta-linea-info">' +
                            htmlFotoProducto(linea.id_producto, linea.imagen_version, linea.producto, 'bc-foto-chica') +
                            '<div class="vta-linea-texto">' +
                                '<strong>' + escaparHtml(linea.producto) + '</strong>' +
                                '<span>' + escaparHtml(linea.talla + ' · ' + linea.color) + ' · ' + formatearDinero(linea.precio) + ' c/u</span>' +
                            '</div>' +
                        '</div>' +
                        '<button type="button" class="vta-boton-quitar vta-linea-quitar" data-quitar="' + indice + '" aria-label="Quitar ' + escaparHtml(linea.producto) + '">×</button>' +
                        '<div class="vta-linea-cantidad">' +
                            '<button type="button" data-cambiar="' + indice + '" data-delta="-1" aria-label="Una menos"' + (linea.cantidad <= 1 ? ' disabled' : '') + '>−</button>' +
                            '<span>' + linea.cantidad + '</span>' +
                            '<button type="button" data-cambiar="' + indice + '" data-delta="1" aria-label="Una más"' + (linea.cantidad >= linea.stock_actual ? ' disabled' : '') + '>+</button>' +
                        '</div>' +
                        '<div class="vta-linea-subtotal">' + htmlSubtotalLinea(calculo) + '</div>' +
                        htmlDescuentoLinea(linea, indice, calculo) +
                    '</li>'
                );
            }).join('');
        }

        mostrarMontos();

        confirmarVenta.disabled = carrito.length === 0 || registrando;
        vaciarCarrito.disabled = carrito.length === 0 || registrando;

        document.querySelector('.vta-resumen').classList.toggle('con-productos', carrito.length > 0);

        mostrarResumenDatos();
    }

    // Subtotal de la prenda: con descuento muestra el precio anterior tachado
    function htmlSubtotalLinea(calculo) {
        return calculo.descuento > 0 && !calculo.error
            ? '<s>' + formatearDinero(calculo.bruto) + '</s><strong>' + formatearDinero(calculo.neto) + '</strong>'
            : '<strong>' + formatearDinero(calculo.bruto) + '</strong>';
    }

    function htmlResultadoDescuento(calculo) {
        if (calculo.error) return '<span class="vta-desc-error">' + escaparHtml(calculo.error) + '</span>';
        return calculo.descuento > 0
            ? '<span class="vta-desc-ok">−' + formatearDinero(calculo.descuento) + '</span>'
            : '';
    }

    // Botón "Descuento" o, si está abierto, el control % / $ de la prenda
    function htmlDescuentoLinea(linea, indice, calculo) {

        if (!linea.descAbierto && String(linea.descValor).trim() === '') {
            return (
                '<button type="button" class="vta-linea-desc-abrir" data-abrir-desc="' + indice + '">' +
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4 12 22l-9-9V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>' +
                    'Descuento' +
                '</button>'
            );
        }

        const porcentaje = linea.descTipo === 'porcentaje';

        return (
            '<div class="vta-linea-desc">' +
                '<span class="vta-linea-desc-titulo">Descuento</span>' +
                '<div class="vta-mini-segmentado" role="radiogroup" aria-label="Tipo de descuento de la prenda">' +
                    '<button type="button" role="radio" data-desc-tipo="porcentaje" data-indice="' + indice + '" class="' + (porcentaje ? 'activo' : '') + '" aria-checked="' + porcentaje + '">%</button>' +
                    '<button type="button" role="radio" data-desc-tipo="monto" data-indice="' + indice + '" class="' + (porcentaje ? '' : 'activo') + '" aria-checked="' + !porcentaje + '">$</button>' +
                '</div>' +
                '<input type="number" min="0" step="' + (porcentaje ? '0.5' : '100') + '" inputmode="decimal"' +
                    ' class="vta-linea-desc-input' + (calculo.error ? ' vta-input-error' : '') + '"' +
                    ' data-desc-input="' + indice + '" value="' + escaparHtml(linea.descValor) + '"' +
                    ' placeholder="' + (porcentaje ? '0 %' : '$0') + '" aria-label="Descuento de ' + escaparHtml(linea.producto) + '">' +
                '<span class="vta-linea-desc-res">' + htmlResultadoDescuento(calculo) + '</span>' +
                '<button type="button" class="vta-boton-quitar vta-linea-desc-quitar" data-quitar-desc="' + indice + '" aria-label="Quitar descuento" title="Quitar descuento">×</button>' +
            '</div>'
        );
    }

    // Al escribir el descuento solo se actualizan los números (el cursor no se pierde)
    listaCarrito.addEventListener('input', event => {
        const input = event.target.closest('[data-desc-input]');
        if (!input) return;

        const indice = Number(input.dataset.descInput);
        const linea = carrito[indice];
        if (!linea) return;

        linea.descValor = input.value;
        const calculo = calcularLinea(linea);
        const fila = listaCarrito.querySelector('[data-linea="' + indice + '"]');

        fila.querySelector('.vta-linea-subtotal').innerHTML = htmlSubtotalLinea(calculo);
        fila.querySelector('.vta-linea-desc-res').innerHTML = htmlResultadoDescuento(calculo);
        input.classList.toggle('vta-input-error', !!calculo.error);

        if (mensaje.classList.contains('error')) mostrarMensaje('');
        mostrarMontos();
    });

    function enfocarDescuento(indice) {
        const input = listaCarrito.querySelector('[data-desc-input="' + indice + '"]');
        if (input) { input.focus(); input.select(); }
    }

    listaCarrito.addEventListener('click', event => {

        const abrirDesc = event.target.closest('[data-abrir-desc]');
        const tipoDesc = event.target.closest('[data-desc-tipo]');
        const quitarDesc = event.target.closest('[data-quitar-desc]');

        if (abrirDesc) {
            const indice = Number(abrirDesc.dataset.abrirDesc);
            carrito[indice].descAbierto = true;
            mostrarCarrito();
            enfocarDescuento(indice);
            return;
        }

        if (tipoDesc) {
            const indice = Number(tipoDesc.dataset.indice);
            carrito[indice].descTipo = tipoDesc.dataset.descTipo;
            mostrarCarrito();
            enfocarDescuento(indice);
            return;
        }

        if (quitarDesc) {
            const linea = carrito[Number(quitarDesc.dataset.quitarDesc)];
            linea.descValor = '';
            linea.descAbierto = false;
            mostrarCarrito();
            return;
        }
    });

    listaCarrito.addEventListener('click', event => {

        const quitar = event.target.closest('[data-quitar]');
        const cambiar = event.target.closest('[data-cambiar]');

        if (quitar) {
            carrito.splice(Number(quitar.dataset.quitar), 1);
        } else if (cambiar) {
            const linea = carrito[Number(cambiar.dataset.cambiar)];
            const nueva = linea.cantidad + Number(cambiar.dataset.delta);
            if (nueva < 1 || nueva > linea.stock_actual) return;
            linea.cantidad = nueva;
        } else {
            return;
        }

        mostrarMensaje('');
        mostrarCarrito();
        mostrarVariantes();
        mostrarCalculo();
    });

    vaciarCarrito.addEventListener('click', () => {
        if (carrito.length === 0) return;
        if (!window.confirm('¿Quitar todas las prendas de la venta?')) return;
        carrito = [];
        mostrarMensaje('');
        mostrarCarrito();
        mostrarVariantes();
        mostrarCalculo();
    });


    // =====================================
    // CONFIRMAR VENTA
    // =====================================

    function mostrarAvisoFlotante(texto) {
        const anterior = document.querySelector('.vta-toast');
        if (anterior) anterior.remove();

        const toast = document.createElement('div');
        toast.className = 'vta-toast';
        toast.setAttribute('role', 'status');
        toast.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
        toast.appendChild(document.createTextNode(texto));
        document.body.appendChild(toast);

        setTimeout(() => toast.remove(), 4500);
    }

    confirmarVenta.addEventListener('click', async () => {

        if (carrito.length === 0 || registrando) return;

        if (estadoPago === 'Pagado' && !metodoPago) {
            campoMetodoPago.classList.add('vta-campo-falta');
            campoMetodoPago.scrollIntoView({ behavior: 'smooth', block: 'center' });
            mostrarMensaje('Elige el método de pago: Efectivo, Transferencia o Tarjeta', 'error');
            return;
        }

        const montos = calcularMontos();

        if (montos.errorLineas) {
            mostrarMensaje(montos.errorLineas, 'error');
            const conError = carrito.findIndex(l => calcularLinea(l).error);
            enfocarDescuento(conError);
            return;
        }


        const venta = {
            id_cliente: cliente ? cliente.id_cliente : null,
            canal: canal,
            estado_pago: estadoPago,
            metodo_pago: estadoPago === 'Pagado' ? metodoPago : null,
            observaciones: notaVenta.value.trim(),
            items: carrito.map(l => {
                const calculo = calcularLinea(l);
                return {
                    id_variante: l.id_variante,
                    id_sucursal: l.id_sucursal,
                    cantidad: l.cantidad,
                    descuento_tipo: calculo.descuento > 0 ? l.descTipo : null,
                    descuento_valor: calculo.descuento > 0 ? calculo.valor : 0
                };
            })
        };

        // Copia de lo vendido para el comprobante
        const copiaVenta = {
            sucursal: nombreSucursal(),
            cliente: cliente,
            canal: canal,
            estado: estadoPago,
            metodo: venta.metodo_pago,
            nota: venta.observaciones,
            lineas: carrito.map(l => ({
                ...l,
                ...calcularLinea(l),
                porcentajeLinea: l.descTipo === 'porcentaje' ? calcularLinea(l).valor : null
            }))
        };

        registrando = true;
        confirmarVenta.disabled = true;
        vaciarCarrito.disabled = true;
        mostrarMensaje('Registrando venta…', 'cargando');

        try {

            const { ok, datos } = await pedir('/api/ventas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(venta)
            });

            if (!ok) {
                mostrarMensaje((datos && datos.mensaje) || 'Error al registrar la venta', 'error');
                return;
            }

            const texto =
                'Venta #' + datos.idVenta + ' registrada · ' + formatearDinero(datos.total);

            // Reiniciar para la siguiente venta (la sucursal se mantiene)
            carrito = [];
            elegirCliente(null);
            canal = 'Local';
            estadoPago = 'Pagado';
            metodoPago = null;
            marcarSegmentado(grupoCanal, canal);
            marcarSegmentado(grupoEstado, estadoPago);
            mostrarCampoMetodo();
            notaVenta.value = '';
            campoNota.hidden = true;
            abrirNota.hidden = false;
            cerrarProductoElegido();

            await cargarOpciones();
            mostrarSucursales();

            mensaje.className = 'vta-mensaje exito';
            mensaje.innerHTML =
                escaparHtml(texto) +
                ' <a href="historial.html">Ver en historial</a>';

            mostrarAvisoFlotante(texto);
            mostrarComprobante(copiaVenta, datos);

        } catch (error) {

            console.error('Error al registrar venta:', error);
            mostrarMensaje('Error al registrar la venta', 'error');

        } finally {

            registrando = false;
            mostrarCarrito();

        }
    });


    // =====================================
    // VENTANAS (nuevo cliente y comprobante)
    // =====================================

    let focoAnterior = null;

    function abrirModal(modal, enfocar) {
        focoAnterior = document.activeElement;
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        if (enfocar) enfocar.focus();
    }

    function cerrarModal(modal) {
        modal.hidden = true;
        document.body.style.overflow = '';
        if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    }

    [modalNuevoCliente, modalComprobante].forEach(modal => {
        modal.addEventListener('click', event => {
            if (event.target === modal || event.target.closest('[data-cerrar-modal]')) cerrarModal(modal);
        });
    });

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        if (!modalNuevoCliente.hidden) cerrarModal(modalNuevoCliente);
        else if (!modalComprobante.hidden) cerrarModal(modalComprobante);
    });


    // =====================================
    // NUEVO CLIENTE SIN SALIR DE LA VENTA
    // Usa POST /api/clientes (mismas validaciones que Clientes)
    // =====================================

    abrirNuevoCliente.addEventListener('click', () => {

        formNuevoCliente.reset();
        errorNuevoCliente.hidden = true;
        guardarNuevoCliente.disabled = false;

        // Si ya se escribió algo en el buscador, se aprovecha
        const escrito = buscarClienteVenta.value.trim();
        if (escrito) {
            if (/^[\d.\-kK\s]+$/.test(escrito)) $('nuevoClienteRut').value = escrito;
            else $('nuevoClienteNombre').value = escrito;
        }

        desplegableCliente.cerrar();
        abrirModal(modalNuevoCliente, $('nuevoClienteNombre'));
    });

    formNuevoCliente.addEventListener('submit', async event => {

        event.preventDefault();

        const datosCliente = {
            nombre: $('nuevoClienteNombre').value.trim(),
            rut: $('nuevoClienteRut').value.trim(),
            telefono: $('nuevoClienteTelefono').value.trim(),
            correo: $('nuevoClienteCorreo').value.trim(),
            comuna: $('nuevoClienteComuna').value.trim()
        };

        const mostrarError = texto => {
            errorNuevoCliente.textContent = texto;
            errorNuevoCliente.hidden = false;
        };

        if (datosCliente.nombre.length < 2) {
            mostrarError('Ingresa el nombre del cliente (mínimo 2 caracteres)');
            $('nuevoClienteNombre').focus();
            return;
        }

        guardarNuevoCliente.disabled = true;
        errorNuevoCliente.hidden = true;

        try {
            const { ok, datos } = await pedir('/api/clientes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosCliente)
            });

            if (!ok || !datos || !datos.cliente) {
                mostrarError((datos && datos.mensaje) || 'No se pudo guardar el cliente');
                return;
            }

            const nuevo = { ...datos.cliente, id_cliente: Number(datos.cliente.id_cliente) };
            clientes.push(nuevo);
            clientes.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

            cerrarModal(modalNuevoCliente);
            elegirCliente(nuevo);
            mostrarAvisoFlotante('Cliente ' + nuevo.nombre + ' agregado');

        } catch (error) {
            console.error('Error al crear cliente:', error);
            mostrarError('No se pudo conectar con el servidor');
        } finally {
            guardarNuevoCliente.disabled = false;
        }
    });


    // =====================================
    // COMPROBANTE (se puede imprimir)
    // =====================================

    function mostrarComprobante(venta, datos) {

        const fecha = new Date(datos.fecha || Date.now()).toLocaleString('es-CL', {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        const filas = venta.lineas.map(l =>
            '<tr>' +
                '<td><strong>' + escaparHtml(l.producto) + '</strong><span>' + escaparHtml(l.talla + ' · ' + l.color) + '</span></td>' +
                '<td class="vta-c-centro">' + l.cantidad + '</td>' +
                '<td class="vta-c-derecha">' + formatearDinero(l.precio) + '</td>' +
                '<td class="vta-c-derecha">' +
                    (l.descuento > 0
                        ? '<s>' + formatearDinero(l.bruto) + '</s>' + formatearDinero(l.neto) +
                          '<span>Desc.' + (l.porcentajeLinea ? ' ' + escaparHtml(l.porcentajeLinea) + '%' : '') + ' −' + formatearDinero(l.descuento) + '</span>'
                        : formatearDinero(l.bruto)) +
                '</td>' +
            '</tr>'
        ).join('');

        const estadoTexto =
            venta.estado === 'Pagado'
                ? 'Pagado · ' + (venta.metodo || '')
                : 'Pendiente de pago';

        comprobante.innerHTML =
            '<div class="vta-c-cabecera">' +
                '<div>' +
                    '<strong class="vta-c-marca">Bigcurvas</strong>' +
                    '<span>Moda plus size</span>' +
                '</div>' +
                '<div class="vta-c-numero">' +
                    '<span>Comprobante de venta</span>' +
                    '<strong id="tituloComprobante">#' + escaparHtml(datos.idVenta) + '</strong>' +
                '</div>' +
            '</div>' +

            '<dl class="vta-c-datos">' +
                '<div><dt>Fecha</dt><dd>' + escaparHtml(fecha) + '</dd></div>' +
                '<div><dt>Sucursal</dt><dd>' + escaparHtml(venta.sucursal) + ' · ' + escaparHtml(venta.canal) + '</dd></div>' +
                '<div><dt>Cliente</dt><dd>' +
                    (venta.cliente
                        ? escaparHtml(venta.cliente.nombre) + (venta.cliente.rut ? ' · ' + escaparHtml(venta.cliente.rut) : '')
                        : 'Sin cliente') +
                '</dd></div>' +
                '<div><dt>Pago</dt><dd class="' + (venta.estado === 'Pagado' ? '' : 'vta-c-pendiente') + '">' + escaparHtml(estadoTexto) + '</dd></div>' +
            '</dl>' +

            '<table class="vta-c-tabla">' +
                '<thead><tr><th>Producto</th><th class="vta-c-centro">Cant.</th><th class="vta-c-derecha">Precio</th><th class="vta-c-derecha">Subtotal</th></tr></thead>' +
                '<tbody>' + filas + '</tbody>' +
            '</table>' +

            '<div class="vta-c-montos">' +
                '<div class="vta-c-total"><span>Total</span><strong>' + formatearDinero(datos.total) + '</strong></div>' +
            '</div>' +

            (venta.nota
                ? '<p class="vta-c-nota"><strong>Nota:</strong> ' + escaparHtml(venta.nota) + '</p>'
                : '') +

            '<p class="vta-c-pie">¡Gracias por tu compra! · Documento interno, no válido como boleta.</p>';

        abrirModal(modalComprobante, nuevaVenta);
    }

    imprimirComprobante.addEventListener('click', () => {
        document.body.classList.add('vta-imprimiendo');
        window.print();
    });

    window.addEventListener('afterprint', () => {
        document.body.classList.remove('vta-imprimiendo');
    });

    nuevaVenta.addEventListener('click', () => {
        cerrarModal(modalComprobante);
        buscarProductoVenta.focus();
    });


    // =====================================
    // AVISO AL SALIR CON PRENDAS SIN CONFIRMAR
    // =====================================

    let salidaConfirmada = false;

    window.addEventListener('beforeunload', event => {
        if (!salidaConfirmada && carrito.length > 0) {
            event.preventDefault();
            event.returnValue = '';
        }
    });

    document.addEventListener('click', event => {
        const enlace = event.target.closest('a[href]');
        if (!enlace || carrito.length === 0 || enlace.target === '_blank') return;
        if (enlace.getAttribute('href').startsWith('#')) return;

        if (window.confirm('La venta tiene prendas sin confirmar. ¿Salir de todas formas?')) {
            salidaConfirmada = true;
        } else {
            event.preventDefault();
        }
    }, true);


    // =====================================
    // CARGA INICIAL
    // =====================================

    async function cargarOpciones() {
        const { ok, datos } = await pedir('/api/opciones-venta');
        opciones = ok && Array.isArray(datos)
            ? datos.map(o => ({ ...o, id_variante: Number(o.id_variante), id_sucursal: Number(o.id_sucursal) }))
            : [];
        if (!ok) console.error(datos && datos.mensaje);
    }

    async function cargarClientes() {
        const { ok, datos } = await pedir('/api/clientes/opciones');
        clientes = ok && Array.isArray(datos)
            ? datos.map(c => ({ ...c, id_cliente: Number(c.id_cliente) }))
            : [];
    }

    async function cargarSucursales() {
        const { ok, datos } = await pedir('/api/sucursales');
        sucursales = ok && Array.isArray(datos)
            ? datos.map(s => ({ ...s, id_sucursal: Number(s.id_sucursal) }))
            : [];
    }

    function sucursalInicial() {
        const guardada = Number(localStorage.getItem(CLAVE_SUCURSAL));
        if (sucursales.some(s => s.id_sucursal === guardada)) return guardada;

        // Si no hay una guardada: la tienda (no la bodega)
        const tienda = sucursales.find(s => !normalizar(s.nombre).includes('bodega'));
        if (tienda) return tienda.id_sucursal;

        // Si todas son bodegas: la que tenga más prendas en stock
        let mejor = null;
        let maximo = -1;
        sucursales.forEach(s => {
            const unidades = opciones
                .filter(o => o.id_sucursal === s.id_sucursal)
                .reduce((suma, o) => suma + Number(o.stock_actual), 0);
            if (unidades > maximo) { maximo = unidades; mejor = s.id_sucursal; }
        });
        return mejor;
    }

    async function iniciar() {

        marcarSegmentado(grupoCanal, canal);
        marcarSegmentado(grupoEstado, estadoPago);
        mostrarCampoMetodo();

        try {
            await Promise.all([cargarSucursales(), cargarOpciones(), cargarClientes()]);
        } catch (error) {
            console.error('Error al cargar la página de ventas:', error);
            mostrarMensaje('No se pudieron cargar los datos. Recarga la página.', 'error');
        }

        idSucursal = sucursalInicial();

        mostrarSucursales();
        mostrarCarrito();
        mostrarCalculo();
    }

    iniciar();

})();
