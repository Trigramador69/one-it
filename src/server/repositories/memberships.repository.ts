import { db } from '@/db/client';
import { venueMemberships } from '@/db/schema';
import { and, eq } from 'drizzle-orm';

// Repository de venue_memberships. Resuelve "qué boliches puede administrar un
// usuario" — la base del scope del panel de admin (security.md). Único lugar
// que arma queries de esta tabla.
export const membershipsRepository = {
  /** Membership del usuario en un venue puntual, o undefined si no tiene. */
  async findByUserAndVenue(userId: string, venueId: string) {
    return db.query.venueMemberships.findFirst({
      where: and(
        eq(venueMemberships.userId, userId),
        eq(venueMemberships.venueId, venueId),
      ),
    });
  },

  /**
   * ¿El usuario es super_admin (team ONE)? Un super_admin ve/administra todos
   * los boliches sin importar venue_memberships puntuales (architecture.md).
   */
  async isSuperAdmin(userId: string) {
    const membership = await db.query.venueMemberships.findFirst({
      where: and(
        eq(venueMemberships.userId, userId),
        eq(venueMemberships.role, 'super_admin'),
      ),
    });
    return Boolean(membership);
  },
};
