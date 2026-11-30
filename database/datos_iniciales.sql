-- =========================================
-- DATOS INICIALES BIGCURVAS
-- Datos de prueba para desarrollo
-- =========================================
--
-- Ejecutar DESPUÉS de schema.sql, sobre una base recién creada
-- (los IDs de abajo suponen que las tablas parten vacías).
-- Todo corre en una transacción: si algo falla, no se carga nada.
--
-- No incluye usuarios: el administrador se crea aparte (ver README).
--
-- Categorías: 1 Poleras, 2 Blusas, 3 Pantalones, 4 Palazos, 5 Vestidos
-- Sucursales: 1 Rancagua, 2 Bodega

BEGIN;


-- SUCURSALES

INSERT INTO sucursales (nombre)
VALUES
    ('Rancagua'),   -- 1
    ('Bodega');     -- 2


-- CATEGORIAS

INSERT INTO categorias (nombre)
VALUES
    ('Poleras'),      -- 1
    ('Blusas'),       -- 2
    ('Pantalones'),   -- 3
    ('Palazos'),      -- 4
    ('Vestidos');     -- 5


-- PRODUCTOS

INSERT INTO productos (
    nombre,
    descripcion,
    id_categoria,
    precio
)
VALUES
    ('Polera Oversize',           'Polera oversize de prueba',                       1, 15990),   -- 1
    ('Palazo Jeans',              'Palazo de jeans',                                 4, 24990),   -- 2
    ('Blusa Casual',              'Blusa casual de prueba',                          2, 18990),   -- 3

    -- Poleras (1)
    ('Polera Básica Algodón',     'Polera básica 100% algodón, cuello redondo',      1,  9990),   -- 4
    ('Polera Estampada Flores',   'Polera con estampado floral frontal',             1, 12990),   -- 5
    ('Polera Manga Larga Rib',    'Polera manga larga en tejido rib',                1, 14990),   -- 6

    -- Blusas (2)
    ('Blusa Gasa Manga Globo',    'Blusa de gasa liviana con manga globo',           2, 21990),   -- 7
    ('Blusa Lino Botones',        'Blusa de lino con botones al frente',             2, 23990),   -- 8
    ('Blusa Satín Cuello V',      'Blusa de satín con escote en V',                  2, 19990),   -- 9

    -- Pantalones (3)
    ('Pantalón Jeans Mom',        'Jeans tiro alto corte mom',                       3, 27990),   -- 10
    ('Pantalón Sastre Recto',     'Pantalón de vestir corte recto',                  3, 25990),   -- 11
    ('Pantalón Cargo',            'Pantalón cargo con bolsillos laterales',          3, 26990),   -- 12

    -- Palazos (4)
    ('Palazo Lino',               'Palazo de lino fresco, cintura elasticada',       4, 22990),   -- 13
    ('Palazo Estampado',          'Palazo fluido con estampado',                     4, 21990),   -- 14

    -- Vestidos (5)
    ('Vestido Midi Floral',       'Vestido midi con estampado floral',               5, 29990),   -- 15
    ('Vestido Camisero',          'Vestido camisero con cinturón',                   5, 31990),   -- 16
    ('Vestido Tejido Largo',      'Vestido largo de punto, ideal para invierno',     5, 34990);   -- 17


-- VARIANTES
-- Tallas en formato único: XL, 2XL, 3XL

INSERT INTO variantes (
    id_producto,
    talla,
    color,
    sku
)
VALUES
    (1,  'XL',  'Negro',         NULL),   -- 1
    (1,  '2XL', 'Negro',         NULL),   -- 2
    (1,  'XL',  'Rosado',        NULL),   -- 3

    (2,  '2XL', 'Celeste',       NULL),   -- 4
    (2,  'XL',  'Negro',         NULL),   -- 5

    (3,  '3XL', 'Rosado',        NULL),   -- 6

    (4,  'XL',  'Blanco',        NULL),   -- 7
    (4,  '2XL', 'Blanco',        NULL),   -- 8
    (4,  '3XL', 'Negro',         NULL),   -- 9

    (5,  'XL',  'Blanco',        NULL),   -- 10
    (5,  '2XL', 'Lila',          NULL),   -- 11

    (6,  'XL',  'Beige',         NULL),   -- 12
    (6,  '2XL', 'Café',          NULL),   -- 13

    (7,  'XL',  'Blanco',        NULL),   -- 14
    (7,  '2XL', 'Verde Agua',    NULL),   -- 15

    (8,  '2XL', 'Beige',         NULL),   -- 16
    (8,  '3XL', 'Blanco',        NULL),   -- 17

    (9,  'XL',  'Champagne',     NULL),   -- 18
    (9,  '2XL', 'Negro',         NULL),   -- 19

    (10, 'XL',  'Azul',          NULL),   -- 20
    (10, '2XL', 'Azul',          NULL),   -- 21
    (10, '3XL', 'Celeste',       NULL),   -- 22

    (11, 'XL',  'Negro',         NULL),   -- 23
    (11, '2XL', 'Gris',          NULL),   -- 24

    (12, '2XL', 'Verde Militar', NULL),   -- 25
    (12, '3XL', 'Beige',         NULL),   -- 26

    (13, 'XL',  'Beige',         NULL),   -- 27
    (13, '2XL', 'Blanco',        NULL),   -- 28

    (14, 'XL',  'Negro',         NULL),   -- 29
    (14, '3XL', 'Azul',          NULL),   -- 30

    (15, 'XL',  'Floral Rosado', NULL),   -- 31
    (15, '2XL', 'Floral Azul',   NULL),   -- 32

    (16, '2XL', 'Celeste',       NULL),   -- 33
    (16, '3XL', 'Blanco',        NULL),   -- 34

    (17, 'XL',  'Burdeo',        NULL),   -- 35
    (17, '2XL', 'Negro',         NULL);   -- 36


