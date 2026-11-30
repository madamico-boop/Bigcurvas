-- =========================================
-- DATOS DEMO PARA VIDEO - CURVASTOCK / BIGCURVAS
-- =========================================

-- Fuerza UTF-8 para evitar textos como "SatÃ­n" o "SepÃºlveda"
-- al ejecutar este archivo con psql en Windows.
SET client_encoding TO 'UTF8';
--
-- ADVERTENCIA:
-- Este script reemplaza los datos de negocio actuales para dejar una
-- base limpia y presentable para demostración.
--
-- CONSERVA:
--   - usuarios
--   - contraseñas
--   - roles
--
-- REEMPLAZA:
--   - clientes
--   - categorías
--   - productos y variantes
--   - inventario
--   - ventas y detalle de ventas
--   - imágenes de productos
--   - movimientos de stock
--
-- Se puede volver a ejecutar para restaurar el mismo escenario demo.
-- Requiere al menos un usuario activo.
-- =========================================

BEGIN;

-- Evita borrar datos si no existe ningún usuario con el que asociar ventas.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM usuarios
        WHERE activo = TRUE
    ) THEN
        RAISE EXCEPTION
            'Debe existir al menos un usuario activo antes de cargar los datos demo';
    END IF;
END
$$;


-- =========================================
-- LIMPIAR SOLO DATOS DE NEGOCIO
-- =========================================

TRUNCATE TABLE
    movimientos_stock,
    detalle_venta,
    ventas,
    producto_imagenes,
    inventario,
    variantes,
    productos,
    clientes,
    categorias,
    sucursales
RESTART IDENTITY CASCADE;


-- =========================================
-- SUCURSALES
-- =========================================

INSERT INTO sucursales (nombre, activo)
VALUES
    ('Rancagua', TRUE),
    ('Bodega', TRUE);


-- =========================================
-- CATEGORÍAS
-- =========================================

INSERT INTO categorias (nombre, activo)
VALUES
    ('Poleras', TRUE),
    ('Blusas', TRUE),
    ('Pantalones', TRUE),
    ('Palazos', TRUE),
    ('Vestidos', TRUE),
    ('Chaquetas', TRUE);


-- =========================================
-- PRODUCTOS
-- =========================================

INSERT INTO productos (
    nombre,
    descripcion,
    id_categoria,
    precio,
    activo
)
SELECT
    d.nombre,
    d.descripcion,
    c.id_categoria,
    d.precio,
    d.activo
FROM (
    VALUES
        ('Polera Básica Algodón',
         'Polera de algodón suave, cuello redondo y calce cómodo.',
         'Poleras', 12990::numeric, TRUE),

        ('Polera Oversize Estampada',
         'Polera oversize con estampado frontal y caída relajada.',
         'Poleras', 15990::numeric, TRUE),

        ('Blusa Gasa Manga Globo',
         'Blusa liviana de gasa con manga globo y terminación elegante.',
         'Blusas', 21990::numeric, TRUE),

        ('Blusa Satín Cuello V',
         'Blusa de satín con escote en V, ideal para looks formales.',
         'Blusas', 23990::numeric, TRUE),

        ('Jeans Wide Leg',
         'Jeans tiro alto de pierna ancha y calce cómodo.',
         'Pantalones', 29990::numeric, TRUE),

        ('Jeans Mom Fit',
         'Jeans mom fit de tiro alto con pierna levemente ajustada.',
         'Pantalones', 28990::numeric, TRUE),

        ('Pantalón Sastre Recto',
         'Pantalón de vestir corte recto con pretina alta.',
         'Pantalones', 27990::numeric, TRUE),

        ('Palazo Lino',
         'Palazo de lino liviano con cintura elasticada.',
         'Palazos', 24990::numeric, TRUE),

        ('Palazo Estampado',
         'Palazo fluido con estampado y cintura cómoda.',
         'Palazos', 23990::numeric, TRUE),

        ('Vestido Midi Floral',
         'Vestido midi de caída suave con estampado floral.',
         'Vestidos', 32990::numeric, TRUE),

        ('Vestido Camisero',
         'Vestido camisero con botones frontales y cinturón.',
         'Vestidos', 34990::numeric, TRUE),

        ('Chaqueta Denim Oversize',
         'Chaqueta de mezclilla oversize, ideal para media estación.',
         'Chaquetas', 39990::numeric, TRUE),

        ('Blusa Encaje Fiesta',
         'Blusa de encaje para eventos y ocasiones especiales.',
         'Blusas', 26990::numeric, FALSE)
) AS d(nombre, descripcion, categoria, precio, activo)
JOIN categorias c
    ON c.nombre = d.categoria;


