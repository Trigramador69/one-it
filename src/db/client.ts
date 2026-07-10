import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { env } from '@/lib/env';

// Cliente Drizzle sobre el Postgres de Supabase. Es el ÚNICO punto que abre la
// conexión; solo los archivos de `server/repositories/*` lo importan (regla de
// coding-standards.md: ni componentes ni Server Actions tocan Drizzle directo).
//
// NOTA sobre RLS: para que las políticas de Postgres apliquen de verdad, el
// acceso desde una Server Action que responde a un usuario debe correr con el
// rol/JWT de ese usuario (set de `request.jwt.claims` por transacción). Eso se
// cablea en el paso de Auth del roadmap. Esta conexión base se usa para jobs
// de servidor y para el desarrollo del scaffold.

// En dev, Next reinicia módulos con hot-reload; cacheamos la conexión en
// globalThis para no abrir un pool nuevo en cada recarga.
const globalForDb = globalThis as unknown as {
  pgClient: ReturnType<typeof postgres> | undefined;
};

const pgClient =
  globalForDb.pgClient ?? postgres(env.DATABASE_URL, { prepare: false });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.pgClient = pgClient;
}

export const db = drizzle(pgClient, { schema });

export type Database = typeof db;
