import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

type CookieToSet = { name: string; value: string; options: CookieOptions };

// Refresca la sesión de Supabase en cada request y sincroniza las cookies de
// auth entre el request y la response. Corre en el Edge Runtime (middleware),
// por eso NO importa Drizzle ni nada de Node — solo el cliente de Supabase.
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // Importante: getUser() revalida el token contra Supabase y dispara el
  // refresh de cookies si hace falta. No meter lógica entre crear el cliente y
  // esta llamada.
  await supabase.auth.getUser();

  return response;
}
