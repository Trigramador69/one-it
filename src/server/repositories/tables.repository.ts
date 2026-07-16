import { db } from '@/db/client';
import { tables } from '@/db/schema';
import { and, asc, eq } from 'drizzle-orm';

// Repository de tables (mesas). Único lugar que arma queries de esta tabla. Los
// montos/posiciones numéricos viajan como string ya formateado — la Server
// Action los normaliza antes de llegar acá.
export interface TableWriteInput {
  sectorId: string;
  label: string;
  capacity: number;
  basePrice: string;
  posX: string;
  posY: string;
  isActive: boolean;
}

export const tablesRepository = {
  /** Mesas activas de un venue, con su sector, para dibujar el mapa. */
  async findActiveByVenue(venueId: string) {
    return db.query.tables.findMany({
      where: and(eq(tables.venueId, venueId), eq(tables.isActive, true)),
      with: { sector: true },
    });
  },

  /** Todas las mesas de un venue (incluidas inactivas), para el panel de admin. */
  findByVenueForAdmin(venueId: string) {
    return db.query.tables.findMany({
      where: eq(tables.venueId, venueId),
      with: { sector: true },
      orderBy: asc(tables.label),
    });
  },

  /** Una mesa por id (para autorizar que pertenece al venue). */
  findById(tableId: string) {
    return db.query.tables.findFirst({ where: eq(tables.id, tableId) });
  },

  async create(input: TableWriteInput & { venueId: string }) {
    const [created] = await db.insert(tables).values(input).returning();
    return created;
  },

  async update(tableId: string, input: TableWriteInput) {
    const [updated] = await db
      .update(tables)
      .set(input)
      .where(eq(tables.id, tableId))
      .returning();
    return updated;
  },

  /** Actualiza solo la posición del hotspot (drag en el editor visual). */
  async updatePosition(tableId: string, posX: string, posY: string) {
    const [updated] = await db
      .update(tables)
      .set({ posX, posY })
      .where(eq(tables.id, tableId))
      .returning();
    return updated;
  },

  async delete(tableId: string) {
    await db.delete(tables).where(eq(tables.id, tableId));
  },
};
