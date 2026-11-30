-- Normaliza el significado de subtotal/descuento en ventas existentes.
-- subtotal = precio bruto antes de descuentos por prenda
-- descuento_monto = suma de descuentos aplicados en detalle_venta
-- total se conserva tal como fue registrado.

BEGIN;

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

COMMIT;
