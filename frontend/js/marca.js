// =====================================================
// MARCA BIGCURVAS
// Logo, ilustraciones e íconos dibujados con SVG.
// No usa imágenes externas: todo se genera con código.
// =====================================================

(function () {

    // =====================================
    // ÍCONOS (trazos de 24x24)
    // =====================================

    const ICONOS = {
        inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
        caja: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
        carro: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1.5 1.5 0 0 0 1.5 1.1h8.6a1.5 1.5 0 0 0 1.5-1.1L21 7H6"/>',
        historial: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>',
        etiqueta: '<path d="M20.6 13.4 12 22l-9-9V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
        clientes: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        reportes: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
        usuarios: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/><path d="M12 12v0"/>',
        campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
        buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
        salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
        abajo: '<path d="m6 9 6 6 6-6"/>',
        corazon: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
        escudo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
        corona: '<path d="m2 17 2-11 5 5 3-7 3 7 5-5 2 11z"/><path d="M4 21h16"/>',
        candado: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        correo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'
    };

    function icono(nombre, clase) {
        return '<svg class="' + (clase || 'bc-icono') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
            'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            (ICONOS[nombre] || '') + '</svg>';
    }


    // =====================================
    // LOGO "BC Big Curvas"
    // variante: 'claro' (fondo oscuro) u 'oscuro' (fondo claro)
    // =====================================

    let contadorIds = 0;

    function logo(variante) {
        const id = 'bcLogoDegradado' + (++contadorIds);
        const colorScript = variante === 'claro' ? '#ffffff' : '#2a2226';
        const colorTexto = variante === 'claro' ? '#f1e6ea' : '#2a2226';
        const colorContorno = variante === 'claro' ? '#1c1a1c' : '#ffffff';

        return '' +
            '<svg class="bc-logo" viewBox="0 0 240 120" role="img" aria-label="Big Curvas, moda plus size">' +
                '<defs>' +
                    '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
                        '<stop offset="0" stop-color="#fbd3dd"/>' +
                        '<stop offset="1" stop-color="#f19ab0"/>' +
                    '</linearGradient>' +
                '</defs>' +
                '<text x="120" y="88" text-anchor="middle" font-family="\'Playfair Display\', Georgia, serif" ' +
                    'font-weight="700" font-size="100" letter-spacing="-8" fill="url(#' + id + ')">BC</text>' +
                '<text x="122" y="66" text-anchor="middle" font-family="\'Great Vibes\', \'Brush Script MT\', cursive" ' +
                    'font-size="33" fill="' + colorScript + '" stroke="' + colorContorno + '" stroke-width="5" paint-order="stroke" stroke-linejoin="round">Big Curvas</text>' +
                
                '<text x="120" y="112" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" ' +
                    'font-size="10" font-weight="700" letter-spacing="6" fill="' + colorTexto + '">MODA PLUS SIZE</text>' +
            '</svg>';
    }


    // =====================================
    // PRENDA COLGADA (para el perchero)
    // =====================================

    function prenda(x, yRiel, color, tipo, alto) {
        const gancho =
            '<path d="M' + x + ' ' + (yRiel - 2) + ' q0 -6 4 -6" fill="none" stroke="#c9a86a" stroke-width="1.4"/>' +
            '<path d="M' + (x - 11) + ' ' + (yRiel + 8) + ' L' + x + ' ' + (yRiel + 1) + ' L' + (x + 11) + ' ' + (yRiel + 8) + '" fill="none" stroke="#c9a86a" stroke-width="1.4"/>';

        const y = yRiel + 7;
        const borde = color === '#ffffff' || color === '#fff7f9' ? ' stroke="#ead7dd" stroke-width="1"' : '';
        let forma;

        if (tipo === 'vestido') {
            forma = '<path d="M' + (x - 9) + ' ' + y + ' L' + (x + 9) + ' ' + y + ' L' + (x + 7) + ' ' + (y + 18) +
                ' L' + (x + 17) + ' ' + (y + alto) + ' L' + (x - 17) + ' ' + (y + alto) + ' L' + (x - 7) + ' ' + (y + 18) + ' Z" fill="' + color + '"' + borde + '/>';
        } else if (tipo === 'pantalon') {
            forma = '<path d="M' + (x - 12) + ' ' + y + ' h24 l2 ' + alto + ' h-10 l-4 ' + (-alto + 16) + ' l-4 ' + (alto - 16) + ' h-10 z" fill="' + color + '"' + borde + '/>';
        } else {
            forma = '<path d="M' + (x - 10) + ' ' + y + ' L' + (x + 10) + ' ' + y + ' L' + (x + 20) + ' ' + (y + 10) +
                ' L' + (x + 15) + ' ' + (y + 16) + ' L' + (x + 13) + ' ' + (y + 13) + ' L' + (x + 13) + ' ' + (y + alto) +
                ' L' + (x - 13) + ' ' + (y + alto) + ' L' + (x - 13) + ' ' + (y + 13) + ' L' + (x - 15) + ' ' + (y + 16) +
                ' L' + (x - 20) + ' ' + (y + 10) + ' Z" fill="' + color + '"' + borde + '/>';
        }

        return gancho + forma;
    }

    function perchero(xInicio, yRiel, ancho, prendas) {
        let svg = '' +
            '<line x1="' + xInicio + '" y1="' + yRiel + '" x2="' + (xInicio + ancho) + '" y2="' + yRiel + '" stroke="#c9a86a" stroke-width="3" stroke-linecap="round"/>' +
            '<line x1="' + (xInicio + 4) + '" y1="' + yRiel + '" x2="' + (xInicio + 4) + '" y2="' + (yRiel + 150) + '" stroke="#c9a86a" stroke-width="2.4"/>' +
            '<line x1="' + (xInicio + ancho - 4) + '" y1="' + yRiel + '" x2="' + (xInicio + ancho - 4) + '" y2="' + (yRiel + 150) + '" stroke="#c9a86a" stroke-width="2.4"/>';

        const paso = (ancho - 24) / Math.max(1, prendas.length - 1);
        prendas.forEach((p, i) => {
            svg += prenda(Math.round(xInicio + 12 + paso * i), yRiel, p[0], p[1], p[2]);
        });

        return svg;
    }

    function ramo(cx, cy, escala) {
        const s = escala || 1;
        const flores = [
            [-14, -6, 9, '#f7b6c7'], [2, -14, 10, '#fbd3dd'], [16, -4, 9, '#ee8ea6'],
            [-4, 4, 8, '#ffffff'], [10, 8, 7, '#f6a5ba'], [-18, 8, 7, '#fbe0e7'], [22, 10, 6, '#f7c3cf']
        ];
        let svg = '<path d="M' + (cx - 12 * s) + ' ' + (cy + 14 * s) + ' h' + 24 * s + ' l-4 ' + 30 * s + ' h' + (-16 * s) + ' z" fill="#ffffff" opacity="0.75"/>';
        svg += '<path d="M' + (cx - 24 * s) + ' ' + (cy + 10 * s) + ' q-10 -8 -18 -2 M' + (cx + 24 * s) + ' ' + (cy + 10 * s) + ' q10 -8 18 -2" stroke="#7aa77f" stroke-width="2" fill="none"/>';
        flores.forEach(f => {
            svg += '<circle cx="' + (cx + f[0] * s) + '" cy="' + (cy + f[1] * s) + '" r="' + f[2] * s + '" fill="' + f[3] + '"/>';
            svg += '<circle cx="' + (cx + f[0] * s) + '" cy="' + (cy + f[1] * s) + '" r="' + f[2] * s * 0.35 + '" fill="#e88aa0" opacity="0.55"/>';
        });
        return svg;
    }


    // =====================================
    // ESCENA DE LA TIENDA
    // 'banner' (ancha y baja) o 'login' (alta)
    // =====================================

    function escenaTienda(formato) {
        const id = 'bcNeon' + (++contadorIds);
        const filtroNeon =
            '<filter id="' + id + '" x="-20%" y="-50%" width="140%" height="200%">' +
                '<feGaussianBlur stdDeviation="3.2" result="b"/>' +
                '<feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
            '</filter>';

        const paleta = ['#1f1a1d', '#f7c6d3', '#ffffff', '#e86a8a', '#2b2427', '#f2a7bb', '#fff7f9', '#c94f70', '#f9dbe3'];
        const tipos = ['polera', 'vestido', 'polera', 'pantalon', 'vestido', 'polera', 'vestido', 'polera', 'pantalon'];

        function lista(n, desfase, altoBase) {
            const out = [];
            for (let i = 0; i < n; i++) {
                const k = (i + desfase) % paleta.length;
                out.push([paleta[k], tipos[(i + desfase) % tipos.length], altoBase + ((i * 7) % 18)]);
            }
            return out;
        }

        if (formato === 'login') {
            return '' +
                '<svg class="bc-escena" viewBox="0 0 500 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
                    '<defs>' + filtroNeon +
                        '<linearGradient id="' + id + 'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c4d1"/><stop offset="1" stop-color="#e9a3b6"/></linearGradient>' +
                    '</defs>' +
                    '<rect width="500" height="560" fill="url(#' + id + 'p)"/>' +
                    '<rect x="0" y="0" width="500" height="250" fill="#f9d3dc" opacity="0.55"/>' +
                    '<text x="230" y="120" text-anchor="middle" font-family="\'Great Vibes\', cursive" font-size="92" fill="#ffffff" filter="url(#' + id + ')">Big Curvas</text>' +
                    '<text x="250" y="160" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" letter-spacing="7" fill="#ffffff" opacity="0.95">MODA PLUS SIZE</text>' +
                    '<path d="M398 140 c-8 -14 -26 -6 -16 10 l16 18 l16 -18 c10 -16 -8 -24 -16 -10z" fill="none" stroke="#ffffff" stroke-width="2.6" filter="url(#' + id + ')"/>' +
                    perchero(36, 236, 430, lista(11, 0, 70)) +
                    '<rect x="0" y="392" width="500" height="168" fill="#e48aa2" opacity="0.55"/>' +
                    '<rect x="20" y="380" width="280" height="22" rx="4" fill="#fbeef2"/>' +
                    '<rect x="28" y="402" width="264" height="150" fill="#eea2b5"/>' +
                    '<g opacity="0.25">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => '<line x1="' + (40 + i * 24) + '" y1="410" x2="' + (40 + i * 24) + '" y2="552" stroke="#ffffff" stroke-width="2"/>').join('') + '</g>' +
                    '<rect x="130" y="362" width="120" height="18" rx="2" fill="#f7c6d3"/>' +
                    '<text x="190" y="375" text-anchor="middle" font-family="\'Playfair Display\', serif" font-size="10" letter-spacing="2" fill="#5a3b45">BIG CURVAS</text>' +
                    ramo(80, 340, 1.4) +
                    '<path d="M430 330 a70 70 0 0 1 70 70 v160 h-140 v-160 a70 70 0 0 1 70 -70z" fill="#f4b7c7" opacity="0.6"/>' +
                '</svg>';
        }

        return '' +
            '<svg class="bc-escena" viewBox="0 0 700 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
                '<defs>' + filtroNeon +
                    '<linearGradient id="' + id + 'p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7c9d5"/><stop offset="1" stop-color="#eaa0b4"/></linearGradient>' +
                '</defs>' +
                '<rect width="700" height="170" fill="url(#' + id + 'p)"/>' +
                perchero(10, 46, 190, lista(7, 1, 58)) +
                '<rect x="215" y="0" width="230" height="170" fill="#ef9db2" opacity="0.6"/>' +
                '<text x="330" y="72" text-anchor="middle" font-family="\'Great Vibes\', cursive" font-size="54" fill="#ffffff" filter="url(#' + id + ')" transform="rotate(-8 330 72)">Big Curvas</text>' +
                '<rect x="240" y="122" width="180" height="48" rx="4" fill="#fbeef2"/>' +
                '<rect x="300" y="108" width="40" height="14" rx="2" fill="#2b2427"/>' +
                ramo(380, 100, 0.9) +
                perchero(460, 40, 230, lista(8, 4, 64)) +
            '</svg>';
    }

    window.BCMarca = {
        icono: icono,
        logo: logo,
        escenaTienda: escenaTienda
    };

})();


