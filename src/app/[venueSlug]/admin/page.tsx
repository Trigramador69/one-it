import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getVenueAdminUserId } from '@/server/auth/require-venue-admin';
import { sectorsRepository } from '@/server/repositories/sectors.repository';
import { tablesRepository } from '@/server/repositories/tables.repository';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { loadVenue } from '../get-venue';
import type { AdminSector, AdminTable } from '@/components/admin/types';

// Panel de admin de un boliche. Autoriza contra venue_memberships (security.md):
// sin sesión -> login; con sesión pero sin permiso -> 403. El CRUD de sectores
// y mesas se hace en el cliente (AdminDashboard) vía Server Actions.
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

  const venue = await loadVenue(venueSlug);
  if (!venue) {
    notFound();
  }

  const adminUserId = await getVenueAdminUserId(venue.id);
  if (!adminUserId) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-8">
        <p className="mb-4 font-mono text-xs uppercase tracking-wider text-brand-amber">
          Acceso restringido
        </p>
        <h1 className="font-display text-4xl uppercase tracking-tight">Sin permiso</h1>
        <p className="mt-4 max-w-md text-brand-muted">
          Tu cuenta no administra este boliche.
        </p>
        <div className="mt-8 flex items-center gap-4">
          <Link
            href={`/${venueSlug}`}
            className="font-mono text-xs uppercase text-brand-amber hover:underline"
          >
            Ir al boliche
          </Link>
          <LogoutButton />
        </div>
      </main>
    );
  }

  const [venueSectors, venueTables] = await Promise.all([
    sectorsRepository.findByVenue(venue.id),
    tablesRepository.findByVenueForAdmin(venue.id),
  ]);

  const sectors: AdminSector[] = venueSectors.map((sector) => ({
    id: sector.id,
    name: sector.name,
    commissionRate: Number(sector.commissionRate),
    colorHex: sector.colorHex,
  }));

  const tables: AdminTable[] = venueTables.map((table) => ({
    id: table.id,
    label: table.label,
    sectorId: table.sectorId,
    capacity: table.capacity,
    basePrice: Number(table.basePrice),
    posX: Number(table.posX),
    posY: Number(table.posY),
    isActive: table.isActive,
  }));

  return (
    <AdminDashboard
      venueId={venue.id}
      venueName={venue.name}
      mapImageUrl={venue.mapImageUrl}
      initialSectors={sectors}
      initialTables={tables}
    />
  );
}
