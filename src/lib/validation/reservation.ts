import { z } from 'zod';

// Schemas de zod para validar lo que llega del cliente en el borde (Server
// Actions / route handlers). Nunca se confía en los tipos de TS solos.
//
// Nota de seguridad: el payload solo trae IDENTIFICADORES. price y
// commissionRate NO se aceptan del cliente — se leen del servidor
// (tables.base_price, sectors.commission_rate). Ver security.md.

export const createReservationSchema = z.object({
  eventId: z.string().uuid(),
  tableId: z.string().uuid(),
  guestCount: z.number().int().positive().max(50),
  rrppCode: z.string().trim().min(1).max(20).optional(),
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>;
