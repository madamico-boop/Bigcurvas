const productoForm =
    document.getElementById('productoForm');

const tablaProductos =
    document.getElementById('tablaProductos');

const categoriaSelect =
    document.getElementById('categoriaProducto');

const mensajeProducto =
    document.getElementById('mensajeProducto');

const varianteForm =
    document.getElementById('varianteForm');

const productoVariante =
    document.getElementById('productoVariante');

const mensajeVariante =
    document.getElementById('mensajeVariante');

const editarProductoSection =
    document.getElementById('editarProductoSection');

const editarProductoForm =
    document.getElementById('editarProductoForm');

const editarCategoria =
    document.getElementById('editarCategoria');

const cancelarEdicion =
    document.getElementById('cancelarEdicion');

const mensajeEdicion =
    document.getElementById('mensajeEdicion');

const agregarProductoSection =
    document.getElementById(
        'agregarProductoSection'
    );

const agregarVarianteSection =
    document.getElementById(
        'agregarVarianteSection'
    );


const buscarProducto =
    document.getElementById('buscarProducto');

const filtroCategoriaProducto =
    document.getElementById('filtroCategoriaProducto');

const filtroEstadoProducto =
    document.getElementById('filtroEstadoProducto');

const limpiarFiltrosProductos =
    document.getElementById('limpiarFiltrosProductos');

const contadorProductos =
    document.getElementById('contadorProductos');

const variantesProductoSection =
    document.getElementById('variantesProductoSection');

const productoVariantesSeleccionado =
    document.getElementById('productoVariantesSeleccionado');

const tablaVariantesProducto =
    document.getElementById('tablaVariantesProducto');

const cerrarVariantesProducto =
    document.getElementById('cerrarVariantesProducto');

const editarVarianteSection =
    document.getElementById('editarVarianteSection');

const editarVarianteForm =
    document.getElementById('editarVarianteForm');

const editarVarianteProductoNombre =
    document.getElementById('editarVarianteProductoNombre');

const cancelarEdicionVariante =
    document.getElementById('cancelarEdicionVariante');

const mensajeEdicionVariante =
    document.getElementById('mensajeEdicionVariante');

let productoEditandoId = null;

let varianteEditandoId = null;

let productoVariantesActual = null;

let usuarioActual = null;

let productosCompletos = [];


// =====================================
// CARGAR USUARIO ACTUAL
// =====================================

async function cargarUsuario() {

    try {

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


        return true;


    } catch (error) {

        console.error(
            'Error al obtener usuario:',
            error
        );


        window.location.href =
            'index.html';


        return false;

    }

}


// =====================================
// SABER SI ES ADMINISTRADOR
// =====================================

function esAdministrador() {

    return (
        usuarioActual &&
        usuarioActual.rol ===
            'administrador'
    );

}


// =====================================
// APLICAR PERMISOS VISUALES
// =====================================

function aplicarPermisos() {

    if (esAdministrador()) {

        agregarProductoSection.hidden =
            false;

        agregarVarianteSection.hidden =
            false;

        return;

    }


    // ===============================
    // VENDEDORA
    // ===============================

    agregarProductoSection.hidden =
        true;

    agregarVarianteSection.hidden =
        true;

    editarProductoSection.hidden =
        true;

    editarVarianteSection.hidden =
        true;

}


// =====================================
// CARGAR CATEGORÍAS
// =====================================

async function cargarCategorias() {

    try {

        const respuesta =
            await fetch(
                '/api/categorias',
                {
                    credentials: 'include'
                }
            );


        if (respuesta.status === 401) {

            window.location.href =
                'index.html';

            return;

        }


        const categorias =
            await respuesta.json();


        if (!respuesta.ok) {

            console.error(
                categorias.mensaje
            );

            return;

        }


        categoriaSelect.innerHTML =
            '<option value="">Seleccione una categoría</option>';


        editarCategoria.innerHTML =
            '<option value="">Seleccione una categoría</option>';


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


                const opcionEditar =
                    document.createElement(
                        'option'
                    );


                opcionEditar.value =
                    categoria.id_categoria;


                opcionEditar.textContent =
                    categoria.nombre;


                editarCategoria
                    .appendChild(
                        opcionEditar
                    );

            }
        );


    } catch (error) {

        console.error(
            'Error al cargar categorías:',
            error
        );

    }

}


