import { notFound } from 'next/navigation';
import { venuesRepository } from '@/server/repositories/venues.repository';

// Landing de un boliche. Los datos (nombre, descripción, tema) salen del venue
// resuelto por slug — nada hardcodeado por boliche (regla inmutable de
// CLAUDE.md). El mapa de mesas y el flujo de reserva llegan en los pasos 3–6.
export default async function VenueLandingPage({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;
  const venue = await venuesRepository.findActiveBySlug(venueSlug);

  if (!venue) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-4xl font-bold text-venue-primary">{venue.name}</h1>
      {venue.description ? (
        <p className="text-neutral-500">{venue.description}</p>
      ) : null}
      <p className="text-sm text-neutral-400">
        Boliche resuelto por slug <code>{venueSlug}</code> con su tema aplicado.
        El mapa de mesas y la reserva llegan en los próximos pasos del roadmap.
      </p>
    </main>
  );
}