-- =========================================
-- VARIANTES
-- =========================================

INSERT INTO variantes (
    id_producto,
    talla,
    color,
    sku
)
SELECT
    p.id_producto,
    d.talla,
    d.color,
    d.sku
FROM (
    VALUES
        ('Polera Básica Algodón',     'L',   'Blanco',         'POL-BAS-L-BLA'),
        ('Polera Básica Algodón',     '2XL', 'Negro',          'POL-BAS-2XL-NEG'),
        ('Polera Básica Algodón',     '4XL', 'Negro',          'POL-BAS-4XL-NEG'),

        ('Polera Oversize Estampada', 'XL',  'Rosado',         'POL-OVE-XL-ROS'),
        ('Polera Oversize Estampada', '3XL', 'Negro',          'POL-OVE-3XL-NEG'),
        ('Polera Oversize Estampada', '4XL', 'Beige',          'POL-OVE-4XL-BEI'),

        ('Blusa Gasa Manga Globo',    'XL',  'Blanco',         'BLU-GAS-XL-BLA'),
        ('Blusa Gasa Manga Globo',    '2XL', 'Verde Agua',     'BLU-GAS-2XL-VER'),
        ('Blusa Gasa Manga Globo',    '4XL', 'Negro',          'BLU-GAS-4XL-NEG'),

        ('Blusa Satín Cuello V',      'XL',  'Champagne',      'BLU-SAT-XL-CHA'),
        ('Blusa Satín Cuello V',      '2XL', 'Negro',          'BLU-SAT-2XL-NEG'),
        ('Blusa Satín Cuello V',      '3XL', 'Burdeo',         'BLU-SAT-3XL-BUR'),

        ('Jeans Wide Leg',            'XL',  'Azul',           'PAN-WID-XL-AZU'),
        ('Jeans Wide Leg',            '2XL', 'Azul',           'PAN-WID-2XL-AZU'),
        ('Jeans Wide Leg',            '4XL', 'Negro',          'PAN-WID-4XL-NEG'),

        ('Jeans Mom Fit',             'XL',  'Celeste',        'PAN-MOM-XL-CEL'),
        ('Jeans Mom Fit',             '3XL', 'Azul',           'PAN-MOM-3XL-AZU'),
        ('Jeans Mom Fit',             '4XL', 'Azul',           'PAN-MOM-4XL-AZU'),

        ('Pantalón Sastre Recto',     'XL',  'Negro',          'PAN-SAS-XL-NEG'),
        ('Pantalón Sastre Recto',     '2XL', 'Negro',          'PAN-SAS-2XL-NEG'),
        ('Pantalón Sastre Recto',     '4XL', 'Beige',          'PAN-SAS-4XL-BEI'),

        ('Palazo Lino',               'XL',  'Beige',          'PAL-LIN-XL-BEI'),
        ('Palazo Lino',               '3XL', 'Negro',          'PAL-LIN-3XL-NEG'),
        ('Palazo Lino',               '4XL', 'Blanco',         'PAL-LIN-4XL-BLA'),

        ('Palazo Estampado',          'XL',  'Floral Negro',   'PAL-EST-XL-FNE'),
        ('Palazo Estampado',          '2XL', 'Floral Negro',   'PAL-EST-2XL-FNE'),
        ('Palazo Estampado',          '3XL', 'Floral Azul',    'PAL-EST-3XL-FAZ'),

        ('Vestido Midi Floral',       'XL',  'Floral Rosado',  'VES-MID-XL-FRO'),
        ('Vestido Midi Floral',       '2XL', 'Floral Rosado',  'VES-MID-2XL-FRO'),
        ('Vestido Midi Floral',       '3XL', 'Floral Azul',    'VES-MID-3XL-FAZ'),
        ('Vestido Midi Floral',       '4XL', 'Floral Negro',   'VES-MID-4XL-FNE'),

        ('Vestido Camisero',          'XL',  'Celeste',        'VES-CAM-XL-CEL'),
        ('Vestido Camisero',          '2XL', 'Celeste',        'VES-CAM-2XL-CEL'),
        ('Vestido Camisero',          '3XL', 'Blanco',         'VES-CAM-3XL-BLA'),
        ('Vestido Camisero',          '4XL', 'Negro',          'VES-CAM-4XL-NEG'),

        ('Chaqueta Denim Oversize',   'XL',  'Azul',           'CHA-DEN-XL-AZU'),
        ('Chaqueta Denim Oversize',   '2XL', 'Azul',           'CHA-DEN-2XL-AZU'),
        ('Chaqueta Denim Oversize',   '3XL', 'Negro',          'CHA-DEN-3XL-NEG'),
        ('Chaqueta Denim Oversize',   '4XL', 'Azul',           'CHA-DEN-4XL-AZU'),

        ('Blusa Encaje Fiesta',       '2XL', 'Negro',          'BLU-ENC-2XL-NEG'),
        ('Blusa Encaje Fiesta',       '3XL', 'Burdeo',         'BLU-ENC-3XL-BUR')
) AS d(producto, talla, color, sku)
JOIN productos p
    ON p.nombre = d.producto;