// =====================================
// CARGAR PRODUCTOS
// =====================================

function escaparHtml(valor) {

    return String(valor ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');

}


function cargarCategoriasFiltroProductos() {

    const valorActual =
        filtroCategoriaProducto.value;

    const categorias =
        [
            ...new Set(
                productosCompletos.map(
                    producto => producto.categoria
                )
            )
        ].sort();

    filtroCategoriaProducto.innerHTML =
        '<option value="">Todas las categorías</option>';

    categorias.forEach(categoria => {

        const opcion =
            document.createElement('option');

        opcion.value = categoria;
        opcion.textContent = categoria;

        filtroCategoriaProducto
            .appendChild(opcion);

    });

    if (categorias.includes(valorActual)) {

        filtroCategoriaProducto.value =
            valorActual;

    }

}


function aplicarFiltrosProductos() {

    const texto =
        textoBusqueda(
            buscarProducto.value
        );

    const categoria =
        filtroCategoriaProducto.value;

    const estado =
        filtroEstadoProducto.value;

    const filtrados =
        productosCompletos.filter(
            producto => {

                const coincideTexto =
                    !texto ||
                    textoBusqueda(producto.nombre)
                        .includes(texto);

                const coincideCategoria =
                    !categoria ||
                    producto.categoria ===
                        categoria;

                const coincideEstado =
                    !estado ||
                    (
                        estado === 'activo'
                            ? producto.activo
                            : !producto.activo
                    );

                return (
                    coincideTexto &&
                    coincideCategoria &&
                    coincideEstado
                );

            }
        );

    mostrarProductos(filtrados);

}


async function mostrarVariantesProducto(producto) {

    productoVariantesActual =
        producto;

    productoVariantesSeleccionado
        .textContent =
            producto.nombre;

    tablaVariantesProducto.innerHTML =
        '<tr><td colspan="6" class="sin-resultados">Cargando variantes...</td></tr>';

    variantesProductoSection.hidden =
        false;

    variantesProductoSection
        .scrollIntoView({
            behavior: 'smooth'
        });

    try {

        const respuesta =
            await fetch(
                '/api/productos/' +
                producto.id_producto +
                '/variantes',
                {
                    credentials: 'include'
                }
            );

        if (respuesta.status === 401) {

            window.location.href =
                'index.html';

            return;

        }

        const variantes =
            await respuesta.json();

        if (!respuesta.ok) {

            tablaVariantesProducto.innerHTML =
                '<tr><td colspan="6" class="sin-resultados">' +
                escaparHtml(
                    variantes.mensaje ||
                    'Error al cargar variantes'
                ) +
                '</td></tr>';

            return;

        }

        if (variantes.length === 0) {

            tablaVariantesProducto.innerHTML =
                '<tr><td colspan="6" class="sin-resultados">Este producto todavía no tiene variantes registradas.</td></tr>';

            return;

        }

        tablaVariantesProducto.innerHTML =
            '';

        variantes.forEach(variante => {

            const fila =
                document.createElement('tr');

            const accion =
                esAdministrador()
                    ? (
                        '<button type="button" class="boton-editar-variante">' +
                            'Editar' +
                        '</button>'
                    )
                    : '-';

            fila.innerHTML =
                '<td>' +
                    escaparHtml(variante.color) +
                '</td>' +
                '<td>' +
                    escaparHtml(variante.talla) +
                '</td>' +
                '<td>' +
                    escaparHtml(variante.sku || '-') +
                '</td>' +
                '<td>' +
                    escaparHtml(variante.stock_rancagua) +
                '</td>' +
                '<td>' +
                    escaparHtml(variante.stock_bodega) +
                '</td>' +
                '<td>' +
                    accion +
                '</td>';

            tablaVariantesProducto
                .appendChild(fila);

            if (
                esAdministrador()
            ) {

                fila.querySelector(
                    '.boton-editar-variante'
                ).addEventListener(
                    'click',
                    () =>
                        abrirEdicionVariante(
                            variante,
                            producto
                        )
                );

            }

        });

    } catch (error) {

        console.error(
            'Error al cargar variantes:',
            error
        );

        tablaVariantesProducto.innerHTML =
            '<tr><td colspan="6" class="sin-resultados">Error al cargar variantes.</td></tr>';

    }

}


function abrirEdicionVariante(
    variante,
    producto
) {

    if (!esAdministrador()) {

        return;

    }

    varianteEditandoId =
        variante.id_variante;

    editarVarianteProductoNombre
        .textContent =
            producto.nombre;

    document
        .getElementById(
            'editarColorVariante'
        )
        .value =
            variante.color ||
            '';

    document
        .getElementById(
            'editarTallaVariante'
        )
        .value =
            variante.talla ||
            '';

    document
        .getElementById(
            'editarSkuVariante'
        )
        .value =
            variante.sku ||
            '';

    document
        .getElementById(
            'editarStockRancagua'
        )
        .value =
            variante.stock_rancagua;

    document
        .getElementById(
            'editarMinimoRancagua'
        )
        .value =
            variante.minimo_rancagua ??
            '';

    document
        .getElementById(
            'editarStockBodega'
        )
        .value =
            variante.stock_bodega;

    document
        .getElementById(
            'editarMinimoBodega'
        )
        .value =
            variante.minimo_bodega ??
            '';

    mensajeEdicionVariante
        .textContent =
            '';

    editarVarianteSection.hidden =
        false;

    editarVarianteSection
        .scrollIntoView({
            behavior:
                'smooth',
            block:
                'start'
        });

}


function mostrarProductos(productos) {

    tablaProductos.innerHTML =
        '';

    contadorProductos.textContent =
        'Mostrando ' +
        productos.length +
        ' de ' +
        productosCompletos.length +
        ' productos';

    if (productos.length === 0) {

        tablaProductos.innerHTML =
            '<tr><td colspan="6" class="sin-resultados">No hay productos que coincidan con los filtros seleccionados.</td></tr>';

        return;

    }

    const admin =
        esAdministrador();

    productos.forEach(producto => {

        const fila =
            document.createElement('tr');

        const precio =
            Number(producto.precio)
                .toLocaleString('es-CL');

        const estadoTexto =
            producto.activo
                ? 'Activo'
                : 'Inactivo';

        const estadoClase =
            producto.activo
                ? 'estado-producto-activo'
                : 'estado-producto-inactivo';

        let acciones = '-';

        if (admin) {

            acciones =
                '<button type="button" class="boton-editar">Editar</button>' +
                '<button type="button" class="boton-estado">' +
                    (
                        producto.activo
                            ? 'Desactivar'
                            : 'Reactivar'
                    ) +
                '</button>';

        }

        // Foto + nombre. El administrador puede tocar la foto para cambiarla.
        const foto =
            htmlFotoProducto(
                producto.id_producto,
                producto.imagen_version,
                producto.nombre,
                admin ? 'bc-foto-subir' : ''
            );

        fila.innerHTML =
            '<td>' +
                '<span class="bc-con-foto">' +
                    (
                        admin
                            ? '<button type="button" class="pro-foto-boton" title="' +
                                (producto.imagen_version ? 'Cambiar foto' : 'Agregar foto') +
                              '">' + foto + '</button>'
                            : foto
                    ) +
                    '<span>' + escaparHtml(producto.nombre) + '</span>' +
                '</span>' +
            '</td>' +
            '<td>' +
                escaparHtml(producto.categoria) +
            '</td>' +
            '<td>$' +
                precio +
            '</td>' +
            '<td><span class="estado-producto ' +
                estadoClase +
                '">' +
                estadoTexto +
            '</span></td>' +
            '<td><button type="button" class="boton-variantes">Ver variantes</button></td>' +
            '<td>' +
                acciones +
            '</td>';

        tablaProductos
            .appendChild(fila);

        const botonVariantes =
            fila.querySelector(
                '.boton-variantes'
            );

        botonVariantes.addEventListener(
            'click',
            () =>
                mostrarVariantesProducto(
                    producto
                )
        );

        if (!admin) {

            return;

        }

        const botonEditar =
            fila.querySelector(
                '.boton-editar'
            );

        const botonEstado =
            fila.querySelector(
                '.boton-estado'
            );

        botonEditar.addEventListener(
            'click',
            () => {

                productoEditandoId =
                    producto.id_producto;

                document
                    .getElementById(
                        'editarNombre'
                    )
                    .value =
                        producto.nombre;

                document
                    .getElementById(
                        'editarDescripcion'
                    )
                    .value =
                        producto.descripcion ||
                        '';

                editarCategoria.value =
                    producto.id_categoria;

                document
                    .getElementById(
                        'editarPrecio'
                    )
                    .value =
                        producto.precio;

                editarProductoSection.hidden =
                    false;

                mostrarFotoEdicion(
                    producto
                );

                mensajeEdicion.textContent =
                    '';

                editarProductoSection
                    .scrollIntoView({
                        behavior: 'smooth'
                    });

            }
        );

        const botonFoto =
            fila.querySelector(
                '.pro-foto-boton'
            );

        if (botonFoto) {

            botonFoto.addEventListener(
                'click',
                () => botonEditar.click()
            );

        }

        botonEstado.addEventListener(
            'click',
            async () => {

                const nuevoEstado =
                    !producto.activo;

                const confirmar =
                    confirm(
                        nuevoEstado
                            ? '¿Reactivar ' +
                                producto.nombre +
                                '?'
                            : '¿Desactivar ' +
                                producto.nombre +
                                '?'
                    );

                if (!confirmar) {

                    return;

                }

                try {

                    const respuestaEstado =
                        await fetch(
                            '/api/productos/' +
                            producto.id_producto +
                            '/estado',
                            {
                                method: 'PATCH',
                                credentials: 'include',
                                headers: {
                                    'Content-Type':
                                        'application/json'
                                },
                                body:
                                    JSON.stringify({
                                        activo:
                                            nuevoEstado
                                    })
                            }
                        );

                    const resultado =
                        await respuestaEstado
                            .json();

                    mensajeProducto
                        .textContent =
                            resultado.mensaje;

                    if (respuestaEstado.ok) {

                        await cargarProductos();

                    }

                } catch (error) {

                    console.error(
                        'Error al cambiar estado:',
                        error
                    );

                }

            }
        );

    });

}


async function cargarProductos() {

    try {

        const respuesta =
            await fetch(
                '/api/productos',
                {
                    credentials: 'include'
                }
            );

        if (respuesta.status === 401) {

            window.location.href =
                'index.html';

            return;

        }

        const productos =
            await respuesta.json();

        if (!respuesta.ok) {

            console.error(
                productos.mensaje
            );

            return;

        }

        productosCompletos =
            productos;

        productoVariante.innerHTML =
            '<option value="">Seleccione un producto</option>';

        if (esAdministrador()) {

            productosCompletos
                .filter(
                    producto =>
                        producto.activo
                )
                .forEach(producto => {

                    const opcion =
                        document.createElement(
                            'option'
                        );

                    opcion.value =
                        producto.id_producto;

                    opcion.textContent =
                        producto.nombre;

                    productoVariante
                        .appendChild(
                            opcion
                        );

                });

        }

        cargarCategoriasFiltroProductos();
        aplicarFiltrosProductos();

    } catch (error) {

        console.error(
            'Error al cargar productos:',
            error
        );

    }

}


buscarProducto.addEventListener(
    'input',
    aplicarFiltrosProductos
);

filtroCategoriaProducto.addEventListener(
    'change',
    aplicarFiltrosProductos
);

filtroEstadoProducto.addEventListener(
    'change',
    aplicarFiltrosProductos
);

limpiarFiltrosProductos.addEventListener(
    'click',
    () => {

        buscarProducto.value = '';
        filtroCategoriaProducto.value = '';
        filtroEstadoProducto.value = '';

        aplicarFiltrosProductos();

    }
);

cerrarVariantesProducto.addEventListener(
    'click',
    () => {

        variantesProductoSection.hidden =
            true;

        tablaVariantesProducto.innerHTML =
            '';

        productoVariantesSeleccionado
            .textContent = '';

        productoVariantesActual =
            null;

    }
);

// =====================================
// EDITAR VARIANTE
// =====================================

editarVarianteForm.addEventListener(
    'submit',
    async event => {

        event.preventDefault();

        if (
            !esAdministrador() ||
            !varianteEditandoId
        ) {

            return;

        }

        const datos = {
            color:
                document
                    .getElementById(
                        'editarColorVariante'
                    )
                    .value
                    .trim(),

            talla:
                document
                    .getElementById(
                        'editarTallaVariante'
                    )
                    .value
                    .trim(),

            sku:
                document
                    .getElementById(
                        'editarSkuVariante'
                    )
                    .value
                    .trim(),

            stock_rancagua:
                Number(
                    document
                        .getElementById(
                            'editarStockRancagua'
                        )
                        .value
                ),

            minimo_rancagua:
                document
                    .getElementById(
                        'editarMinimoRancagua'
                    )
                    .value,

            stock_bodega:
                Number(
                    document
                        .getElementById(
                            'editarStockBodega'
                        )
                        .value
                ),

            minimo_bodega:
                document
                    .getElementById(
                        'editarMinimoBodega'
                    )
                    .value
        };

        if (
            !datos.color ||
            !datos.talla
        ) {

            mensajeEdicionVariante
                .textContent =
                    'Color y talla son obligatorios.';

            return;

        }

        try {

            const respuesta =
                await fetch(
                    '/api/variantes/' +
                    varianteEditandoId,
                    {
                        method:
                            'PUT',
                        credentials:
                            'include',
                        headers: {
                            'Content-Type':
                                'application/json'
                        },
                        body:
                            JSON.stringify(
                                datos
                            )
                    }
                );

            const resultado =
                await respuesta.json();

            mensajeEdicionVariante
                .textContent =
                    resultado.mensaje;

            if (
                respuesta.ok
            ) {

                varianteEditandoId =
                    null;

                editarVarianteForm
                    .reset();

                editarVarianteSection.hidden =
                    true;

                if (
                    productoVariantesActual
                ) {

                    await mostrarVariantesProducto(
                        productoVariantesActual
                    );

                }

            }

        } catch (error) {

            console.error(
                'Error al editar variante:',
                error
            );

            mensajeEdicionVariante
                .textContent =
                    'Error al editar variante.';

        }

    }
);


cancelarEdicionVariante.addEventListener(
    'click',
    () => {

        varianteEditandoId =
            null;

        editarVarianteForm
            .reset();

        editarVarianteSection.hidden =
            true;

        mensajeEdicionVariante
            .textContent =
                '';

    }
);


// =====================================
// AGREGAR PRODUCTO
// =====================================

productoForm.addEventListener(
    'submit',
    async event => {

        event.preventDefault();


        if (!esAdministrador()) {

            mensajeProducto
                .textContent =
                    'No tiene permisos para agregar productos';

            return;

        }


        const producto = {

            nombre:
                document
                    .getElementById(
                        'nombreProducto'
                    )
                    .value
                    .trim(),

            descripcion:
                document
                    .getElementById(
                        'descripcionProducto'
                    )
                    .value
                    .trim(),

            id_categoria:
                Number(
                    categoriaSelect.value
                ),

            precio:
                Number(
                    document
                        .getElementById(
                            'precioProducto'
                        )
                        .value
                )

        };


        try {

            const respuesta =
                await fetch(
                    '/api/productos',
                    {

                        method:
                            'POST',

                        credentials:
                            'include',

                        headers: {

                            'Content-Type':
                                'application/json'

                        },

                        body:
                            JSON.stringify(
                                producto
                            )

                    }
                );


            const resultado =
                await respuesta.json();


            mensajeProducto
                .textContent =
                    resultado.mensaje;


            if (respuesta.ok) {

                // Si se eligió una foto, se sube al producto recién creado
                if (fotoNuevoPendiente && resultado.producto) {

                    const subida =
                        await subirFotoProducto(
                            resultado.producto.id_producto,
                            fotoNuevoPendiente
                        );

                    if (!subida.ok) {

                        mensajeProducto.textContent =
                            resultado.mensaje +
                            ', pero la foto no se pudo guardar: ' +
                            subida.mensaje;

                    }

                }

                productoForm.reset();

                limpiarFotoNuevo();

                await cargarProductos();

            }


        } catch (error) {

            console.error(
                'Error al agregar producto:',
                error
            );

        }

    }
);


// =====================================
// AGREGAR VARIANTE
// =====================================

varianteForm.addEventListener(
    'submit',
    async event => {

        event.preventDefault();


        if (!esAdministrador()) {

            mensajeVariante
                .textContent =
                    'No tiene permisos para agregar variantes';

            return;

        }


        const variante = {

            id_producto:
                Number(
                    productoVariante.value
                ),

            color:
                document
                    .getElementById(
                        'colorVariante'
                    )
                    .value
                    .trim(),

            talla:
                document
                    .getElementById(
                        'tallaVariante'
                    )
                    .value
                    .trim(),

            sku:
                document
                    .getElementById(
                        'skuVariante'
                    )
                    .value
                    .trim(),

            stock_rancagua:
                Number(
                    document
                        .getElementById(
                            'stockRancagua'
                        )
                        .value
                ),

            minimo_rancagua:
                document
                    .getElementById(
                        'minimoRancagua'
                    )
                    .value,

            stock_bodega:
                Number(
                    document
                        .getElementById(
                            'stockBodega'
                        )
                        .value
                ),

            minimo_bodega:
                document
                    .getElementById(
                        'minimoBodega'
                    )
                    .value

        };


        try {

            const respuesta =
                await fetch(
                    '/api/variantes',
                    {

                        method:
                            'POST',

                        credentials:
                            'include',

                        headers: {

                            'Content-Type':
                                'application/json'

                        },

                        body:
                            JSON.stringify(
                                variante
                            )

                    }
                );


            const resultado =
                await respuesta.json();


            mensajeVariante
                .textContent =
                    resultado.mensaje;


            if (respuesta.ok) {

                varianteForm.reset();


                document
                    .getElementById(
                        'stockRancagua'
                    )
                    .value = 0;


                document
                    .getElementById(
                        'stockBodega'
                    )
                    .value = 0;


                await cargarProductos();

            }


        } catch (error) {

            console.error(
                'Error al agregar variante:',
                error
            );

        }

    }
);


// =====================================
// GUARDAR EDICIÓN DE PRODUCTO
// =====================================

editarProductoForm.addEventListener(
    'submit',
    async event => {

        event.preventDefault();


        if (!esAdministrador()) {

            mensajeEdicion
                .textContent =
                    'No tiene permisos para editar productos';

            return;

        }


        if (!productoEditandoId) {

            return;

        }


        const producto = {

            nombre:
                document
                    .getElementById(
                        'editarNombre'
                    )
                    .value
                    .trim(),

            descripcion:
                document
                    .getElementById(
                        'editarDescripcion'
                    )
                    .value
                    .trim(),

            id_categoria:
                Number(
                    editarCategoria.value
                ),

            precio:
                Number(
                    document
                        .getElementById(
                            'editarPrecio'
                        )
                        .value
                )

        };


        try {

            const respuesta =
                await fetch(
                    `/api/productos/${productoEditandoId}`,
                    {

                        method:
                            'PUT',

                        credentials:
                            'include',

                        headers: {

                            'Content-Type':
                                'application/json'

                        },

                        body:
                            JSON.stringify(
                                producto
                            )

                    }
                );


            const resultado =
                await respuesta.json();


            mensajeEdicion
                .textContent =
                    resultado.mensaje;


            if (respuesta.ok) {

                await cargarProductos();


                productoEditandoId =
                    null;


                editarProductoSection
                    .hidden =
                        true;


                editarProductoForm
                    .reset();

            }


        } catch (error) {

            console.error(
                'Error al editar producto:',
                error
            );

        }

    }
);


// =====================================
// CANCELAR EDICIÓN
// =====================================

cancelarEdicion.addEventListener(
    'click',
    () => {

        productoEditandoId =
            null;


        editarProductoSection
            .hidden =
                true;


        editarProductoForm
            .reset();


        mensajeEdicion
            .textContent =
                '';

    }
);


// =====================================
// INICIAR PÁGINA
// =====================================

async function iniciar() {

    editarProductoSection.hidden =
        true;

    editarVarianteSection.hidden =
        true;


    const autenticado =
        await cargarUsuario();


    if (!autenticado) {

        return;

    }


    aplicarPermisos();


    await cargarCategorias();

    await cargarProductos();

}


iniciar();

// =====================================
// FOTOS DE PRODUCTOS
// El navegador achica la foto (máx. 800 px) y la comprime
// antes de enviarla, para que pese poco en la base de datos.
// =====================================

const LADO_MAXIMO_FOTO = 800;

const fotoNuevoVista = document.getElementById('fotoNuevoVista');
const fotoNuevoArchivo = document.getElementById('fotoNuevoArchivo');
const fotoNuevoElegir = document.getElementById('fotoNuevoElegir');
const fotoNuevoQuitar = document.getElementById('fotoNuevoQuitar');
const fotoNuevoMensaje = document.getElementById('fotoNuevoMensaje');

const fotoEditarVista = document.getElementById('fotoEditarVista');
const fotoEditarArchivo = document.getElementById('fotoEditarArchivo');
const fotoEditarElegir = document.getElementById('fotoEditarElegir');
const fotoEditarQuitar = document.getElementById('fotoEditarQuitar');
const fotoEditarMensaje = document.getElementById('fotoEditarMensaje');

// Foto elegida en "Nuevo producto" (se sube después de crearlo)
let fotoNuevoPendiente = null;

// Producto abierto en "Editar producto"
let productoFotoActual = null;


function canvasABlob(canvas, tipo, calidad) {
    return new Promise(resolve => canvas.toBlob(resolve, tipo, calidad));
}

function blobADataUrl(blob) {
    return new Promise((resolve, reject) => {
        const lector = new FileReader();
        lector.onload = () => resolve(lector.result);
        lector.onerror = () => reject(lector.error);
        lector.readAsDataURL(blob);
    });
}

// Devuelve la foto lista para enviar (data URL WebP o JPEG)
async function prepararFoto(archivo) {

    if (!archivo || !archivo.type.startsWith('image/') || archivo.type === 'image/svg+xml') {
        throw new Error('Elige un archivo de imagen (JPG, PNG o WebP)');
    }

    if (archivo.size > 20 * 1024 * 1024) {
        throw new Error('La foto pesa más de 20 MB');
    }

    let imagen;

    try {
        imagen = await createImageBitmap(archivo);
    } catch (error) {
        throw new Error('No se pudo leer la foto. Prueba con una en formato JPG o PNG');
    }

    const escala = Math.min(1, LADO_MAXIMO_FOTO / Math.max(imagen.width, imagen.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(imagen.width * escala));
    canvas.height = Math.max(1, Math.round(imagen.height * escala));

    const contexto = canvas.getContext('2d');
    // Fondo blanco por si la imagen tiene transparencia (PNG)
    contexto.fillStyle = '#ffffff';
    contexto.fillRect(0, 0, canvas.width, canvas.height);
    contexto.drawImage(imagen, 0, 0, canvas.width, canvas.height);
    imagen.close();

    let blob = await canvasABlob(canvas, 'image/webp', 0.85);

    // Navegadores sin WebP: se usa JPEG
    if (!blob || blob.type !== 'image/webp') {
        blob = await canvasABlob(canvas, 'image/jpeg', 0.85);
    }

    // Por si quedó muy pesada, se baja la calidad
    if (blob.size > 1.5 * 1024 * 1024) {
        blob = await canvasABlob(canvas, 'image/jpeg', 0.7);
    }

    return blobADataUrl(blob);

}


async function subirFotoProducto(idProducto, dataUrl) {

    try {

        const respuesta = await fetch('/api/productos/' + idProducto + '/imagen', {
            method: 'PUT',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imagen: dataUrl })
        });

        const datos = await respuesta.json().catch(() => ({}));

        return {
            ok: respuesta.ok,
            mensaje: datos.mensaje || (respuesta.ok ? 'Foto guardada' : 'No se pudo guardar la foto'),
            version: datos.imagen_version
        };

    } catch (error) {

        console.error('Error al subir foto:', error);
        return { ok: false, mensaje: 'No se pudo conectar con el servidor' };

    }

}


