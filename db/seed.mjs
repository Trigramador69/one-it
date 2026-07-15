import { existsSync, readFileSync } from 'node:fs';
import postgres from 'postgres';

// Development seed: loads a demo venue with sectors, ~90 tables and one event,
// so the venue map can be seen full and the reservation flow tested end to end
// without entering data by hand. Idempotent: re-running it does not duplicate.
// Run with: npm run db:seed

// Reads DATABASE_URL from .env.local without depending on process.loadEnvFile
// (Node 20.6+), so the seed runs on any Node version.
function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (!existsSync('.env.local')) {
    throw new Error('DATABASE_URL not set and .env.local not found');
  }
  const databaseUrlLine = readFileSync('.env.local', 'utf8')
    .split('\n')
    .find((entry) => entry.startsWith('DATABASE_URL='));
  const databaseUrl = databaseUrlLine
    ?.slice('DATABASE_URL='.length)
    .trim()
    .replace(/^["']|["']$/g, '');
  if (!databaseUrl) throw new Error('DATABASE_URL not found in .env.local');
  return databaseUrl;
}

const DEMO_VENUE_SLUG = 'one-club';

const DEMO_THEME = {
  primaryColor: '#e11d48',
  secondaryColor: '#0f172a',
  accentColor: '#f59e0b',
};

// Each sector defines its commission (frozen into reservations on payment),
// pricing, capacity, how many tables it holds and the vertical band of the map
// (posY range in %) where its tables are laid out.
const SECTOR_DEFINITIONS = [
  { name: 'VIP', commissionRate: '0.150', colorHex: '#f59e0b', basePrice: '1500.00', capacity: 6, tableCount: 18, bandStart: 8, bandEnd: 30 },
  { name: 'General', commissionRate: '0.100', colorHex: '#22c55e', basePrice: '800.00', capacity: 4, tableCount: 48, bandStart: 36, bandEnd: 70 },
  { name: 'Terraza', commissionRate: '0.100', colorHex: '#38bdf8', basePrice: '600.00', capacity: 4, tableCount: 24, bandStart: 76, bandEnd: 94 },
];

const TABLES_PER_ROW = 6;
const DAYS_UNTIL_DEMO_EVENT = 7;

// Distributes tableCount hotspots as a grid inside the sector's vertical band,
// returning percentage coordinates (0-100) usable directly by <VenueMap>.
function buildTablePositions(sector) {
  const rowCount = Math.ceil(sector.tableCount / TABLES_PER_ROW);
  const bandHeight = sector.bandEnd - sector.bandStart;
  const positions = [];

  for (let tableIndex = 0; tableIndex < sector.tableCount; tableIndex += 1) {
    const column = tableIndex % TABLES_PER_ROW;
    const row = Math.floor(tableIndex / TABLES_PER_ROW);
    const posX = Math.round(((column + 1) / (TABLES_PER_ROW + 1)) * 100 * 100) / 100;
    const posY = Math.round((sector.bandStart + ((row + 1) / (rowCount + 1)) * bandHeight) * 100) / 100;
    positions.push({ label: `${sector.name[0]}${tableIndex + 1}`, posX, posY });
  }

  return positions;
}

const sql = postgres(loadDatabaseUrl(), { prepare: false });

try {
  const [venue] = await sql`
    insert into venues (slug, name, description, theme, is_active)
    values (${DEMO_VENUE_SLUG}, 'ONE Club', 'Boliche de demo para desarrollo.', ${sql.json(DEMO_THEME)}, true)
    on conflict (slug) do update set name = excluded.name
    returning id, slug, name
  `;
  console.log('Venue:', venue.slug, '->', venue.name);

  const existingSectors = await sql`select id from sectors where venue_id = ${venue.id}`;
  if (existingSectors.length > 0) {
    console.log('Sectors already seeded, skipping sectors and tables.');
  } else {
    let totalTables = 0;
    for (const sector of SECTOR_DEFINITIONS) {
      const [insertedSector] = await sql`
        insert into sectors (venue_id, name, commission_rate, color_hex)
        values (${venue.id}, ${sector.name}, ${sector.commissionRate}, ${sector.colorHex})
        returning id
      `;

      const positions = buildTablePositions(sector);
      await sql`
        insert into tables ${sql(
          positions.map((position) => ({
            venue_id: venue.id,
            sector_id: insertedSector.id,
            label: position.label,
            capacity: sector.capacity,
            base_price: sector.basePrice,
            pos_x: position.posX,
            pos_y: position.posY,
          })),
        )}
      `;
      totalTables += positions.length;
      console.log(`Sector ${sector.name}: ${positions.length} tables.`);
    }
    console.log(`Total tables created: ${totalTables}.`);
  }

  const existingEvents = await sql`select id from events where venue_id = ${venue.id}`;
  if (existingEvents.length > 0) {
    console.log('Event already seeded, skipping.');
  } else {
    const eventDate = new Date();
    eventDate.setDate(eventDate.getDate() + DAYS_UNTIL_DEMO_EVENT);
    const [event] = await sql`
      insert into events (venue_id, name, event_date, is_active)
      values (${venue.id}, 'Viernes de fiesta', ${eventDate}, true)
      returning id, name
    `;
    console.log('Event:', event.name);
  }

  console.log('Seed complete.');
} catch (error) {
  console.error('Seed error:', error.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
