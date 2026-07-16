'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createReservationSchema } from '@/lib/validation/reservation';
import { eventsRepository } from '@/server/repositories/events.repository';
import { tablesRepository } from '@/server/repositories/tables.repository';
import { reservationsRepository } from '@/server/repositories/reservations.repository';
import { HOLD_DURATION_MINUTES } from '@/lib/config';
import { ok, fail, type ActionResult } from '@/lib/types/action-result';

const MINUTE_IN_MS = 60_000;

type ReservationRow = NonNullable<Awaited<ReturnType<typeof reservationsRepository.create>>>;

// Server Action de reserva (Fase 4, flows.md). Orquesta: valida con zod,
// exige sesión, revalida que la mesa pertenece al venue del evento (nunca se
// confía en IDs sueltos del cliente, security.md) y lee el precio de
// tables.base_price en el servidor. La disponibilidad NO se chequea acá: se
// deja que el índice anti doble-booking la rechace en Postgres.
export async function createReservationAction(
  input: unknown,
): Promise<ActionResult<ReservationRow>> {
  const parsed = createReservationSchema.safeParse(input);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Datos inválidos');
  }
  const { eventId, tableId, guestCount } = parsed.data;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail('Iniciá sesión para reservar');

  const event = await eventsRepository.findById(eventId);
  if (!event) return fail('Evento no encontrado');

  const table = await tablesRepository.findById(tableId);
  if (!table || table.venueId !== event.venueId) {
    return fail('Esa mesa no pertenece a este evento');
  }
  if (!table.isActive) return fail('Mesa no disponible');

  const holdExpiresAt = new Date(Date.now() + HOLD_DURATION_MINUTES * MINUTE_IN_MS);

  const created = await reservationsRepository.create({
    eventId,
    tableId,
    userId: user.id,
    guestCount,
    price: table.basePrice,
    holdExpiresAt,
  });

  if (!created) return fail('Esa mesa ya no está disponible. Elegí otra.');
  return ok(created);
}
