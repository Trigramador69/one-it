import { existsSync } from 'node:fs';
import postgres from 'postgres';

// Seed de desarrollo: carga un boliche de prueba para poder ver la resolución
// por slug + el tema aplicado sin cargar datos a mano. Idempotente (on conflict
// do nothing por slug). Correr con: npm run db:seed
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const sql = postgres(process.env.DATABASE_URL, { prepare: false });

const demoTheme = {
  primaryColor: '#e11d48',
  secondaryColor: '#0f172a',
  accentColor: '#f59e0b',
};

try {
  const [venue] = await sql`
    insert into venues (slug, name, description, theme, is_active)
    values (
      'one-club',
      'ONE Club',
      'Boliche de demo para desarrollo.',
      ${sql.json(demoTheme)},
      true
    )
    on conflict (slug) do nothing
    returning id, slug, name
  `;

  if (venue) {
    console.log('Boliche de demo creado:', venue.slug, '->', venue.name);
  } else {
    console.log('El boliche de demo ya existía (slug one-club), nada que hacer.');
  }
} catch (e) {
  console.error('Error en el seed:', e.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
