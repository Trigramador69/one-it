import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';

type CookieToSet = { name: string; value: string; options: CookieOptions };

// Cliente de Supabase para Server Components / Server Actions / Route Handlers.
// Usa la anon key + el JWT del usuario que viaja en las cookies, así las
// políticas de RLS aplican con la identidad real (security.md). Nunca la
// service role key acá.
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Llamado desde un Server Component: no se pueden escribir cookies.
            // El middleware (updateSession) ya refresca la sesión, así que
            // se puede ignorar sin problema.
          }
        },
      },
    },
  );
}
