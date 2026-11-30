// =====================================================
// MARCO COMÚN BIGCURVAS
// Arma el sidebar oscuro, la barra superior y el banner
// en todas las páginas internas. Requiere js/marca.js.
// No cambia la lógica de cada página.
// =====================================================

(function () {

    const M = window.BCMarca;
    if (!M) return;

    const paginaActual =
        (location.pathname.split('/').pop() || 'dashboard.html').toLowerCase();

    const ICONO_POR_PAGINA = {
        'dashboard.html': 'inicio',
        'inventario.html': 'caja',
        'ventas.html': 'carro',
        'historial.html': 'historial',
        'productos.html': 'etiqueta',
        'clientes.html': 'clientes',
        'reportes.html': 'reportes',
        'usuarios.html': 'usuarios'
    };

    document.body.classList.add('bc-tema');


    // =====================================
    // SIDEBAR
    // =====================================

    const sidebar = document.querySelector('.sidebar');
    const nav = sidebar ? sidebar.querySelector('nav') : null;

    function decorarEnlace(enlace) {
        if (enlace.dataset.bcDecorado) return;
        enlace.dataset.bcDecorado = '1';

        const destino = (enlace.getAttribute('href') || '').toLowerCase();
        const texto = enlace.textContent.trim();

        enlace.innerHTML = M.icono(ICONO_POR_PAGINA[destino] || 'etiqueta') + '<span>' + texto + '</span>';
        enlace.title = texto;

        if (destino === paginaActual) {
            enlace.classList.add('bc-activo');
            enlace.setAttribute('aria-current', 'page');
        }
    }

    if (sidebar) {
        const titulo = sidebar.querySelector('h2');
        if (titulo) {
            const marca = document.createElement('a');
            marca.href = 'dashboard.html';
            marca.className = 'bc-marca';
            marca.setAttribute('aria-label', 'Ir al inicio');
            marca.innerHTML = M.logo('claro');
            titulo.replaceWith(marca);
        }

        if (nav) {
            nav.querySelectorAll('a').forEach(decorarEnlace);

            // sesion.js agrega "Usuarios" después de cargar
            new MutationObserver(() => {
                nav.querySelectorAll('a').forEach(decorarEnlace);
            }).observe(nav, { childList: true });
        }
    }


    // =====================================
    // ÍCONO JUNTO AL TÍTULO DE LA PÁGINA
    // =====================================

    const main = document.querySelector('main');
    const tituloPagina = main ? main.querySelector('h1') : null;

    if (tituloPagina && paginaActual !== 'dashboard.html') {
        const contenedor = document.createElement('span');
        contenedor.className = 'bc-titulo-icono';
        contenedor.innerHTML = M.icono(ICONO_POR_PAGINA[paginaActual] || 'etiqueta');
        tituloPagina.classList.add('bc-titulo');
        tituloPagina.prepend(contenedor);
    }


    // =====================================
    // BANNER (páginas con <div class="bc-banner">)
    // =====================================

    const TEXTOS_BANNER = {
        dashboard: {
            linea1: 'Moda plus size',
            linea2: 'para <em>mujeres reales</em>',
            lemas: ['Con estilo', 'Con seguridad', 'Siempre tú']
        },
        inventario: {
            linea1: 'Productos que',
            linea2: 'hacen <em>sentir bien</em>',
            lemas: ['Tallas reales', 'Estilo sin límites', 'Siempre contigo']
        },
        productos: {
            linea1: 'Moda plus size',
            linea2: 'para <em>mujeres reales</em>',
            lemas: ['Prendas', 'Estilo', 'Confianza', 'Todas las tallas']
        }
    };

    document.querySelectorAll('.bc-banner').forEach(banner => {
        const t = TEXTOS_BANNER[banner.dataset.variante] || TEXTOS_BANNER.dashboard;

        banner.innerHTML =
            '<div class="bc-banner-texto">' +
                '<p class="bc-banner-titulo">' + t.linea1 + '<br>' + t.linea2 + ' <span class="bc-banner-corazon">♡</span></p>' +
                '<p class="bc-banner-lemas">' + t.lemas.map(l => '<span>' + l + '</span>').join('<i>♡</i>') + '</p>' +
            '</div>' +
            '<div class="bc-banner-escena">' +
                M.escenaTienda('banner') +
                '<div class="bc-banner-tarjeta">Grandes tallas,<br>grandes historias <span>♡</span></div>' +
            '</div>';
        banner.setAttribute('aria-hidden', 'true');
    });


    // =====================================
    // BARRA SUPERIOR
    // =====================================

    if (!main) return;

    const barra = document.createElement('div');
    barra.className = 'bc-topbar';
    barra.innerHTML =
        '<div class="bc-buscador" role="search">' +
            M.icono('buscar') +
            '<input type="search" id="bcBuscadorGlobal" placeholder="Buscar productos, clientes o páginas..." autocomplete="off" aria-label="Buscar en Bigcurvas">' +
            '<kbd>Ctrl + K</kbd>' +
            '<div class="bc-resultados" id="bcResultados" hidden></div>' +
        '</div>' +
        '<div class="bc-topbar-derecha">' +
            '<a class="bc-campana" id="bcCampana" href="inventario.html?estado=Stock%20bajo" title="Variantes con stock bajo">' +
                M.icono('campana') +
                '<span class="bc-campana-numero" id="bcCampanaNumero" hidden>0</span>' +
            '</a>' +
            '<span class="bc-separador"></span>' +
            '<div class="bc-usuario-contenedor">' +
                '<button type="button" class="bc-usuario" id="bcUsuarioBoton" aria-haspopup="true" aria-expanded="false">' +
                    '<span class="bc-avatar" id="bcAvatar">·</span>' +
                    '<span class="bc-usuario-textos">' +
                        '<strong id="bcUsuarioNombre">Cargando…</strong>' +
                        '<small id="bcUsuarioRol"></small>' +
                    '</span>' +
                    M.icono('abajo', 'bc-icono bc-flecha') +
                '</button>' +
                '<div class="bc-menu-usuario" id="bcMenuUsuario" hidden>' +
                    '<p class="bc-menu-correo" id="bcUsuarioCorreo"></p>' +
                    '<button type="button" id="bcCerrarSesion">' + M.icono('salir') + 'Cerrar sesión</button>' +
                '</div>' +
            '</div>' +
        '</div>';

    main.prepend(barra);


    // ---- Usuario ----

    function iniciales(nombre) {
        return String(nombre || '')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(p => p.charAt(0).toUpperCase())
            .join('') || '·';
    }

    // Enlace "Usuarios" (solo administrador). sesion.js ve que ya
    // existe y no lo repite.
    function enlaceUsuarios(esAdmin) {
        if (!nav) return;
        const existente = document.getElementById('enlaceUsuarios');
        if (!esAdmin) {
            if (existente) existente.remove();
            return;
        }
        if (existente) return;
        const enlace = document.createElement('a');
        enlace.id = 'enlaceUsuarios';
        enlace.href = 'usuarios.html';
        enlace.textContent = 'Usuarios';
        nav.appendChild(enlace);
        decorarEnlace(enlace);
    }

    function mostrarUsuario(u) {
        enlaceUsuarios(u.rol === 'administrador');
        document.getElementById('bcUsuarioNombre').textContent = u.nombre || 'Usuario';
        document.getElementById('bcUsuarioRol').textContent =
            u.rol === 'administrador' ? 'Administrador' : 'Vendedora';
        document.getElementById('bcUsuarioCorreo').textContent = u.correo || '';
        document.getElementById('bcAvatar').textContent = iniciales(u.nombre);
    }

    // Datos del usuario guardados en la página anterior: se muestran
    // de inmediato y luego se confirman con el servidor.
    try {
        const guardado = JSON.parse(sessionStorage.getItem('bcUsuario') || 'null');
        if (guardado) mostrarUsuario(guardado);
    } catch (e) {}

    fetch('/api/auth/me', { credentials: 'include' })
        .then(r => (r.ok ? r.json() : null))
        .then(datos => {
            if (!datos || !datos.usuario) return;
            const u = datos.usuario;

            try {
                sessionStorage.setItem('bcUsuario', JSON.stringify({
                    nombre: u.nombre, rol: u.rol, correo: u.correo
                }));
            } catch (e) {}

            mostrarUsuario(u);
        })
        .catch(() => {});

    const botonUsuario = document.getElementById('bcUsuarioBoton');
    const menuUsuario = document.getElementById('bcMenuUsuario');

    botonUsuario.addEventListener('click', event => {
        event.stopPropagation();
        menuUsuario.hidden = !menuUsuario.hidden;
        botonUsuario.setAttribute('aria-expanded', String(!menuUsuario.hidden));
    });

    document.addEventListener('click', event => {
        if (!menuUsuario.hidden && !event.target.closest('.bc-usuario-contenedor')) {
            menuUsuario.hidden = true;
            botonUsuario.setAttribute('aria-expanded', 'false');
        }
    });

    document.getElementById('bcCerrarSesion').addEventListener('click', () => {
        if (typeof window.cerrarSesion === 'function') {
            window.cerrarSesion();
            return;
        }
        fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
            .finally(() => { window.location.href = 'index.html'; });
    });


    // ---- Campana: variantes con stock bajo (dato real del dashboard) ----

    fetch('/api/dashboard', { credentials: 'include' })
        .then(r => (r.ok ? r.json() : null))
        .then(datos => {
            const cantidad = datos ? Number(datos.stockBajo) || 0 : 0;
            const numero = document.getElementById('bcCampanaNumero');
            numero.textContent = cantidad > 9 ? '9+' : cantidad;
            numero.hidden = cantidad === 0;
            document.getElementById('bcCampana').title =
                cantidad === 0
                    ? 'Sin alertas de stock'
                    : cantidad + (cantidad === 1 ? ' variante' : ' variantes') + ' con stock bajo';
        })
        .catch(() => {});


    // ---- Buscador global ----

    const buscador = document.getElementById('bcBuscadorGlobal');
    const resultados = document.getElementById('bcResultados');
    let indice = null;
    let cargandoIndice = null;

    const PAGINAS = [
        ['Dashboard', 'dashboard.html'],
        ['Inventario', 'inventario.html'],
        ['Registrar venta', 'ventas.html'],
        ['Historial de ventas', 'historial.html'],
        ['Productos', 'productos.html'],
        ['Clientes', 'clientes.html'],
        ['Reportes', 'reportes.html']
    ];

    function cargarIndice() {
        if (indice) return Promise.resolve(indice);
        if (cargandoIndice) return cargandoIndice;

        cargandoIndice = Promise.all([
            fetch('/api/productos', { credentials: 'include' }).then(r => (r.ok ? r.json() : [])).catch(() => []),
            fetch('/api/clientes', { credentials: 'include' }).then(r => (r.ok ? r.json() : [])).catch(() => [])
        ]).then(([productos, clientes]) => {
            indice = {
                productos: Array.isArray(productos) ? productos : [],
                clientes: Array.isArray(clientes) ? clientes : []
            };
            return indice;
        });

        return cargandoIndice;
    }

    function normalizar(texto) {
        return String(texto || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '');
    }

    function crearResultado(tipo, texto, detalle, href) {
        const a = document.createElement('a');
        a.className = 'bc-resultado';
        a.href = href;
        const etiqueta = document.createElement('span');
        etiqueta.className = 'bc-resultado-tipo';
        etiqueta.textContent = tipo;
        const principal = document.createElement('strong');
        principal.textContent = texto;
        const secundario = document.createElement('small');
        secundario.textContent = detalle || '';
        a.append(etiqueta, principal, secundario);
        return a;
    }

    async function buscar() {
        const consulta = normalizar(buscador.value.trim());

        if (consulta.length < 2) {
            resultados.hidden = true;
            return;
        }

        const datos = await cargarIndice();
        resultados.innerHTML = '';

        const paginas = PAGINAS.filter(p => normalizar(p[0]).includes(consulta)).slice(0, 3);
        const productos = datos.productos.filter(p => normalizar(p.nombre).includes(consulta)).slice(0, 5);
        const clientes = datos.clientes.filter(c =>
            normalizar(c.nombre).includes(consulta) || normalizar(c.rut).includes(consulta)
        ).slice(0, 5);

        paginas.forEach(p => resultados.appendChild(crearResultado('Página', p[0], '', p[1])));
        productos.forEach(p => resultados.appendChild(
            crearResultado('Producto', p.nombre, p.categoria || '', 'productos.html?buscar=' + encodeURIComponent(p.nombre))
        ));
        clientes.forEach(c => resultados.appendChild(
            crearResultado('Cliente', c.nombre, c.rut || c.comuna || '', 'clientes.html?buscar=' + encodeURIComponent(c.nombre))
        ));

        if (!resultados.children.length) {
            const vacio = document.createElement('p');
            vacio.className = 'bc-sin-resultados';
            vacio.textContent = 'Sin resultados para "' + buscador.value.trim() + '"';
            resultados.appendChild(vacio);
        }

        resultados.hidden = false;
    }

    let temporizadorBusqueda = null;

    buscador.addEventListener('focus', cargarIndice);
    buscador.addEventListener('input', () => {
        clearTimeout(temporizadorBusqueda);
        temporizadorBusqueda = setTimeout(buscar, 150);
    });

    buscador.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            const primero = resultados.querySelector('.bc-resultado');
            if (primero) window.location.href = primero.href;
        } else if (event.key === 'Escape') {
            resultados.hidden = true;
            buscador.blur();
        }
    });

    document.addEventListener('click', event => {
        if (!event.target.closest('.bc-buscador')) resultados.hidden = true;
    });

    document.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            buscador.focus();
            buscador.select();
        }
    });


    // =====================================
    // FILTROS QUE LLEGAN POR LA DIRECCIÓN
    // (?buscar=... / ?estado=...)
    // =====================================

    const parametros = new URLSearchParams(location.search);
    const textoBuscado = parametros.get('buscar');
    const estadoBuscado = parametros.get('estado');

    if (textoBuscado || estadoBuscado) {
        let intentos = 0;

        const aplicar = () => {
            intentos++;

            const tabla = main.querySelector('tbody');
            const tablaLista = tabla && tabla.children.length > 0;

            if (!tablaLista && intentos < 40) {
                setTimeout(aplicar, 150);
                return;
            }

            if (textoBuscado) {
                const campo = document.getElementById('buscarProducto') ||
                    document.getElementById('buscarCliente') ||
                    document.getElementById('buscarInventario');
                if (campo) {
                    campo.value = textoBuscado;
                    campo.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }

            if (estadoBuscado) {
                const filtro = document.getElementById('filtroEstado');
                if (filtro && [...filtro.options].some(o => o.value === estadoBuscado)) {
                    filtro.value = estadoBuscado;
                    filtro.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }
        };

        setTimeout(aplicar, 200);
    }

})();

