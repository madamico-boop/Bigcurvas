-- Agrega a "ventas" las columnas que usa el backend
-- para el cobro y la anulación de ventas.
-- Se puede ejecutar varias veces sin problema.

ALTER TABLE ventas
    ADD COLUMN IF NOT EXISTS fecha_pago TIMESTAMP,
    ADD COLUMN IF NOT EXISTS anulada BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS fecha_anulacion TIMESTAMP,
    ADD COLUMN IF NOT EXISTS motivo_anulacion TEXT,
    ADD COLUMN IF NOT EXISTS id_usuario_anulacion INTEGER
        REFERENCES usuarios(id_usuario);

-- Las ventas ya pagadas toman su fecha de venta como fecha de pago.
UPDATE ventas
SET fecha_pago = fecha
WHERE estado_pago = 'Pagado'
  AND fecha_pago IS NULL;