-- =========================================
-- INVENTARIO BASE
-- =========================================
-- Todas las variantes tienen stock por sucursal.
-- Luego se fuerzan algunos casos de stock bajo y sin stock.

INSERT INTO inventario (
    id_variante,
    id_sucursal,
    stock_actual,
    stock_minimo
)
SELECT
    v.id_variante,
    s.id_sucursal,
    CASE
        WHEN s.nombre = 'Rancagua'
            THEN 6 + ((v.id_variante * 3) % 9)
        ELSE 7 + ((v.id_variante * 5) % 10)
    END AS stock_actual,
    3 + (v.id_variante % 2) AS stock_minimo
FROM variantes v
CROSS JOIN sucursales s;

-- Casos útiles para mostrar alertas en Dashboard / Inventario.
UPDATE inventario i
SET stock_actual = 2,
    stock_minimo = 3
FROM variantes v, productos p, sucursales s
WHERE i.id_variante = v.id_variante
  AND v.id_producto = p.id_producto
  AND i.id_sucursal = s.id_sucursal
  AND p.nombre = 'Polera Básica Algodón'
  AND v.talla = '4XL'
  AND v.color = 'Negro'
  AND s.nombre = 'Rancagua';

UPDATE inventario i
SET stock_actual = 3,
    stock_minimo = 4
FROM variantes v, productos p, sucursales s
WHERE i.id_variante = v.id_variante
  AND v.id_producto = p.id_producto
  AND i.id_sucursal = s.id_sucursal
  AND p.nombre = 'Blusa Gasa Manga Globo'
  AND v.talla = '4XL'
  AND v.color = 'Negro'
  AND s.nombre = 'Rancagua';

UPDATE inventario i
SET stock_actual = 1,
    stock_minimo = 2
FROM variantes v, productos p, sucursales s
WHERE i.id_variante = v.id_variante
  AND v.id_producto = p.id_producto
  AND i.id_sucursal = s.id_sucursal
  AND p.nombre = 'Vestido Midi Floral'
  AND v.talla = '3XL'
  AND v.color = 'Floral Azul'
  AND s.nombre = 'Bodega';

UPDATE inventario i
SET stock_actual = 2,
    stock_minimo = 3
FROM variantes v, productos p, sucursales s
WHERE i.id_variante = v.id_variante
  AND v.id_producto = p.id_producto
  AND i.id_sucursal = s.id_sucursal
  AND p.nombre = 'Jeans Wide Leg'
  AND v.talla = '4XL'
  AND v.color = 'Negro'
  AND s.nombre = 'Bodega';

UPDATE inventario i
SET stock_actual = 0,
    stock_minimo = 2
FROM variantes v, productos p, sucursales s
WHERE i.id_variante = v.id_variante
  AND v.id_producto = p.id_producto
  AND i.id_sucursal = s.id_sucursal
  AND p.nombre = 'Chaqueta Denim Oversize'
  AND v.talla = '4XL'
  AND v.color = 'Azul'
  AND s.nombre = 'Rancagua';


