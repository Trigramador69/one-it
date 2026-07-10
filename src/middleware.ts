import { NextResponse, type NextRequest } from 'next/server';

// El middleware resuelve el boliche por slug de la URL (/[venueSlug]/...) y,
// más adelante (paso 2 del roadmap), inyecta el contexto del boliche y refresca
// la sesión de Supabase Auth. Por ahora solo deja pasar el request.
//
// La resolución slug -> venue y la carga del tema se hacen en el layout de
// [venueSlug] (Server Component con acceso a datos), no acá, porque el
// middleware corre en el Edge Runtime sin la conexión de Drizzle.

export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  // Excluye assets estáticos y la API del middleware.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
