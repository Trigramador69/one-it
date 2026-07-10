// Landing raíz de la plataforma (no de un boliche puntual). El acceso a cada
// boliche es por /[venueSlug]. Placeholder del scaffold.
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-3xl font-bold">ONE</h1>
      <p className="text-neutral-500">
        Plataforma de reservas de mesas. Cada boliche vive en{' '}
        <code>/su-slug</code>. Scaffold inicial — ver <code>docs/roadmap.md</code>.
      </p>
    </main>
  );
}