-- =========================================
-- CLIENTES
-- =========================================
-- Todos los datos son ficticios.

INSERT INTO clientes (
    nombre,
    rut,
    telefono,
    correo,
    direccion,
    comuna,
    activo
)
VALUES
    ('Camila Rojas Fuentes',      '15.832.417-2', '+56 9 6123 4501', 'camila.rojas@example.com',      'Av. República de Chile 1450', 'Rancagua', TRUE),
    ('Valentina Soto Muñoz',      '17.294.663-1', '+56 9 7234 5602', 'valentina.soto@example.com',    'Calle Cuevas 532',            'Rancagua', TRUE),
    ('Francisca Díaz Herrera',    '13.457.809-2', '+56 9 8345 6703', 'francisca.diaz@example.com',    'Pasaje Los Aromos 88',        'Machalí', TRUE),
    ('Javiera Contreras Silva',   '19.083.526-K', '+56 9 9456 7804', 'javiera.contreras@example.com', 'Av. San Juan 2201',           'Machalí', TRUE),
    ('Daniela Pérez Vargas',      '16.620.148-9', '+56 9 5567 8905', 'daniela.perez@example.com',     'Villa Los Lagos, casa 14',    'Graneros', TRUE),
    ('María José Tapia Lagos',    '12.985.331-K', '+56 9 6678 9006', 'mj.tapia@example.com',          'Calle Membrillar 640',        'Rengo', TRUE),
    ('Constanza Reyes Araya',     '18.741.290-0', '+56 9 7789 0107', 'constanza.reyes@example.com',   NULL,                           'Doñihue', TRUE),
    ('Paula Morales Castro',      '14.306.975-3', '+56 9 8890 1208', 'paula.morales@example.com',     'Av. España 975',              'Rancagua', TRUE),
    ('Catalina Núñez Bravo',      '20.157.843-4', '+56 9 9901 2309', 'catalina.nunez@example.com',    'Calle Estado 310',            'San Fernando', TRUE),
    ('Fernanda Gutiérrez Pino',   NULL,           '+56 9 5012 3410', NULL,                            NULL,                           'Rancagua', TRUE),
    ('Ignacia Espinoza Vera',     '11.873.064-K', '+56 9 6123 5611', 'ignacia.espinoza@example.com',  'Pasaje El Roble 27',          'Codegua', TRUE),
    ('Antonia Sepúlveda Ríos',    '21.309.876-4', '+56 9 7234 6712', 'antonia.sepulveda@example.com', 'Av. Kennedy 1830',            'Rancagua', TRUE),
    ('Carolina Mella Torres',     NULL,           '+56 9 8111 2233', 'carolina.mella@example.com',    NULL,                           'Machalí', FALSE);


-- =========================================
-- MOVIMIENTOS DE STOCK INICIALES
-- =========================================

INSERT INTO movimientos_stock (
    id_variante,
    id_sucursal,
    tipo,
    stock_anterior,
    stock_nuevo,
    motivo,
    id_usuario,
    fecha
)
SELECT
    i.id_variante,
    i.id_sucursal,
    'Stock inicial',
    0,
    i.stock_actual,
    'Carga de datos demo para presentación',
    u.id_usuario,
    CURRENT_TIMESTAMP - INTERVAL '40 days'
FROM inventario i
CROSS JOIN LATERAL (
    SELECT id_usuario
    FROM usuarios
    WHERE activo = TRUE
    ORDER BY
        CASE WHEN rol = 'administrador' THEN 0 ELSE 1 END,
        id_usuario
    LIMIT 1
) u;


-- =========================================
-- FUNCIÓN AUXILIAR PARA CREAR VENTAS DEMO
-- =========================================
-- Recibe los productos como JSON para poder crear ventas de una o más prendas.
-- La función se elimina al final del script.

