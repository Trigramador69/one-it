import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { venuesRepository } from '@/server/repositories/venues.repository';

// Layout de un boliche. Resuelve el slug -> venue real y aplica su tema como
// variables CSS. Si el slug no existe o el boliche está inactivo -> notFound().
// Nada boliche-específico se hardcodea: el tema sale de venues.theme.

const FALLBACK_THEME = {
  primaryColor: '#7c3aed',
  secondaryColor: '#1e1b4b',
  accentColor: '#f472b6',
};

export default async function VenueLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;
  const venue = await venuesRepository.findActiveBySlug(venueSlug);

  if (!venue) {
    notFound();
  }

  const theme = venue.theme ?? FALLBACK_THEME;
  const style = {
    '--venue-primary': theme.primaryColor,
    '--venue-secondary': theme.secondaryColor,
    '--venue-accent': theme.accentColor,
  } as CSSProperties;

  return (
    <div style={style} className="min-h-screen">
      {children}
    </div>
  );
}
