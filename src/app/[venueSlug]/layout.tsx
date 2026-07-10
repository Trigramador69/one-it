import type { CSSProperties } from 'react';

// Layout de un boliche. Resuelve el slug -> venue y aplica el tema del boliche
// como variables CSS sobre un wrapper. TODO (paso 2): reemplazar el tema por
// defecto por una lectura real de `venues` vía el repository, y un notFound()
// si el slug no existe o el boliche está inactivo. El scaffold mantiene el
// patrón (data-driven, nada hardcodeado por boliche) con valores placeholder.

const PLACEHOLDER_THEME = {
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
  void venueSlug; // se usará para resolver el venue real en el paso 2

  const theme = PLACEHOLDER_THEME;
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
