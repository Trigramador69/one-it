import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { events, profiles, reservations, sectors, tables, venues } from '@/db/schema';
import { reservationsRepository } from './reservations.repository';

// Test de integración (coding-standards.md): la garantía anti doble-booking
// vive en el índice único parcial one_active_reservation_per_table
// (db/schema.ts), no en código de aplicación — así que la única forma
// honesta de probarla es contra Postgres real, no con un mock.
//
// Arma su propio venue/sector/mesa/evento/usuarios descartables y los borra
// al final, para no tocar los datos sembrados de one-club.
describe('reservationsRepository.create — anti double-booking', () => {
  let venueId: string;
  let tableId: string;
  let eventId: string;
  let userAId: string;
  let userBId: string;

  beforeAll(async () => {
    const [venue] = await db
      .insert(venues)
      .values({ slug: `test-venue-${randomUUID()}`, name: 'Test venue', isActive: true })
      .returning();
    if (!venue) throw new Error('Setup failed: venue not created');
    venueId = venue.id;

    const [sector] = await db
      .insert(sectors)
      .values({ venueId, name: 'Test sector' })
      .returning();
    if (!sector) throw new Error('Setup failed: sector not created');

    const [table] = await db
      .insert(tables)
      .values({
        venueId,
        sectorId: sector.id,
        label: 'T1',
        basePrice: '100.00',
        posX: '50.00',
        posY: '50.00',
      })
      .returning();
    if (!table) throw new Error('Setup failed: table not created');
    tableId = table.id;

    const [event] = await db
      .insert(events)
      .values({ venueId, name: 'Test event', eventDate: new Date() })
      .returning();
    if (!event) throw new Error('Setup failed: event not created');
    eventId = event.id;

    const [userA] = await db
      .insert(profiles)
      .values({ id: randomUUID(), fullName: 'Test A', email: `a-${randomUUID()}@test.local` })
      .returning();
    const [userB] = await db
      .insert(profiles)
      .values({ id: randomUUID(), fullName: 'Test B', email: `b-${randomUUID()}@test.local` })
      .returning();
    if (!userA || !userB) throw new Error('Setup failed: users not created');
    userAId = userA.id;
    userBId = userB.id;
  });

  afterAll(async () => {
    await db.delete(reservations).where(eq(reservations.eventId, eventId));
    await db.delete(events).where(eq(events.id, eventId));
    await db.delete(tables).where(eq(tables.venueId, venueId));
    await db.delete(sectors).where(eq(sectors.venueId, venueId));
    await db.delete(profiles).where(eq(profiles.id, userAId));
    await db.delete(profiles).where(eq(profiles.id, userBId));
    await db.delete(venues).where(eq(venues.id, venueId));
  });

  it('lets exactly one of two concurrent holds on the same table win', async () => {
    const holdExpiresAt = new Date(Date.now() + 15 * 60_000);
    const basePayload = { eventId, tableId, guestCount: 2, price: '100.00', holdExpiresAt };

    const [resultA, resultB] = await Promise.all([
      reservationsRepository.create({ ...basePayload, userId: userAId }),
      reservationsRepository.create({ ...basePayload, userId: userBId }),
    ]);

    const succeeded = [resultA, resultB].filter((result) => result !== null && result !== undefined);
    const rejected = [resultA, resultB].filter((result) => result === null);

    expect(succeeded).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(succeeded[0]?.status).toBe('pending');
  });
});
