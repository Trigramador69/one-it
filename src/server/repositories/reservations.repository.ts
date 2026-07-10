import { db } from '@/db/client';
import { reservations } from '@/db/schema';
import { eq } from 'drizzle-orm';

// Los repositories son el ÚNICO lugar que importa Drizzle y arma queries
// (coding-standards.md). Un repository = una tabla o un agregado chico; no
// manda emails ni calcula comisiones. Esto permite testear la lógica de
// negocio de los services sin levantar Postgres.
//
// Métodos como stub para fijar la forma. Se implementan en el paso 6 del
// roadmap (flujo de reserva + hold), donde el índice anti doble-booking hace
// que un segundo insert concurrente falle en Postgres.

export const reservationsRepository = {
  async findById(id: string) {
    return db.query.reservations.findFirst({
      where: eq(reservations.id, id),
    });
  },

  // create(...), expireHolds(...), confirm(...) — pendientes.
};