function vistaPreviaHtml(src, nombre) {
    return src
        ? '<img class="bc-foto" src="' + escaparHtml(src) + '" alt="">'
        : htmlFotoProducto(null, null, nombre || '', 'bc-foto-subir');
}


// ---------- Nuevo producto ----------

function limpiarFotoNuevo() {
    fotoNuevoPendiente = null;
    fotoNuevoArchivo.value = '';
    fotoNuevoVista.innerHTML = vistaPreviaHtml(null, '+');
    fotoNuevoQuitar.hidden = true;
    fotoNuevoElegir.textContent = 'Elegir foto';
    fotoNuevoMensaje.textContent = '';
}

fotoNuevoElegir.addEventListener('click', () => fotoNuevoArchivo.click());

fotoNuevoArchivo.addEventListener('change', async () => {

    const archivo = fotoNuevoArchivo.files[0];
    if (!archivo) return;

    fotoNuevoMensaje.textContent = 'Preparando foto…';

    try {
        fotoNuevoPendiente = await prepararFoto(archivo);
        fotoNuevoVista.innerHTML = vistaPreviaHtml(fotoNuevoPendiente);
        fotoNuevoQuitar.hidden = false;
        fotoNuevoElegir.textContent = 'Cambiar foto';
        fotoNuevoMensaje.textContent = 'Se guardará al agregar el producto.';
    } catch (error) {
        limpiarFotoNuevo();
        fotoNuevoMensaje.textContent = error.message;
    }

});

