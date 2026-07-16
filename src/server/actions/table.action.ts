'use server';

import {
  createTableSchema,
  updateTableSchema,
  updateTablePositionSchema,
  deleteTableSchema,
} from '@/lib/validation/table';
import { getVenueAdminUserId } from '@/server/auth/require-venue-admin';
import { sectorsRepository } from '@/server/repositories/sectors.repository';
import { tablesRepository } from '@/server/repositories/tables.repository';
import { ok, fail, type ActionResult } from '@/lib/types/action-result';

// Server Actions de mesas (panel de admin). Validan con zod, autorizan contra
// venue_memberships y verifican que cada recurso pertenece al venue antes de
// tocarlo. No lanzan hacia el cliente — devuelven un ActionResult tipado.

type TableRow = NonNullable<Awaited<ReturnType<typeof tablesRepository.create>>>;

// base_price = numeric(10,2); pos_x/pos_y = numeric(5,2).
const formatMoney = (amount: number) => amount.toFixed(2);
const formatPercent = (value: number) => value.toFixed(2);

export async function createTableAction(
  input: unknown,
): Promise<ActionResult<TableRow>> {
  const parsed = createTableSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }

  const { venueId, sectorId, label, capacity, basePrice, posX, posY } = parsed.data;
  if (!(await getVenueAdminUserId(venueId))) return fail('No autorizado');

  const sector = await sectorsRepository.findById(sectorId);
  if (!sector || sector.venueId !== venueId) return fail('Sector inválido');

  const table = await tablesRepository.create({
    venueId,
    sectorId,
    label,
    capacity,
    basePrice: formatMoney(basePrice),
    posX: formatPercent(posX),
    posY: formatPercent(posY),
    isActive: true,
  });
  if (!table) return fail('No se pudo crear la mesa');
  return ok(table);
}

export async function updateTableAction(
  input: unknown,
): Promise<ActionResult<TableRow>> {
  const parsed = updateTableSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }

  const { tableId, sectorId, label, capacity, basePrice, isActive } = parsed.data;
  const table = await tablesRepository.findById(tableId);
  if (!table) return fail('Mesa no encontrada');
  if (!(await getVenueAdminUserId(table.venueId))) return fail('No autorizado');

  // El sector destino debe ser del mismo venue que la mesa.
  const sector = await sectorsRepository.findById(sectorId);
  if (!sector || sector.venueId !== table.venueId) return fail('Sector inválido');

  const updated = await tablesRepository.update(tableId, {
    sectorId,
    label,
    capacity,
    basePrice: formatMoney(basePrice),
    posX: table.posX, // la posición se edita por separado (drag)
    posY: table.posY,
    isActive,
  });
  if (!updated) return fail('Mesa no encontrada');
  return ok(updated);
}

export async function updateTablePositionAction(
  input: unknown,
): Promise<ActionResult<TableRow>> {
  const parsed = updateTablePositionSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }

  const { tableId, posX, posY } = parsed.data;
  const table = await tablesRepository.findById(tableId);
  if (!table) return fail('Mesa no encontrada');
  if (!(await getVenueAdminUserId(table.venueId))) return fail('No autorizado');

  const updated = await tablesRepository.updatePosition(
    tableId,
    formatPercent(posX),
    formatPercent(posY),
  );
  if (!updated) return fail('Mesa no encontrada');
  return ok(updated);
}

export async function deleteTableAction(
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = deleteTableSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }

  const table = await tablesRepository.findById(parsed.data.tableId);
  if (!table) return fail('Mesa no encontrada');
  if (!(await getVenueAdminUserId(table.venueId))) return fail('No autorizado');

  try {
    await tablesRepository.delete(parsed.data.tableId);
  } catch {
    // FK restrict: reservations.table_id impide borrar una mesa con reservas.
    return fail('No se puede borrar: la mesa tiene reservas.');
  }
  return ok(null);
}
