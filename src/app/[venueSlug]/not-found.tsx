import Link from 'next/link';

// Se muestra cuando el slug no corresponde a un boliche activo (notFound() del
// layout/página). Genérico, no asume ningún boliche.
export default function VenueNotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-bold">Boliche no encontrado</h1>
      <p className="text-neutral-500">
        No existe un boliche activo con ese enlace.
      </p>
      <Link href="/" className="text-venue-primary underline">
        Volver al inicio
      </Link>
    </main>
  );
}
