import { db } from '@/db/client';
import { reservations } from '@/db/schema';
import { and, eq, inArray } from 'drizzle-orm';

// Los repositories son el ÚNICO lugar que importa Drizzle y arma queries
// (coding-standards.md). Un repository = una tabla o un agregado chico; no
// manda emails ni calcula comisiones. Esto permite testear la lógica de
// negocio de los services sin levantar Postgres.
//
// Métodos como stub para fijar la forma. Se implementan en el paso 6 del
// roadmap (flujo de reserva + hold), donde el índice anti doble-booking hace
// que un segundo insert concurrente falle en Postgres.

// Únicos estados que bloquean una mesa para un evento (ver el índice
// one_active_reservation_per_table en db/schema.ts).
const ACTIVE_RESERVATION_STATUSES = ['pending', 'confirmed'] as const;

export const reservationsRepository = {
  async findById(id: string) {
    return db.query.reservations.findFirst({
      where: eq(reservations.id, id),
    });
  },

  /** Mapa tableId -> estado, solo para las mesas con una reserva activa en ese evento. */
  async findActiveStatusesByEvent(eventId: string) {
    const activeReservations = await db.query.reservations.findMany({
      where: and(
        eq(reservations.eventId, eventId),
        inArray(reservations.status, [...ACTIVE_RESERVATION_STATUSES]),
      ),
      columns: { tableId: true, status: true },
    });

    return new Map<string, (typeof ACTIVE_RESERVATION_STATUSES)[number]>(
      activeReservations.map((reservation) => [
        reservation.tableId,
        reservation.status as (typeof ACTIVE_RESERVATION_STATUSES)[number],
      ]),
    );
  },

  // create(...), expireHolds(...), confirm(...) — pendientes.
};
