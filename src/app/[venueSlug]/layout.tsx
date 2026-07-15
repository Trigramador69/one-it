import type { CSSProperties } from 'react';
import { loadVenue } from './get-venue';

// Layout de un boliche. Resuelve el slug -> venue real y aplica su tema como
// variables CSS. La guardia de existencia (notFound) vive en la page, no acá:
// un notFound() lanzado desde un layout no lo captura el not-found.tsx del
// mismo segmento, sube al 404 global. Si todavía no hay venue, el layout usa el
// tema por defecto y deja que la page renderice el not-found. Nada
// boliche-específico se hardcodea: el tema sale de venues.theme.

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
  const venue = await loadVenue(venueSlug);

  const theme = venue?.theme ?? FALLBACK_THEME;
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