CREATE OR REPLACE FUNCTION demo_crear_venta_video(
    p_dias_atras INTEGER,
    p_hora TIME,
    p_cliente TEXT,
    p_sucursal TEXT,
    p_canal TEXT,
    p_estado TEXT,
    p_metodo TEXT,
    p_observaciones TEXT,
    p_items JSONB,
    p_rol_preferido TEXT,
    p_anular BOOLEAN
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_fecha TIMESTAMP;
    v_fecha_anulacion TIMESTAMP;

    v_usuario INTEGER;
    v_usuario_admin INTEGER;
    v_cliente INTEGER;
    v_sucursal INTEGER;
    v_venta INTEGER;

    item JSONB;

    v_variante INTEGER;
    v_inventario INTEGER;
    v_precio NUMERIC(10, 2);
    v_stock INTEGER;
    v_cantidad INTEGER;

    v_desc_pct NUMERIC(5, 2);
    v_desc_fijo NUMERIC(10, 2);
    v_desc_monto NUMERIC(10, 2);
    v_bruto NUMERIC(10, 2);

    v_subtotal NUMERIC(10, 2) := 0;
    v_descuentos NUMERIC(10, 2) := 0;
    v_total NUMERIC(10, 2) := 0;
BEGIN
    v_fecha :=
        (CURRENT_DATE - p_dias_atras) + p_hora;

    -- Intenta usar el rol solicitado; si no existe, usa cualquier usuario activo.
    SELECT id_usuario
    INTO v_usuario
    FROM usuarios
    WHERE activo = TRUE
      AND rol = p_rol_preferido
    ORDER BY id_usuario
    LIMIT 1;

    IF v_usuario IS NULL THEN
        SELECT id_usuario
        INTO v_usuario
        FROM usuarios
        WHERE activo = TRUE
        ORDER BY
            CASE WHEN rol = 'administrador' THEN 0 ELSE 1 END,
            id_usuario
        LIMIT 1;
    END IF;

    SELECT id_usuario
    INTO v_usuario_admin
    FROM usuarios
    WHERE activo = TRUE
      AND rol = 'administrador'
    ORDER BY id_usuario
    LIMIT 1;

    IF v_usuario_admin IS NULL THEN
        v_usuario_admin := v_usuario;
    END IF;

    IF p_cliente IS NOT NULL THEN
        SELECT id_cliente
        INTO v_cliente
        FROM clientes
        WHERE nombre = p_cliente
          AND activo = TRUE
        LIMIT 1;

        IF v_cliente IS NULL THEN
            RAISE EXCEPTION
                'Cliente demo no encontrado: %',
                p_cliente;
        END IF;
    END IF;

    SELECT id_sucursal
    INTO v_sucursal
    FROM sucursales
    WHERE nombre = p_sucursal
      AND activo = TRUE
    LIMIT 1;

    IF v_sucursal IS NULL THEN
        RAISE EXCEPTION
            'Sucursal demo no encontrada: %',
            p_sucursal;
    END IF;

    -- Primera pasada: validar stock y calcular montos.
    FOR item IN
        SELECT value
        FROM jsonb_array_elements(p_items)
    LOOP
        v_cantidad :=
            COALESCE((item ->> 'cantidad')::INTEGER, 1);

        v_desc_pct :=
            COALESCE((item ->> 'descuento_pct')::NUMERIC, 0);

        v_desc_fijo :=
            COALESCE((item ->> 'descuento_monto')::NUMERIC, 0);

        SELECT
            v.id_variante,
            i.id_inventario,
            p.precio,
            i.stock_actual
        INTO
            v_variante,
            v_inventario,
            v_precio,
            v_stock
        FROM productos p
        JOIN variantes v
            ON v.id_producto = p.id_producto
        JOIN inventario i
            ON i.id_variante = v.id_variante
           AND i.id_sucursal = v_sucursal
        WHERE p.nombre = item ->> 'producto'
          AND v.talla = item ->> 'talla'
          AND v.color = item ->> 'color'
          AND p.activo = TRUE
        LIMIT 1;

        IF v_variante IS NULL THEN
            RAISE EXCEPTION
                'Variante demo no encontrada: % / % / %',
                item ->> 'producto',
                item ->> 'talla',
                item ->> 'color';
        END IF;

        IF v_cantidad <= 0 OR v_stock < v_cantidad THEN
            RAISE EXCEPTION
                'Stock insuficiente para % % %',
                item ->> 'producto',
                item ->> 'talla',
                item ->> 'color';
        END IF;

        v_bruto :=
            v_precio * v_cantidad;

        IF v_desc_fijo > 0 THEN
            v_desc_pct := 0;
            v_desc_monto := v_desc_fijo;
        ELSE
            v_desc_monto :=
                ROUND(v_bruto * v_desc_pct / 100);
        END IF;

        IF v_desc_monto < 0 OR v_desc_monto > v_bruto THEN
            RAISE EXCEPTION
                'Descuento inválido en venta demo';
        END IF;

        v_subtotal :=
            v_subtotal + v_bruto;

        v_descuentos :=
            v_descuentos + v_desc_monto;

        v_total :=
            v_total + v_bruto - v_desc_monto;
    END LOOP;

    INSERT INTO ventas (
        fecha,
        id_usuario,
        id_cliente,
        id_sucursal,
        canal,
        estado_pago,
        subtotal,
        descuento_porcentaje,
        descuento_monto,
        total,
        metodo_pago,
        observaciones,
        fecha_pago
    )
    VALUES (
        v_fecha,
        v_usuario,
        v_cliente,
        v_sucursal,
        p_canal,
        p_estado,
        v_subtotal,
        0,
        v_descuentos,
        v_total,
        CASE
            WHEN p_estado = 'Pagado' THEN p_metodo
            ELSE NULL
        END,
        p_observaciones,
        CASE
            WHEN p_estado = 'Pagado'
                THEN v_fecha + INTERVAL '5 minutes'
            ELSE NULL
        END
    )
    RETURNING id_venta
    INTO v_venta;

    -- Segunda pasada: detalle, descuento de stock y trazabilidad.
    FOR item IN
        SELECT value
        FROM jsonb_array_elements(p_items)
    LOOP
        v_cantidad :=
            COALESCE((item ->> 'cantidad')::INTEGER, 1);

        v_desc_pct :=
            COALESCE((item ->> 'descuento_pct')::NUMERIC, 0);

        v_desc_fijo :=
            COALESCE((item ->> 'descuento_monto')::NUMERIC, 0);

        SELECT
            v.id_variante,
            i.id_inventario,
            p.precio,
            i.stock_actual
        INTO
            v_variante,
            v_inventario,
            v_precio,
            v_stock
        FROM productos p
        JOIN variantes v
            ON v.id_producto = p.id_producto
        JOIN inventario i
            ON i.id_variante = v.id_variante
           AND i.id_sucursal = v_sucursal
        WHERE p.nombre = item ->> 'producto'
          AND v.talla = item ->> 'talla'
          AND v.color = item ->> 'color'
          AND p.activo = TRUE
        LIMIT 1;

        v_bruto :=
            v_precio * v_cantidad;

        IF v_desc_fijo > 0 THEN
            v_desc_pct := 0;
            v_desc_monto := v_desc_fijo;
        ELSE
            v_desc_monto :=
                ROUND(v_bruto * v_desc_pct / 100);
        END IF;

        INSERT INTO detalle_venta (
            id_venta,
            id_variante,
            cantidad,
            precio_unitario,
            descuento_porcentaje,
            descuento_monto
        )
        VALUES (
            v_venta,
            v_variante,
            v_cantidad,
            v_precio,
            v_desc_pct,
            v_desc_monto
        );

        UPDATE inventario
        SET stock_actual =
            stock_actual - v_cantidad
        WHERE id_inventario = v_inventario;

        INSERT INTO movimientos_stock (
            id_variante,
            id_sucursal,
            tipo,
            stock_anterior,
            stock_nuevo,
            motivo,
            id_usuario,
            id_venta,
            fecha
        )
        VALUES (
            v_variante,
            v_sucursal,
            'Venta',
            v_stock,
            v_stock - v_cantidad,
            NULL,
            v_usuario,
            v_venta,
            v_fecha
        );
    END LOOP;

    -- Una venta anulada queda en historial, pero el stock vuelve a inventario.
    IF p_anular THEN
        v_fecha_anulacion :=
            v_fecha + INTERVAL '3 hours';

        FOR item IN
            SELECT value
            FROM jsonb_array_elements(p_items)
        LOOP
            v_cantidad :=
                COALESCE((item ->> 'cantidad')::INTEGER, 1);

            SELECT
                v.id_variante,
                i.id_inventario,
                i.stock_actual
            INTO
                v_variante,
                v_inventario,
                v_stock
            FROM productos p
            JOIN variantes v
                ON v.id_producto = p.id_producto
            JOIN inventario i
                ON i.id_variante = v.id_variante
               AND i.id_sucursal = v_sucursal
            WHERE p.nombre = item ->> 'producto'
              AND v.talla = item ->> 'talla'
              AND v.color = item ->> 'color'
            LIMIT 1;

            UPDATE inventario
            SET stock_actual =
                stock_actual + v_cantidad
            WHERE id_inventario = v_inventario;

            INSERT INTO movimientos_stock (
                id_variante,
                id_sucursal,
                tipo,
                stock_anterior,
                stock_nuevo,
                motivo,
                id_usuario,
                id_venta,
                fecha
            )
            VALUES (
                v_variante,
                v_sucursal,
                'Anulación de venta',
                v_stock,
                v_stock + v_cantidad,
                'Cliente solicitó anulación de la compra',
                v_usuario_admin,
                v_venta,
                v_fecha_anulacion
            );
        END LOOP;

        UPDATE ventas
        SET
            anulada = TRUE,
            fecha_anulacion = v_fecha_anulacion,
            motivo_anulacion = 'Cliente solicitó anulación de la compra',
            id_usuario_anulacion = v_usuario_admin
        WHERE id_venta = v_venta;
    END IF;

    RETURN v_venta;
END;
$$;


-- =========================================
-- VENTAS DEMO
-- =========================================
-- Fechas relativas para que siempre funcionen los filtros Hoy / 7 días / mes.

SELECT demo_crear_venta_video(
    0, '10:15',
    'Camila Rojas Fuentes',
    'Rancagua',
    'Local',
    'Pagado',
    'Efectivo',
    'Cliente retira en sucursal.',
    '[{"producto":"Blusa Gasa Manga Globo","talla":"2XL","color":"Verde Agua","cantidad":1}]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    0, '13:40',
    'Valentina Soto Muñoz',
    'Bodega',
    'Online',
    'Pagado',
    'Transferencia',
    'Despacho coordinado para esta semana.',
    '[
        {"producto":"Vestido Midi Floral","talla":"2XL","color":"Floral Rosado","cantidad":1,"descuento_pct":10},
        {"producto":"Polera Oversize Estampada","talla":"XL","color":"Rosado","cantidad":1}
    ]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    0, '16:05',
    NULL,
    'Rancagua',
    'Local',
    'Pendiente',
    NULL,
    'Venta reservada hasta el cierre del día.',
    '[{"producto":"Jeans Mom Fit","talla":"XL","color":"Celeste","cantidad":1}]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    1, '11:20',
    'Francisca Díaz Herrera',
    'Rancagua',
    'Local',
    'Pagado',
    'Tarjeta',
    NULL,
    '[{"producto":"Polera Básica Algodón","talla":"2XL","color":"Negro","cantidad":2,"descuento_monto":3000}]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    2, '17:45',
    'Javiera Contreras Silva',
    'Bodega',
    'Online',
    'Pagado',
    'Transferencia',
    'Pedido preparado para despacho.',
    '[
        {"producto":"Palazo Lino","talla":"3XL","color":"Negro","cantidad":1},
        {"producto":"Blusa Satín Cuello V","talla":"2XL","color":"Negro","cantidad":1}
    ]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    3, '12:10',
    'Daniela Pérez Vargas',
    'Rancagua',
    'Local',
    'Pagado',
    'Efectivo',
    NULL,
    '[{"producto":"Pantalón Sastre Recto","talla":"XL","color":"Negro","cantidad":1}]',
    'administrador',
    FALSE
);

