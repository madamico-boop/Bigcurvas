-- =========================================
-- BASE DE DATOS BIGCURVAS
-- Esquema completo
-- =========================================
--
-- Crea todas las tablas que usa el sistema.
-- Ejecutar primero este archivo y luego datos_iniciales.sql
-- sobre una base de datos vacía (por ejemplo bigcurvas_db).
--
-- Se puede ejecutar más de una vez sin problema:
-- las tablas e índices que ya existen no se modifican.
-- Todo corre en una transacción: si algo falla, no se aplica nada.

BEGIN;


-- =========================
-- USUARIOS
-- =========================

CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(50) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);


-- =========================
-- CLIENTES
-- =========================

CREATE TABLE IF NOT EXISTS clientes (
    id_cliente SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    rut VARCHAR(20) UNIQUE,
    telefono VARCHAR(30),
    correo VARCHAR(150),
    direccion VARCHAR(255),
    comuna VARCHAR(100),
    activo BOOLEAN NOT NULL DEFAULT TRUE
);


-- =========================
-- CATEGORIAS
-- =========================

CREATE TABLE IF NOT EXISTS categorias (
    id_categoria SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);


-- =========================
-- PRODUCTOS
-- =========================

CREATE TABLE IF NOT EXISTS productos (
    id_producto SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    id_categoria INTEGER NOT NULL,
    precio NUMERIC(10, 2) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,

    FOREIGN KEY (id_categoria)
        REFERENCES categorias(id_categoria)
);


-- =========================
-- FOTOS DE PRODUCTOS
-- =========================
-- Una foto por producto, guardada en la base (no en una carpeta)
-- para que viaje junto con los respaldos de la base de datos.
-- El navegador la achica antes de subirla (máx. 800 px).

CREATE TABLE IF NOT EXISTS producto_imagenes (
    id_producto INTEGER PRIMARY KEY
        REFERENCES productos(id_producto) ON DELETE CASCADE,
    datos BYTEA NOT NULL,
    tipo VARCHAR(30) NOT NULL
        CHECK (tipo IN ('image/jpeg', 'image/png', 'image/webp')),
    actualizada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- =========================
-- VARIANTES
-- =========================
-- Tallas en formato único: XL, 2XL, 3XL...
-- (el backend normaliza XXL -> 2XL al guardar)

CREATE TABLE IF NOT EXISTS variantes (
    id_variante SERIAL PRIMARY KEY,
    id_producto INTEGER NOT NULL,
    talla VARCHAR(20) NOT NULL,
    color VARCHAR(50) NOT NULL,
    sku VARCHAR(100) UNIQUE,

    FOREIGN KEY (id_producto)
        REFERENCES productos(id_producto),

    UNIQUE (id_producto, talla, color)
);


-- =========================
-- SUCURSALES
-- =========================

CREATE TABLE IF NOT EXISTS sucursales (
    id_sucursal SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE
);


-- =========================
-- INVENTARIO
-- =========================

CREATE TABLE IF NOT EXISTS inventario (
    id_inventario SERIAL PRIMARY KEY,
    id_variante INTEGER NOT NULL,
    id_sucursal INTEGER NOT NULL,
    stock_actual INTEGER NOT NULL DEFAULT 0,
    stock_minimo INTEGER,

    FOREIGN KEY (id_variante)
        REFERENCES variantes(id_variante),

    FOREIGN KEY (id_sucursal)
        REFERENCES sucursales(id_sucursal),

    UNIQUE (id_variante, id_sucursal),

    CHECK (stock_actual >= 0),
    CHECK (stock_minimo IS NULL OR stock_minimo >= 0)
);


-- =========================
-- VENTAS
-- =========================

CREATE TABLE IF NOT EXISTS ventas (
    id_venta SERIAL PRIMARY KEY,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario INTEGER NOT NULL,
    id_cliente INTEGER,
    id_sucursal INTEGER NOT NULL,
    canal VARCHAR(50) NOT NULL,
    estado_pago VARCHAR(50),

    -- subtotal = suma bruta de las prendas antes de descuentos
    -- descuento_monto = suma de descuentos aplicados por prenda
    -- total = subtotal - descuento_monto
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
    descuento_porcentaje NUMERIC(5, 2) NOT NULL DEFAULT 0,
    descuento_monto NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total NUMERIC(10, 2) NOT NULL DEFAULT 0,

    -- Efectivo, Transferencia o Tarjeta (vacío mientras está pendiente)
    metodo_pago VARCHAR(30),
    observaciones TEXT,

    -- Cobro y anulación
    fecha_pago TIMESTAMP,
    anulada BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_anulacion TIMESTAMP,
    motivo_anulacion TEXT,
    id_usuario_anulacion INTEGER,

    FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario),

    FOREIGN KEY (id_usuario_anulacion)
        REFERENCES usuarios(id_usuario),

    FOREIGN KEY (id_cliente)
        REFERENCES clientes(id_cliente),

    FOREIGN KEY (id_sucursal)
        REFERENCES sucursales(id_sucursal),

    CHECK (subtotal >= 0),
    CHECK (descuento_porcentaje >= 0 AND descuento_porcentaje <= 100),
    CHECK (descuento_monto >= 0),
    CHECK (
        metodo_pago IS NULL
        OR metodo_pago IN ('Efectivo', 'Transferencia', 'Tarjeta')
    )
);

