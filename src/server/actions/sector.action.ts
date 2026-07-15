'use server';

import {
  createSectorSchema,
  updateSectorSchema,
  deleteSectorSchema,
} from '@/lib/validation/sector';
import { getVenueAdminUserId } from '@/server/auth/require-venue-admin';
import { sectorsRepository } from '@/server/repositories/sectors.repository';
import { ok, fail, type ActionResult } from '@/lib/types/action-result';

// Server Actions de sectores (panel de admin). Orquestan: validan con zod,
// autorizan contra venue_memberships y delegan al repository. No lanzan hacia
// el cliente — devuelven un ActionResult tipado.

type SectorRow = NonNullable<Awaited<ReturnType<typeof sectorsRepository.create>>>;

// commission_rate se persiste como numeric(4,3): fracción con 3 decimales.
const COMMISSION_DECIMALS = 3;
const formatCommission = (rate: number) => rate.toFixed(COMMISSION_DECIMALS);

export async function createSectorAction(
  input: unknown,
): Promise<ActionResult<SectorRow>> {
  const parsed = createSectorSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }

  const { venueId, name, commissionRate, colorHex } = parsed.data;
  if (!(await getVenueAdminUserId(venueId))) return fail('No autorizado');

  const sector = await sectorsRepository.create({
    venueId,
    name,
    commissionRate: formatCommission(commissionRate),
    colorHex: colorHex ?? null,
  });
  if (!sector) return fail('No se pudo crear el sector');
  return ok(sector);
}

export async function updateSectorAction(
  input: unknown,
): Promise<ActionResult<SectorRow>> {
  const parsed = updateSectorSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }

  const { sectorId, name, commissionRate, colorHex } = parsed.data;
  const sector = await sectorsRepository.findById(sectorId);
  if (!sector) return fail('Sector no encontrado');
  if (!(await getVenueAdminUserId(sector.venueId))) return fail('No autorizado');

  const updated = await sectorsRepository.update(sectorId, {
    name,
    commissionRate: formatCommission(commissionRate),
    colorHex: colorHex ?? null,
  });
  if (!updated) return fail('Sector no encontrado');
  return ok(updated);
}

export async function deleteSectorAction(
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = deleteSectorSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }

  const sector = await sectorsRepository.findById(parsed.data.sectorId);
  if (!sector) return fail('Sector no encontrado');
  if (!(await getVenueAdminUserId(sector.venueId))) return fail('No autorizado');

  try {
    await sectorsRepository.delete(parsed.data.sectorId);
  } catch {
    // FK restrict: tables.sector_id impide borrar un sector con mesas.
    return fail('No se puede borrar: el sector tiene mesas. Borralas primero.');
  }
  return ok(null);
}
