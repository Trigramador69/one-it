// Constantes de negocio. Nada de números mágicos sueltos en el código
// (coding-standards.md): el tiempo de hold, comisiones por defecto y tamaños
// de página viven acá con nombre.

/** Minutos que dura el hold de una mesa antes de que pg_cron la expire. */
export const HOLD_DURATION_MINUTES = 15;

/** Comisión por defecto de un sector si no se especifica otra (0.10 = 10%). */
export const DEFAULT_COMMISSION_RATE = 0.1;

/** Filas por página en listados de admin (reservas, vouchers, etc.). */
export const LISTING_PAGE_SIZE = 25;

/** Moneda por defecto de los cobros. */
export const DEFAULT_CURRENCY = 'BOB';
