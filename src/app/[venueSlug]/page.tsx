import Link from 'next/link';
import { notFound } from 'next/navigation';
import { buttonVariants } from '@/components/ui/Button';
import { loadVenue } from './get-venue';

// Landing de un boliche. Los datos (nombre, descripción, tema) salen del venue
// resuelto por slug — nada hardcodeado por boliche (regla inmutable de
// CLAUDE.md). Usa el chrome de marca; el acento sale de venues.theme
// (bg-venue-primary). El mapa de mesas y el flujo de reserva llegan en los
// pasos 3–6.
export default async function VenueLandingPage({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;
  const venue = await loadVenue(venueSlug);

  if (!venue) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-5xl px-8 pb-24 pt-24">
      <p className="mb-5 flex items-center gap-2.5 font-mono text-[13px] uppercase tracking-[0.15em] text-brand-amber">
        <span className="inline-block h-2 w-2 rounded-full bg-venue-primary" />
        Reservá tu mesa
      </p>

      <h1 className="max-w-3xl font-display text-6xl uppercase leading-[0.92] tracking-tight sm:text-7xl md:text-8xl">
        {venue.name}
      </h1>

      {venue.description ? (
        <p className="mt-6 max-w-lg text-brand-muted">{venue.description}</p>
      ) : null}

      <div className="mt-10">
        <Link
          href={`/${venueSlug}/reservar`}
          className={buttonVariants({ variant: 'venue' })}
        >
          Reservar mesa
        </Link>
      </div>
    </main>
  );
}
