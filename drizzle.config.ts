import { defineConfig } from 'drizzle-kit';
import { existsSync } from 'node:fs';

// drizzle-kit corre fuera de Next, así que no lee .env.local solo. Lo cargamos
// con la API nativa de Node (>=20.12) para que db:push/generate anden sin
// dependencias extra.
if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

// DATABASE_URL apunta al Postgres de Supabase. drizzle-kit lo usa para
// generar y aplicar migraciones a partir de src/db/schema.ts.
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL no está definido. Copiá .env.example a .env.local y completalo.',
  );
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './db/migrations',
  dialect: 'postgresql',
  dbCredentials: { url: databaseUrl },
  strict: true,
  verbose: true,
});
