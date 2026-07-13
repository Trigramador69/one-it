import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { LogoutButton } from '@/components/auth/LogoutButton';

// Ruta protegida de prueba. Si no hay sesión, redirige a login con ?next para
// volver acá después. El panel real (scoped por venue_memberships) se construye
// en el paso 3 del roadmap; esto valida que la sesión funciona.
export default async function VenueAdminPage({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/${venueSlug}/admin`);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-2xl font-bold text-venue-primary">
        Admin — {venueSlug}
      </h1>
      <p className="text-neutral-500">
        Sesión iniciada como <strong>{user.email}</strong>.
      </p>
      <p className="text-sm text-neutral-400">
        Ruta protegida (placeholder). El CRUD de sectores y mesas llega en el
        paso 3, filtrado por venue_memberships.
      </p>
      <div>
        <LogoutButton />
      </div>
    </main>
  );
}
