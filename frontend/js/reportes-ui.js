// =====================================================
// MEJORAS VISUALES DE "REPORTES"
// Este archivo no cambia la lógica de reportes.js:
// marca el período activo, decora las tablas y
// resalta el stock crítico.
// =====================================================

(function () {

    const $ = id => document.getElementById(id);

    const desdeUi = $('desde');
    const hastaUi = $('hasta');
    const botonesPeriodo = document.querySelectorAll('.filtro-rapido-reporte');
    const tablaDetalleUi = $('tablaReporte');
    const tablaStockUi = $('tablaStockCritico');
    const tarjetaStock = $('tarjetaStockCritico');


    // =====================================
    // PERÍODO ACTIVO
    // =====================================

    function marcarPeriodo(periodo) {
        botonesPeriodo.forEach(boton => {
            boton.classList.toggle('activo', boton.dataset.periodo === periodo);
        });
    }

    botonesPeriodo.forEach(boton => {
        boton.addEventListener('click', () => marcarPeriodo(boton.dataset.periodo));
    });

    [desdeUi, hastaUi].forEach(campo => {
        campo.addEventListener('input', () => {
            marcarPeriodo(!desdeUi.value && !hastaUi.value ? 'todo' : '');
        });
    });

    $('limpiarFiltros').addEventListener('click', () => {
        setTimeout(() => marcarPeriodo(!desdeUi.value && !hastaUi.value ? 'todo' : ''), 0);
    });

    if (!desdeUi.value && !hastaUi.value) marcarPeriodo('todo');


    function textoFecha(valor) {
        if (!valor) return '';
        const [anio, mes, dia] = valor.split('-').map(Number);
        return new Date(anio, mes - 1, dia).toLocaleDateString('es-CL', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }

    function actualizarTextoPeriodo() {
        let texto = 'todo el período';

        if (desdeUi.value && hastaUi.value) {
            texto = desdeUi.value === hastaUi.value
                ? textoFecha(desdeUi.value)
                : textoFecha(desdeUi.value) + ' – ' + textoFecha(hastaUi.value);
        } else if (desdeUi.value) {
            texto = 'desde el ' + textoFecha(desdeUi.value);
        } else if (hastaUi.value) {
            texto = 'hasta el ' + textoFecha(hastaUi.value);
        }

        const sucursal = $('sucursalReporte');
        if (sucursal.value) {
            texto += ' · ' + sucursal.options[sucursal.selectedIndex].text;
        }

        const categoria = $('categoriaReporte');
        if (categoria.value) {
            texto += ' · ' + categoria.options[categoria.selectedIndex].text;
        }

        $('periodoReporteTexto').textContent = texto;
    }


    // =====================================
    // DETALLE DE VENTAS
    // =====================================

    function crearEtiqueta(texto, clase) {
        const etiqueta = document.createElement('span');
        etiqueta.className = 'rep-etiqueta ' + clase;
        etiqueta.textContent = texto;
        return etiqueta;
    }

    function decorarDetalle() {

        tablaDetalleUi.querySelectorAll('tr').forEach(fila => {

            const celdas = fila.querySelectorAll('td');
            if (celdas.length < 11 || fila.dataset.decorada) return;
            fila.dataset.decorada = '1';

            // Fecha en dos líneas
            const partes = celdas[0].textContent.trim().split(', ');
            if (partes.length === 2) {
                celdas[0].innerHTML = '';
                const dia = document.createElement('span');
                dia.className = 'rep-fecha-dia';
                dia.textContent = partes[0];
                const hora = document.createElement('span');
                hora.className = 'rep-fecha-hora';
                hora.textContent = partes[1];
                celdas[0].append(dia, hora);
            }

            // Sucursal y canal como etiquetas
            const sucursal = celdas[2].textContent.trim();
            celdas[2].textContent = '';
            celdas[2].appendChild(crearEtiqueta(sucursal, 'rep-etiqueta-sucursal'));

            const canal = celdas[4].textContent.trim();
            if (canal && canal !== '-') {
                celdas[4].textContent = '';
                celdas[4].appendChild(
                    crearEtiqueta(canal, canal === 'Online' ? 'rep-etiqueta-online' : 'rep-etiqueta-local')
                );
            }

            celdas[6].classList.add('rep-producto');
            celdas[9].classList.add('rep-derecha');
            celdas[10].classList.add('rep-derecha');
        });

        actualizarTextoPeriodo();
    }

    new MutationObserver(decorarDetalle).observe(tablaDetalleUi, { childList: true });


    // =====================================
    // STOCK CRÍTICO
    // =====================================

    function decorarStock() {

        let filasCriticas = 0;
        let sinStock = 0;

        tablaStockUi.querySelectorAll('tr').forEach(fila => {

            const celdas = fila.querySelectorAll('td');
            if (celdas.length < 6) return;

            filasCriticas++;

            const actual = Number(celdas[4].textContent.trim());
            if (actual === 0) sinStock++;

            if (fila.dataset.decorada) return;
            fila.dataset.decorada = '1';

            celdas[0].classList.add('rep-producto');

            const estado = document.createElement('span');
            estado.className = 'rep-stock-numero ' + (actual === 0 ? 'rep-stock-sin' : 'rep-stock-bajo');
            estado.textContent = actual;
            celdas[4].textContent = '';
            celdas[4].appendChild(estado);

            if (actual === 0) {
                const aviso = document.createElement('span');
                aviso.className = 'rep-agotado';
                aviso.textContent = 'Agotado';
                celdas[4].appendChild(aviso);
            }
        });

        tarjetaStock.classList.remove('alerta', 'ok');

        if (filasCriticas > 0) {
            tarjetaStock.classList.add('alerta');
            $('detalleStockCritico').textContent =
                sinStock > 0
                    ? sinStock + ' agotada' + (sinStock === 1 ? '' : 's') + ' ↓'
                    : 'Por reponer ↓';
        } else {
            tarjetaStock.classList.add('ok');
            $('detalleStockCritico').textContent = 'Todo el inventario en orden';
        }
    }

    new MutationObserver(decorarStock).observe(tablaStockUi, { childList: true });

    tarjetaStock.addEventListener('click', () => {
        $('seccionStockCritico').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });


    // =====================================
    // MENSAJES (éxito / error)
    // =====================================

    const mensajeUi = $('mensajeReporte');

    new MutationObserver(() => {
        mensajeUi.hidden = !mensajeUi.textContent.trim();
    }).observe(mensajeUi, { childList: true, characterData: true, subtree: true });

    mensajeUi.hidden = !mensajeUi.textContent.trim();

})();
