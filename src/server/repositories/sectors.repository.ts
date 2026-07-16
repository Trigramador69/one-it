import { db } from '@/db/client';
import { sectors } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';

// Repository de sectors. Único lugar que arma queries de esta tabla. Los montos
// numéricos (commission_rate) viajan como string ya formateado — la Server
// Action los normaliza antes de llegar acá.
export interface SectorWriteInput {
  name: string;
  commissionRate: string;
  colorHex: string | null;
}

export const sectorsRepository = {
  /** Sectores de un venue, ordenados por nombre. */
  findByVenue(venueId: string) {
    return db.query.sectors.findMany({
      where: eq(sectors.venueId, venueId),
      orderBy: asc(sectors.name),
    });
  },

  /** Un sector por id (para autorizar que pertenece al venue). */
  findById(sectorId: string) {
    return db.query.sectors.findFirst({ where: eq(sectors.id, sectorId) });
  },

  async create(input: SectorWriteInput & { venueId: string }) {
    const [created] = await db.insert(sectors).values(input).returning();
    return created;
  },

  async update(sectorId: string, input: SectorWriteInput) {
    const [updated] = await db
      .update(sectors)
      .set(input)
      .where(eq(sectors.id, sectorId))
      .returning();
    return updated;
  },

  async delete(sectorId: string) {
    await db.delete(sectors).where(eq(sectors.id, sectorId));
  },
};
