import { z } from 'zod';

// Validación de los formularios de sector del panel de admin (borde: Server
// Actions). A diferencia del flujo de cliente, acá commissionRate SÍ lo define
// el admin — es configuración del boliche, no un dato que manda un comprador.

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

// commission_rate se guarda como fracción (0.10 = 10%). numeric(4,3) → máx 9.999.
const commissionRate = z
  .number()
  .min(0, 'La comisión no puede ser negativa')
  .max(1, 'La comisión no puede superar el 100%');

const colorHex = z
  .string()
  .regex(HEX_COLOR, 'Color inválido (formato #RRGGBB)')
  .nullable()
  .optional();

export const createSectorSchema = z.object({
  venueId: z.string().uuid(),
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(80),
  commissionRate,
  colorHex,
});

export const updateSectorSchema = z.object({
  sectorId: z.string().uuid(),
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(80),
  commissionRate,
  colorHex,
});

export const deleteSectorSchema = z.object({
  sectorId: z.string().uuid(),
});

export type CreateSectorInput = z.infer<typeof createSectorSchema>;
export type UpdateSectorInput = z.infer<typeof updateSectorSchema>;