fotoNuevoQuitar.addEventListener('click', limpiarFotoNuevo);


// ---------- Editar producto ----------

function mostrarFotoEdicion(producto) {

    productoFotoActual = producto;
    fotoEditarArchivo.value = '';
    fotoEditarMensaje.textContent = '';

    const tieneFoto = !!producto.imagen_version;

    fotoEditarVista.innerHTML =
        htmlFotoProducto(producto.id_producto, producto.imagen_version, producto.nombre, 'bc-foto-subir');

    fotoEditarQuitar.hidden = !tieneFoto;
    fotoEditarElegir.textContent = tieneFoto ? 'Cambiar foto' : 'Subir foto';

}

// Actualiza la foto en la lista sin recargar toda la página
function actualizarVersionFoto(idProducto, version) {

    const producto = productosCompletos.find(p => p.id_producto === idProducto);
    if (producto) producto.imagen_version = version || null;

    if (productoFotoActual && productoFotoActual.id_producto === idProducto) {
        productoFotoActual.imagen_version = version || null;
        mostrarFotoEdicion(productoFotoActual);
    }

    aplicarFiltrosProductos();

}

fotoEditarElegir.addEventListener('click', () => fotoEditarArchivo.click());

fotoEditarArchivo.addEventListener('change', async () => {

    const archivo = fotoEditarArchivo.files[0];
    if (!archivo || !productoFotoActual) return;

    const producto = productoFotoActual;

    fotoEditarElegir.disabled = true;
    fotoEditarMensaje.textContent = 'Subiendo foto…';

    try {

        const dataUrl = await prepararFoto(archivo);
        fotoEditarVista.innerHTML = vistaPreviaHtml(dataUrl);

        const resultado = await subirFotoProducto(producto.id_producto, dataUrl);

        if (!resultado.ok) {
            mostrarFotoEdicion(producto);
            fotoEditarMensaje.textContent = resultado.mensaje;
            return;
        }

        actualizarVersionFoto(producto.id_producto, resultado.version);
        fotoEditarMensaje.textContent = 'Foto guardada ✓';

    } catch (error) {

        mostrarFotoEdicion(producto);
        fotoEditarMensaje.textContent = error.message;

    } finally {

        fotoEditarElegir.disabled = false;
        fotoEditarArchivo.value = '';

    }

});

fotoEditarQuitar.addEventListener('click', async () => {

    const producto = productoFotoActual;
    if (!producto) return;

    if (!confirm('¿Quitar la foto de ' + producto.nombre + '?')) return;

    fotoEditarQuitar.disabled = true;

    try {

        const respuesta = await fetch('/api/productos/' + producto.id_producto + '/imagen', {
            method: 'DELETE',
            credentials: 'include'
        });

        const datos = await respuesta.json().catch(() => ({}));

        if (!respuesta.ok) {
            fotoEditarMensaje.textContent = datos.mensaje || 'No se pudo quitar la foto';
            return;
        }

        actualizarVersionFoto(producto.id_producto, null);
        fotoEditarMensaje.textContent = 'Foto eliminada';

    } catch (error) {

        console.error('Error al quitar foto:', error);
        fotoEditarMensaje.textContent = 'No se pudo conectar con el servidor';

    } finally {

        fotoEditarQuitar.disabled = false;

    }

});

limpiarFotoNuevo();