SELECT demo_crear_venta_video(
    4, '19:00',
    'María José Tapia Lagos',
    'Bodega',
    'Online',
    'Pendiente',
    NULL,
    'Pendiente de confirmación de transferencia.',
    '[{"producto":"Vestido Camisero","talla":"3XL","color":"Blanco","cantidad":1}]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    5, '15:30',
    'Paula Morales Castro',
    'Rancagua',
    'Local',
    'Pagado',
    'Tarjeta',
    NULL,
    '[{"producto":"Jeans Wide Leg","talla":"2XL","color":"Azul","cantidad":1,"descuento_pct":5}]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    6, '10:50',
    'Catalina Núñez Bravo',
    'Bodega',
    'Online',
    'Pagado',
    'Transferencia',
    'Despacho a San Fernando.',
    '[
        {"producto":"Polera Oversize Estampada","talla":"3XL","color":"Negro","cantidad":1},
        {"producto":"Palazo Estampado","talla":"2XL","color":"Floral Negro","cantidad":1}
    ]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    8, '14:00',
    'Ignacia Espinoza Vera',
    'Rancagua',
    'Local',
    'Pagado',
    'Efectivo',
    NULL,
    '[
        {"producto":"Blusa Gasa Manga Globo","talla":"XL","color":"Blanco","cantidad":1},
        {"producto":"Polera Básica Algodón","talla":"L","color":"Blanco","cantidad":1}
    ]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    10, '18:25',
    'Antonia Sepúlveda Ríos',
    'Bodega',
    'Online',
    'Pagado',
    'Tarjeta',
    'Promoción de temporada.',
    '[{"producto":"Chaqueta Denim Oversize","talla":"2XL","color":"Azul","cantidad":1,"descuento_pct":10}]',
    'administrador',
    FALSE
);

