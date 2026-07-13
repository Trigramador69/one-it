import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

// El middleware refresca la sesión de Supabase en cada request. La resolución
// slug -> venue y la carga del tema se hacen en el layout de [venueSlug]
// (Server Component con acceso a Drizzle), no acá: el middleware corre en el
// Edge Runtime, sin la conexión de Postgres.
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Excluye assets estáticos del middleware. La API sí pasa (para refrescar
  // sesión en route handlers que la necesiten).
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
