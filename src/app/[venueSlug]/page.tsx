// Landing de un boliche. Placeholder del scaffold — el contenido real (portada,
// próximos eventos, botón de reservar) llega como data del venue resuelto por
// slug. Ningún dato del boliche se hardcodea (regla inmutable de CLAUDE.md).
export default async function VenueLandingPage({
  params,
}: {
  params: Promise<{ venueSlug: string }>;
}) {
  const { venueSlug } = await params;

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-bold text-venue-primary">
        Boliche: {venueSlug}
      </h1>
      <p className="text-neutral-500">
        Landing del boliche (scaffold). El mapa de mesas y el flujo de reserva
        se construyen en los pasos 3–6 del roadmap.
      </p>
    </main>
  );
}
