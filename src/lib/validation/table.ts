import { z } from 'zod';

// Validación de los formularios de mesa del panel de admin (borde: Server
// Actions). basePrice lo define el admin (config del boliche); no confundir con
// el flujo de cliente, donde el precio se lee del servidor.

// Posición del hotspot sobre el croquis, en % (0-100). numeric(5,2).
const percent = z
  .number()
  .min(0, 'Fuera del croquis')
  .max(100, 'Fuera del croquis');

const label = z.string().trim().min(1, 'La etiqueta es obligatoria').max(20);
const capacity = z.number().int().min(1, 'Mínimo 1').max(50, 'Máximo 50');
const basePrice = z.number().min(0, 'El precio no puede ser negativo');

export const createTableSchema = z.object({
  venueId: z.string().uuid(),
  sectorId: z.string().uuid(),
  label,
  capacity,
  basePrice,
  posX: percent,
  posY: percent,
});

export const updateTableSchema = z.object({
  tableId: z.string().uuid(),
  sectorId: z.string().uuid(),
  label,
  capacity,
  basePrice,
  isActive: z.boolean(),
});

export const updateTablePositionSchema = z.object({
  tableId: z.string().uuid(),
  posX: percent,
  posY: percent,
});

export const deleteTableSchema = z.object({
  tableId: z.string().uuid(),
});

export type CreateTableInput = z.infer<typeof createTableSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;
