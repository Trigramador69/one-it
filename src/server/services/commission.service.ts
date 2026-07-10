// CommissionService — única responsabilidad: calcular comisiones de RRPP.
// No manda emails, no toca la base. Función pura y testeable (ver
// commission.service.test.ts).

/** Redondea a 2 decimales evitando el drift binario de los floats. */
function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Calcula el monto de comisión de una reserva.
 * @param price precio de la reserva (>= 0)
 * @param commissionRate fracción del sector (0.10 = 10%, 0.15 = 15%)
 */
export function calculateCommission(price: number, commissionRate: number): number {
  if (price < 0) {
    throw new Error('El precio no puede ser negativo');
  }
  if (commissionRate < 0 || commissionRate > 1) {
    throw new Error('commissionRate debe estar entre 0 y 1');
  }
  return roundMoney(price * commissionRate);
}
