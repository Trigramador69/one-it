import { notFound } from 'next/navigation';
import { venuesRepository } from '@/server/repositories/venues.repository';
import { eventsRepository } from '@/server/repositories/events.repository';
import { tablesRepository } from '@/server/repositories/tables.repository';
import { reservationsRepository } from '@/server/repositories/reservations.repository';
import { ReservarMapView } from '@/components/reservation/ReservarMapView';
import type { ReservableTable } from '@/components/reservation/types';
import type { VenueMapTable } from '@/components/venue/VenueMap';

// Página de reserva de un boliche: resuelve el venue y su próximo evento,
// carga las mesas y su disponibilidad para ESE evento (nunca sin eventId,
// regla inmutable de CLAUDE.md) y las pasa al VenueMap vía props.
export default async function ReservarPage({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;
  const venue = await venuesRepository.findActiveBySlug(venueSlug);

  if (!venue) {
    notFound();
  }

  const [event, venueTables] = await Promise.all([
    eventsRepository.findNextActiveByVenue(venue.id),
    tablesRepository.findActiveByVenue(venue.id),
  ]);

  const activeStatusesByTable = event
    ? await reservationsRepository.findActiveStatusesByEvent(event.id)
    : new Map<string, VenueMapTable['status']>();

  const tables: ReservableTable[] = venueTables.map((table) => ({
    id: table.id,
    label: table.label,
    posX: Number(table.posX),
    posY: Number(table.posY),
    status: activeStatusesByTable.get(table.id) ?? 'free',
    sectorName: table.sector.name,
    sectorColorHex: table.sector.colorHex,
    basePrice: table.basePrice,
    capacity: table.capacity,
  }));

  return (
    <ReservarMapView
      venueName={venue.name}
      mapImageUrl={venue.mapImageUrl}
      eventName={event?.name ?? null}
      eventDateIso={event ? event.eventDate.toISOString() : null}
      eventId={event?.id ?? null}
      tables={tables}
    />
  );
}
