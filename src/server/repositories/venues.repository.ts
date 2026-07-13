import { db } from '@/db/client';
import { venues } from '@/db/schema';
import { and, eq } from 'drizzle-orm';

// Repository de venues (boliches). Único lugar que arma queries de esta tabla.
export const venuesRepository = {
  /** Boliche activo por slug, o undefined si no existe / está inactivo. */
  async findActiveBySlug(slug: string) {
    return db.query.venues.findFirst({
      where: and(eq(venues.slug, slug), eq(venues.isActive, true)),
    });
  },
};
