import Link from 'next/link';
import { buttonVariants } from '@/components/ui/Button';

// Se muestra cuando el slug no corresponde a un boliche activo (notFound() del
// layout/página). Genérico, no asume ningún boliche — usa solo el chrome de
// marca, sin acento de venue (acá no hay tema cargado).
export default function VenueNotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-8">
      <p className="mb-4 font-mono text-xs uppercase tracking-wider text-brand-amber">
        Error 404
      </p>
      <h1 className="font-display text-5xl uppercase tracking-tight sm:text-6xl">
        Boliche no encontrado
      </h1>
      <p className="mt-5 max-w-md text-brand-muted">
        No existe un boliche activo con ese enlace.
      </p>
      <div className="mt-8">
        <Link href="/" className={buttonVariants({ variant: 'secondary' })}>
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