SELECT demo_crear_venta_video(
    12, '13:15',
    'Constanza Reyes Araya',
    'Rancagua',
    'Local',
    'Pagado',
    'Transferencia',
    NULL,
    '[{"producto":"Vestido Midi Floral","talla":"XL","color":"Floral Rosado","cantidad":1}]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    15, '16:40',
    'Fernanda Gutiérrez Pino',
    'Bodega',
    'Online',
    'Pagado',
    'Transferencia',
    'Venta anulada posteriormente a solicitud de la clienta.',
    '[
        {"producto":"Jeans Mom Fit","talla":"3XL","color":"Azul","cantidad":1},
        {"producto":"Blusa Satín Cuello V","talla":"XL","color":"Champagne","cantidad":1}
    ]',
    'vendedora',
    TRUE
);

SELECT demo_crear_venta_video(
    18, '11:35',
    'Camila Rojas Fuentes',
    'Rancagua',
    'Local',
    'Pagado',
    'Efectivo',
    NULL,
    '[{"producto":"Palazo Lino","talla":"XL","color":"Beige","cantidad":1}]',
    'vendedora',
    FALSE
);

SELECT demo_crear_venta_video(
    22, '20:10',
    NULL,
    'Bodega',
    'Online',
    'Pagado',
    'Transferencia',
    'Compra realizada por redes sociales.',
    '[
        {"producto":"Vestido Camisero","talla":"2XL","color":"Celeste","cantidad":1},
        {"producto":"Polera Básica Algodón","talla":"2XL","color":"Negro","cantidad":1}
    ]',
    'administrador',
    FALSE
);

