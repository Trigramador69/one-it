import { db } from '@/db/client';
import { reservations } from '@/db/schema';
import { and, eq, inArray } from 'drizzle-orm';

// Los repositories son el ÚNICO lugar que importa Drizzle y arma queries
// (coding-standards.md). Un repository = una tabla o un agregado chico; no
// manda emails ni calcula comisiones. Esto permite testear la lógica de
// negocio de los services sin levantar Postgres.
//
// expireHolds no tiene método acá: lo corre pg_cron directo en Postgres
// (db/sql/0002_pg_cron_expire_holds.sql), sin pasar por la app.

// Únicos estados que bloquean una mesa para un evento (ver el índice
// one_active_reservation_per_table en db/schema.ts).
const ACTIVE_RESERVATION_STATUSES = ['pending', 'confirmed'] as const;

// Código de Postgres para "unique_violation" (ver postgres-js / PostgreSQL
// error codes). Es el único chequeo de disponibilidad: no se reimplementa en
// JS, se deja que el índice único parcial rechace el segundo insert.
const UNIQUE_VIOLATION_ERROR_CODE = '23505';

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === UNIQUE_VIOLATION_ERROR_CODE
  );
}

export interface CreateReservationInput {
  eventId: string;
  tableId: string;
  userId: string;
  guestCount: number;
  price: string;
  holdExpiresAt: Date;
}

export const reservationsRepository = {
  async findById(id: string) {
    return db.query.reservations.findFirst({
      where: eq(reservations.id, id),
    });
  },

  /**
   * Crea el hold de una mesa (status='pending'). Si ya hay una reserva activa
   * para ese evento+mesa, el índice one_active_reservation_per_table rechaza
   * el insert en Postgres — acá solo se traduce ese rechazo a `null`, nunca se
   * revalida la disponibilidad en JS antes de insertar (flows.md).
   */
  async create(input: CreateReservationInput) {
    try {
      const [created] = await db
        .insert(reservations)
        .values({
          eventId: input.eventId,
          tableId: input.tableId,
          userId: input.userId,
          guestCount: input.guestCount,
          price: input.price,
          status: 'pending',
          holdExpiresAt: input.holdExpiresAt,
        })
        .returning();
      return created;
    } catch (error) {
      if (isUniqueViolation(error)) return null;
      throw error;
    }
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

  // confirm(...) — pendiente (Fase 5, lo dispara el webhook de pagos).
};