// =====================================================
// BÚSQUEDAS SIN TILDES
// Pasa el texto a minúsculas y le quita tildes y diéresis,
// para que "pantalon" encuentre "Pantalón" y "nunez" a "Núñez".
// La usan los buscadores de todas las páginas.
// =====================================================

function textoBusqueda(valor) {

    return String(valor ?? '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .trim();

}


// =====================================================
// FOTO DE PRODUCTO (miniatura)
// Devuelve el HTML de la foto, o un ícono de "sin foto"
// si todavía no tiene. "clase" fija el tamaño
// (ver .bc-foto en css/tema.css).
// =====================================================

function urlFotoProducto(idProducto, version) {

    return idProducto && version
        ? '/api/productos/' + encodeURIComponent(idProducto) + '/imagen?v=' + encodeURIComponent(version)
        : '';

}

function htmlFotoProducto(idProducto, version, nombre, clase) {

    const escapar = valor => String(valor ?? '')
        .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;').replaceAll("'", '&#039;');

    const clases = 'bc-foto' + (clase ? ' ' + clase : '');
    const url = urlFotoProducto(idProducto, version);

    if (url) {
        return '<img class="' + clases + '" src="' + escapar(url) + '" alt="" loading="lazy" decoding="async">';
    }

    // Sin foto: un ícono dibujado con CSS (sin texto, para no mezclarse
    // con el nombre de la celda, que otras partes leen).
    // Con la clase "bc-foto-subir" el ícono invita a subir una foto.
    return '<span class="' + clases + ' bc-foto-vacia" aria-hidden="true"></span>';

}