-- INVENTARIO
-- (id_variante, id_sucursal, stock_actual, stock_minimo)
-- Incluye casos útiles para probar:
--   stock bajo el mínimo (alertas), stock en 0 y stock_minimo NULL.

INSERT INTO inventario (
    id_variante,
    id_sucursal,
    stock_actual,
    stock_minimo
)
VALUES
    (1,  1, 15, 5),
    (1,  2, 10, 5),

    (2,  1,  8, 3),
    (2,  2, 12, 3),

    (3,  1,  6, NULL),

    (4,  1,  5, 2),
    (4,  2, 14, 2),

    (5,  2,  7, NULL),

    (6,  1,  9, 3),

    (7,  1, 20, 5),
    (7,  2, 30, 5),
    (8,  1, 18, 5),
    (8,  2, 25, 5),
    (9,  1,  3, 4),      -- bajo el mínimo

    (10, 1, 10, 3),
    (11, 1,  0, 3),      -- sin stock
    (11, 2,  8, 3),

    (12, 1,  7, 2),
    (13, 2, 11, NULL),

    (14, 1,  6, 2),
    (14, 2,  9, 2),
    (15, 1,  1, 2),      -- bajo el mínimo

    (16, 1,  5, 2),
    (17, 2,  4, NULL),

    (18, 1,  8, 3),
    (19, 1, 12, 3),
    (19, 2, 10, 3),

    (20, 1, 10, 4),
    (20, 2, 15, 4),
    (21, 1,  9, 4),
    (22, 1,  2, 4),      -- bajo el mínimo
    (22, 2,  6, 4),

    (23, 1,  7, 2),
    (24, 2,  5, 2),

    (25, 1,  4, 2),
    (26, 2,  0, 2),      -- sin stock

    (27, 1,  8, 3),
    (27, 2, 10, 3),
    (28, 1,  6, 3),

    (29, 1,  9, NULL),
    (30, 2,  7, 2),

    (31, 1,  5, 2),
    (31, 2,  8, 2),
    (32, 1,  3, 2),

    (33, 1,  4, 2),
    (34, 2,  6, 2),

    (35, 1,  2, 3),      -- bajo el mínimo
    (36, 1,  5, 2),
    (36, 2,  9, 2);

-- CLIENTES
-- Datos ficticios. RUT con dígito verificador válido (formato 12.345.678-5).

INSERT INTO clientes (
    nombre,
    rut,
    telefono,
    correo,
    direccion,
    comuna
)
VALUES
    ('Camila Rojas Fuentes', '15.832.417-2', '+56 9 6123 4501', 'camila.rojas@example.com', 'Av. Libertador 1450', 'Rancagua'),
    ('Valentina Soto Muñoz', '17.294.663-1', '+56 9 7234 5602', 'valentina.soto@example.com', 'Calle Cuevas 532', 'Rancagua'),
    ('Francisca Díaz Herrera', '13.457.809-2', '+56 9 8345 6703', 'fran.diaz@example.com', 'Pasaje Los Aromos 88', 'Machalí'),
    ('Javiera Contreras Silva', '19.083.526-K', '+56 9 9456 7804', 'javiera.contreras@example.com', 'Av. San Juan 2201', 'Machalí'),
    ('Daniela Pérez Vargas', '16.620.148-9', '+56 9 5567 8905', NULL, 'Villa Los Lagos, casa 14', 'Graneros'),
    ('María José Tapia Lagos', '12.985.331-K', '+56 9 6678 9006', 'mj.tapia@example.com', 'Calle Membrillar 640', 'Rengo'),
    ('Constanza Reyes Araya', '18.741.290-0', '+56 9 7789 0107', 'constanza.reyes@example.com', NULL, 'Doñihue'),
    ('Paula Morales Castro', '14.306.975-3', '+56 9 8890 1208', 'paula.morales@example.com', 'Av. España 975', 'Rancagua'),
    ('Catalina Núñez Bravo', '20.157.843-4', '+56 9 9901 2309', 'catalina.nunez@example.com', 'Calle Estado 310', 'San Fernando'),
    ('Fernanda Gutiérrez Pino', NULL, '+56 9 5012 3410', NULL, NULL, NULL),
    ('Ignacia Espinoza Vera', '11.873.064-K', '+56 9 6123 5611', 'ignacia.espinoza@example.com', 'Pasaje El Roble 27', 'Codegua'),
    ('Antonia Sepúlveda Ríos', '21.309.876-4', '+56 9 7234 6712', 'antonia.sepulveda@example.com', 'Av. Kennedy 1830', 'Rancagua');


COMMIT;
