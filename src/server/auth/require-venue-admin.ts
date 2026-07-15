import { createSupabaseServerClient } from '@/lib/supabase/server';
import { membershipsRepository } from '@/server/repositories/memberships.repository';

// Autorización del panel de admin (security.md). El código de aplicación es la
// primera capa; RLS es la segunda. Un usuario puede administrar un venue si es
// super_admin (team ONE, cualquier boliche) o venue_admin de ESE boliche.
//
// Devuelve el id del usuario autorizado, o null. No lanza: la page decide
// redirigir/mostrar 403 y las actions devuelven un ActionResult de error.
export async function getVenueAdminUserId(venueId: string): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  if (await membershipsRepository.isSuperAdmin(user.id)) {
    return user.id;
  }

  const membership = await membershipsRepository.findByUserAndVenue(user.id, venueId);
  if (membership && membership.role === 'venue_admin') {
    return user.id;
  }

  return null;
}
