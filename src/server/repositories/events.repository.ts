import { db } from '@/db/client';
import { events } from '@/db/schema';
import { and, asc, eq, gte } from 'drizzle-orm';

// Repository de events. Único lugar que arma queries de esta tabla.
export const eventsRepository = {
  /** Un evento por id (para validar que una mesa pertenece a su venue antes de reservar). */
  async findById(id: string) {
    return db.query.events.findFirst({ where: eq(events.id, id) });
  },

  /** Próximo evento activo de un venue, o undefined si no tiene ninguno agendado. */
  async findNextActiveByVenue(venueId: string) {
    return db.query.events.findFirst({
      where: and(
        eq(events.venueId, venueId),
        eq(events.isActive, true),
        gte(events.eventDate, new Date()),
      ),
      orderBy: asc(events.eventDate),
    });
  },
};