-- Bases creadas con una versión anterior de este archivo:
-- agrega las columnas que falten (si ya existen, no hace nada)
ALTER TABLE ventas
    ADD COLUMN IF NOT EXISTS subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (subtotal >= 0),
    ADD COLUMN IF NOT EXISTS descuento_porcentaje NUMERIC(5, 2) NOT NULL DEFAULT 0
        CHECK (descuento_porcentaje >= 0 AND descuento_porcentaje <= 100),
    ADD COLUMN IF NOT EXISTS descuento_monto NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (descuento_monto >= 0),
    ADD COLUMN IF NOT EXISTS metodo_pago VARCHAR(30)
        CHECK (
            metodo_pago IS NULL
            OR metodo_pago IN ('Efectivo', 'Transferencia', 'Tarjeta')
        ),
    ADD COLUMN IF NOT EXISTS observaciones TEXT,
    ADD COLUMN IF NOT EXISTS fecha_pago TIMESTAMP,
    ADD COLUMN IF NOT EXISTS anulada BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS fecha_anulacion TIMESTAMP,
    ADD COLUMN IF NOT EXISTS motivo_anulacion TEXT,
    ADD COLUMN IF NOT EXISTS id_usuario_anulacion INTEGER
        REFERENCES usuarios(id_usuario);

CREATE INDEX IF NOT EXISTS idx_ventas_fecha
    ON ventas (fecha);

CREATE INDEX IF NOT EXISTS idx_ventas_sucursal
    ON ventas (id_sucursal);


-- =========================
-- DETALLE DE VENTA
-- =========================

CREATE TABLE IF NOT EXISTS detalle_venta (
    id_detalle SERIAL PRIMARY KEY,
    id_venta INTEGER NOT NULL,
    id_variante INTEGER NOT NULL,
    cantidad INTEGER NOT NULL,
    precio_unitario NUMERIC(10, 2) NOT NULL,

    -- Descuento de esta prenda (sobre cantidad x precio).
    -- Lo cobrado por la línea = cantidad x precio - descuento_monto
    descuento_porcentaje NUMERIC(5, 2) NOT NULL DEFAULT 0,
    descuento_monto NUMERIC(10, 2) NOT NULL DEFAULT 0,

    FOREIGN KEY (id_venta)
        REFERENCES ventas(id_venta),

    FOREIGN KEY (id_variante)
        REFERENCES variantes(id_variante),

    CHECK (cantidad > 0),
    CHECK (precio_unitario >= 0),
    CHECK (descuento_porcentaje >= 0 AND descuento_porcentaje <= 100),
    CHECK (descuento_monto >= 0 AND descuento_monto <= cantidad * precio_unitario)
);

-- Bases anteriores: agrega el descuento por prenda si falta
ALTER TABLE detalle_venta
    ADD COLUMN IF NOT EXISTS descuento_porcentaje NUMERIC(5, 2) NOT NULL DEFAULT 0
        CHECK (descuento_porcentaje >= 0 AND descuento_porcentaje <= 100),
    ADD COLUMN IF NOT EXISTS descuento_monto NUMERIC(10, 2) NOT NULL DEFAULT 0
        CHECK (descuento_monto >= 0);

CREATE INDEX IF NOT EXISTS idx_detalle_venta_venta
    ON detalle_venta (id_venta);

CREATE INDEX IF NOT EXISTS idx_detalle_venta_variante
    ON detalle_venta (id_variante);

-- Normaliza subtotal y descuentos desde el detalle de cada venta.
-- Es idempotente y mantiene el modelo: bruto - descuentos por prenda = total.
UPDATE ventas v
SET
    subtotal = d.subtotal_bruto,
    descuento_porcentaje = 0,
    descuento_monto = d.descuentos
FROM (
    SELECT
        id_venta,
        SUM(cantidad * precio_unitario) AS subtotal_bruto,
        SUM(descuento_monto) AS descuentos
    FROM detalle_venta
    GROUP BY id_venta
) d
WHERE d.id_venta = v.id_venta;

-- Ventas pagadas antiguas sin fecha de pago: se usa la fecha de la venta
UPDATE ventas
SET fecha_pago = fecha
WHERE estado_pago = 'Pagado'
  AND fecha_pago IS NULL;


-- =========================
-- MOVIMIENTOS DE STOCK
-- =========================
-- Historial de cada cambio de stock.
-- Es obligatoria: registrar una venta escribe aquí.

CREATE TABLE IF NOT EXISTS movimientos_stock (
    id_movimiento SERIAL PRIMARY KEY,
    id_variante INTEGER NOT NULL
        REFERENCES variantes(id_variante),
    id_sucursal INTEGER NOT NULL
        REFERENCES sucursales(id_sucursal),

    -- Ajuste manual, Venta, Anulación de venta,
    -- Stock inicial o Edición de variante
    tipo VARCHAR(30) NOT NULL,

    stock_anterior INTEGER NOT NULL,
    stock_nuevo INTEGER NOT NULL,

    motivo TEXT,
    id_usuario INTEGER
        REFERENCES usuarios(id_usuario),
    id_venta INTEGER
        REFERENCES ventas(id_venta),

    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_movimientos_variante_sucursal
    ON movimientos_stock (id_variante, id_sucursal, fecha DESC);

CREATE INDEX IF NOT EXISTS idx_movimientos_fecha
    ON movimientos_stock (fecha DESC);


COMMIT;