SELECT demo_crear_venta_video(
    35, '12:00',
    'Paula Morales Castro',
    'Rancagua',
    'Local',
    'Pagado',
    'Tarjeta',
    NULL,
    '[{"producto":"Jeans Wide Leg","talla":"XL","color":"Azul","cantidad":1}]',
    'vendedora',
    FALSE
);


-- =========================================
-- LIMPIEZA DE FUNCIÓN AUXILIAR
-- =========================================

DROP FUNCTION demo_crear_venta_video(
    INTEGER,
    TIME,
    TEXT,
    TEXT,
    TEXT,
    TEXT,
    TEXT,
    TEXT,
    JSONB,
    TEXT,
    BOOLEAN
);


COMMIT;


-- =========================================
-- RESUMEN RÁPIDO
-- =========================================

SELECT
    (SELECT COUNT(*) FROM productos) AS productos,
    (SELECT COUNT(*) FROM variantes) AS variantes,
    (SELECT COUNT(*) FROM clientes WHERE activo = TRUE) AS clientes_activos,
    (SELECT COUNT(*) FROM ventas) AS ventas,
    (SELECT COUNT(*) FROM ventas WHERE anulada = TRUE) AS ventas_anuladas,
    (SELECT COUNT(*) FROM ventas WHERE estado_pago = 'Pendiente' AND anulada = FALSE) AS pendientes;
