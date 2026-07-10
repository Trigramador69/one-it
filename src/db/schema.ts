import {
  pgTable,
  pgEnum,
  uuid,
  text,
  varchar,
  integer,
  numeric,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

// ============================================================
// ENUMS
// ============================================================

export const membershipRoleEnum = pgEnum('membership_role', [
  'super_admin',   // equipo ONE, ve todos los boliches
  'venue_admin',   // socio, scoped a sus boliches vía venue_memberships
  'door_staff',    // valida QRs en la puerta de un boliche
]);

export const reservationStatusEnum = pgEnum('reservation_status', [
  'pending',      // mesa tomada, esperando pago, con hold_expires_at
  'confirmed',    // pago exitoso
  'expired',      // se venció el hold sin pago (job de pg_cron la marca así)
  'cancelled',    // cancelada manualmente
  'checked_in',   // el cliente ya ingresó al boliche
]);

export const paymentProviderEnum = pgEnum('payment_provider', [
  'local_bo',       // ATC/Cybersource, BNB Net, Tigo Money, QR Simple, Circle.bo, etc.
  'international',  // Stripe u otro procesador internacional
  'manual',         // pago en efectivo/transferencia registrado por un admin
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'pending',
  'succeeded',
  'failed',
  'refunded',
]);

export const voucherTypeEnum = pgEnum('voucher_type', [
  'entrada',
  'manilla',
  'cortesia',
  'consumo',
]);

export const voucherStatusEnum = pgEnum('voucher_status', [
  'issued',
  'redeemed',
  'void',
]);

// ============================================================
// PROFILES
// Extiende auth.users de Supabase. El id es el mismo uuid que
// genera Supabase Auth; esta tabla solo agrega los campos propios.
// ============================================================

export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey(), // == auth.users.id
  fullName: text('full_name').notNull(),
  phone: varchar('phone', { length: 30 }),
  email: text('email').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ============================================================
// VENUES (boliches)
// ============================================================

export const venues = pgTable('venues', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: varchar('slug', { length: 80 }).notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  logoUrl: text('logo_url'),
  coverImageUrl: text('cover_image_url'),
  mapImageUrl: text('map_image_url'), // el croquis de fondo del boliche
  theme: jsonb('theme').$type<{
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
  }>(),
  address: text('address'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Un socio puede tener acceso a 1, 2 o N boliches. Un boliche puede
// tener varios socios/admins. Esta tabla resuelve esa relación N:N.
export const venueMemberships = pgTable('venue_memberships', {
  id: uuid('id').defaultRandom().primaryKey(),
  venueId: uuid('venue_id').notNull().references(() => venues.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  role: membershipRoleEnum('role').notNull().default('venue_admin'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  uniqueMembership: uniqueIndex('unique_venue_user').on(table.venueId, table.userId),
}));

// ============================================================
// TEAMS & RRPPS
// ============================================================

export const teams = pgTable('teams', {
  id: uuid('id').defaultRandom().primaryKey(),
  // null = "team ONE" (transversal, no pertenece a un solo boliche)
  venueId: uuid('venue_id').references(() => venues.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const rrpps = pgTable('rrpps', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }).unique(),
  teamId: uuid('team_id').notNull().references(() => teams.id, { onDelete: 'restrict' }),
  code: varchar('code', { length: 20 }).notNull().unique(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ============================================================
// SECTORS & TABLES (mesas)
// ============================================================

export const sectors = pgTable('sectors', {
  id: uuid('id').defaultRandom().primaryKey(),
  venueId: uuid('venue_id').notNull().references(() => venues.id, { onDelete: 'cascade' }),
  name: text('name').notNull(), // "VIP", "General", "Terraza"...
  // 0.10 = 10%, 0.15 = 15%. Se guarda como fracción para calcular directo.
  commissionRate: numeric('commission_rate', { precision: 4, scale: 3 }).notNull().default('0.10'),
  colorHex: varchar('color_hex', { length: 7 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const tables = pgTable('tables', {
  id: uuid('id').defaultRandom().primaryKey(),
  venueId: uuid('venue_id').notNull().references(() => venues.id, { onDelete: 'cascade' }),
  sectorId: uuid('sector_id').notNull().references(() => sectors.id, { onDelete: 'restrict' }),
  label: varchar('label', { length: 20 }).notNull(), // "Mesa 42"
  capacity: integer('capacity').notNull().default(4),
  basePrice: numeric('base_price', { precision: 10, scale: 2 }).notNull(),
  // Posición del hotspot sobre el croquis, en % (0-100). Así el mismo
  // componente <VenueMap> sirve para los 90 boliches sin hardcodear nada.
  posX: numeric('pos_x', { precision: 5, scale: 2 }).notNull(),
  posY: numeric('pos_y', { precision: 5, scale: 2 }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
}, (table) => ({
  venueIdx: index('tables_venue_idx').on(table.venueId),
}));

// ============================================================
// EVENTS
// La disponibilidad de una mesa es por noche/evento, no una
// propiedad fija de la mesa. Esta tabla es la pieza que lo resuelve.
// ============================================================

export const events = pgTable('events', {
  id: uuid('id').defaultRandom().primaryKey(),
  venueId: uuid('venue_id').notNull().references(() => venues.id, { onDelete: 'cascade' }),
  name: text('name').notNull(), // "Viernes de fiesta"
  eventDate: timestamp('event_date', { withTimezone: true }).notNull(),
  doorsOpen: timestamp('doors_open', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  venueDateIdx: index('events_venue_date_idx').on(table.venueId, table.eventDate),
}));

// ============================================================
// RESERVATIONS (el corazón del sistema)
// ============================================================

export const reservations = pgTable('reservations', {
  id: uuid('id').defaultRandom().primaryKey(),
  eventId: uuid('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  tableId: uuid('table_id').notNull().references(() => tables.id, { onDelete: 'restrict' }),
  userId: uuid('user_id').notNull().references(() => profiles.id, { onDelete: 'restrict' }),
  rrppId: uuid('rrpp_id').references(() => rrpps.id, { onDelete: 'set null' }),

  status: reservationStatusEnum('status').notNull().default('pending'),
  holdExpiresAt: timestamp('hold_expires_at', { withTimezone: true }),

  guestCount: integer('guest_count').notNull().default(1),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),

  // Snapshot de la comisión al momento de confirmar. No se recalcula
  // después: si mañana cambia el % del sector, no afecta reservas viejas.
  commissionRateSnapshot: numeric('commission_rate_snapshot', { precision: 4, scale: 3 }),
  commissionAmount: numeric('commission_amount', { precision: 10, scale: 2 }),

  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
}, (table) => ({
  // CLAVE ANTI DOBLE-BOOKING: solo puede existir una reserva activa
  // (pending o confirmed) por mesa+evento. Postgres rechaza el segundo
  // intento aunque lleguen al mismo milisegundo.
  oneActiveReservationPerTable: uniqueIndex('one_active_reservation_per_table')
    .on(table.eventId, table.tableId)
    .where(sql`${table.status} IN ('pending', 'confirmed')`),
  eventIdx: index('reservations_event_idx').on(table.eventId),
  rrppIdx: index('reservations_rrpp_idx').on(table.rrppId),
  userIdx: index('reservations_user_idx').on(table.userId),
}));

// ============================================================
// PAYMENTS
// ============================================================

export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  reservationId: uuid('reservation_id').notNull().references(() => reservations.id, { onDelete: 'cascade' }),
  provider: paymentProviderEnum('provider').notNull(),
  providerRef: text('provider_ref'), // id de la transacción en la pasarela
  status: paymentStatusEnum('status').notNull().default('pending'),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  currency: varchar('currency', { length: 3 }).notNull().default('BOB'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
});

// ============================================================
// EXTRA PRODUCTS (manillas extra, botellas, etc.)
// ============================================================

export const extraProducts = pgTable('extra_products', {
  id: uuid('id').defaultRandom().primaryKey(),
  venueId: uuid('venue_id').notNull().references(() => venues.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export const reservationExtras = pgTable('reservation_extras', {
  id: uuid('id').defaultRandom().primaryKey(),
  reservationId: uuid('reservation_id').notNull().references(() => reservations.id, { onDelete: 'cascade' }),
  productId: uuid('product_id').notNull().references(() => extraProducts.id, { onDelete: 'restrict' }),
  quantity: integer('quantity').notNull().default(1),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
});

// ============================================================
// VOUCHERS (QRs: entradas, manillas, cortesías, fichas de consumo)
// ============================================================

export const vouchers = pgTable('vouchers', {
  id: uuid('id').defaultRandom().primaryKey(),
  venueId: uuid('venue_id').notNull().references(() => venues.id, { onDelete: 'cascade' }),
  // null = cortesía o emisión manual del admin, no ligada a una reserva pagada
  reservationId: uuid('reservation_id').references(() => reservations.id, { onDelete: 'set null' }),
  type: voucherTypeEnum('type').notNull(),
  qrToken: text('qr_token').notNull().unique(), // valor firmado (HMAC/JWT) codificado en el QR
  value: numeric('value', { precision: 10, scale: 2 }), // ej. monto de la ficha de consumo
  status: voucherStatusEnum('status').notNull().default('issued'),
  redeemedAt: timestamp('redeemed_at', { withTimezone: true }),
  redeemedByUserId: uuid('redeemed_by_user_id').references(() => profiles.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  venueIdx: index('vouchers_venue_idx').on(table.venueId),
}));

// ============================================================
// RELATIONS (para queries con db.query.* y joins tipados)
// ============================================================

export const venuesRelations = relations(venues, ({ many }) => ({
  memberships: many(venueMemberships),
  sectors: many(sectors),
  tables: many(tables),
  events: many(events),
  teams: many(teams),
  extraProducts: many(extraProducts),
  vouchers: many(vouchers),
}));

export const profilesRelations = relations(profiles, ({ many }) => ({
  memberships: many(venueMemberships),
  reservations: many(reservations),
  rrppProfile: many(rrpps),
}));

export const venueMembershipsRelations = relations(venueMemberships, ({ one }) => ({
  venue: one(venues, { fields: [venueMemberships.venueId], references: [venues.id] }),
  user: one(profiles, { fields: [venueMemberships.userId], references: [profiles.id] }),
}));

export const teamsRelations = relations(teams, ({ one, many }) => ({
  venue: one(venues, { fields: [teams.venueId], references: [venues.id] }),
  rrpps: many(rrpps),
}));

export const rrppsRelations = relations(rrpps, ({ one, many }) => ({
  user: one(profiles, { fields: [rrpps.userId], references: [profiles.id] }),
  team: one(teams, { fields: [rrpps.teamId], references: [teams.id] }),
  reservations: many(reservations),
}));

export const sectorsRelations = relations(sectors, ({ one, many }) => ({
  venue: one(venues, { fields: [sectors.venueId], references: [venues.id] }),
  tables: many(tables),
}));

export const tablesRelations = relations(tables, ({ one, many }) => ({
  venue: one(venues, { fields: [tables.venueId], references: [venues.id] }),
  sector: one(sectors, { fields: [tables.sectorId], references: [sectors.id] }),
  reservations: many(reservations),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  venue: one(venues, { fields: [events.venueId], references: [venues.id] }),
  reservations: many(reservations),
}));

export const reservationsRelations = relations(reservations, ({ one, many }) => ({
  event: one(events, { fields: [reservations.eventId], references: [events.id] }),
  table: one(tables, { fields: [reservations.tableId], references: [tables.id] }),
  user: one(profiles, { fields: [reservations.userId], references: [profiles.id] }),
  rrpp: one(rrpps, { fields: [reservations.rrppId], references: [rrpps.id] }),
  payments: many(payments),
  extras: many(reservationExtras),
  vouchers: many(vouchers),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  reservation: one(reservations, { fields: [payments.reservationId], references: [reservations.id] }),
}));

export const extraProductsRelations = relations(extraProducts, ({ one, many }) => ({
  venue: one(venues, { fields: [extraProducts.venueId], references: [venues.id] }),
  reservationExtras: many(reservationExtras),
}));

export const reservationExtrasRelations = relations(reservationExtras, ({ one }) => ({
  reservation: one(reservations, { fields: [reservationExtras.reservationId], references: [reservations.id] }),
  product: one(extraProducts, { fields: [reservationExtras.productId], references: [extraProducts.id] }),
}));

export const vouchersRelations = relations(vouchers, ({ one }) => ({
  venue: one(venues, { fields: [vouchers.venueId], references: [venues.id] }),
  reservation: one(reservations, { fields: [vouchers.reservationId], references: [reservations.id] }),
  redeemedBy: one(profiles, { fields: [vouchers.redeemedByUserId], references: [profiles.id] }),
}));
