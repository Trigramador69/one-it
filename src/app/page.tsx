import { Button } from '@/components/ui/Button';
import { TicketCard } from '@/components/ui/TicketCard';
import styles from './home.module.css';

// Root landing of the ONE platform (not a specific boliche — those live at
// /[venueSlug]). Uses the fixed brand chrome; venue-themed color only applies
// inside a venue's own pages.

// Demo listing until the cross-venue events query exists (see roadmap). Shape
// matches TicketCard props so swapping this for real data is a one-line change.
interface FeaturedEvent {
  id: string;
  category: string;
  title: string;
  meta: string;
}

const FEATURED_EVENTS: FeaturedEvent[] = [
  { id: '1', category: 'Música', title: 'Rock Kolla Fest', meta: 'SÁB 17 OCT · LA PAZ' },
  { id: '2', category: 'Nightlife', title: 'Levitar', meta: 'DOM 13 SEP · ALICE PARK' },
  { id: '3', category: 'Festival', title: 'Knockout Night II', meta: 'VIE 11 SEP · ALICE PARK' },
  { id: '4', category: 'Nightlife', title: 'ONE Club — Viernes de fiesta', meta: 'VIE 24 JUL · ONE CLUB' },
  { id: '5', category: 'Música', title: 'Sunset Sessions', meta: 'SÁB 02 AGO · TERRAZA' },
  { id: '6', category: 'Festival', title: 'Altiplano Beats', meta: 'DOM 10 AGO · EL ALTO' },
];

export default function HomePage() {
  return (
    <main className="pb-24">
      <section className={`${styles.hero} border-b border-brand-line px-8 pb-20 pt-24`}>
        <div className="mx-auto max-w-5xl">
          <p className="mb-5 flex items-center gap-2.5 font-mono text-[13px] uppercase tracking-[0.15em] text-brand-amber">
            <span className="inline-block h-2 w-2 rounded-full bg-brand-magenta" />
            Plataforma de eventos
          </p>
          <h1 className="max-w-3xl font-display text-6xl uppercase leading-[0.92] tracking-tight sm:text-7xl md:text-8xl">
            La noche empieza <span className="text-brand-magenta">acá</span>
          </h1>
          <p className="mt-6 max-w-lg text-brand-muted">
            Reservá mesas y lounges en los boliches de ONE. Mapa en vivo, pago con
            tiempo límite y tu entrada en QR.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button variant="primary">Comprar entrada</Button>
            <Button variant="secondary">Ver boliches</Button>
          </div>
        </div>
      </section>

      <section className="px-8 py-16">
        <div className="mx-auto max-w-5xl">
          <p className="mb-2 font-mono text-xs uppercase tracking-wider text-brand-muted">
            Destacados
          </p>
          <h2 className="mb-9 font-display text-3xl uppercase tracking-tight">
            Próximos eventos
          </h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-6">
            {FEATURED_EVENTS.map((event) => (
              <TicketCard
                key={event.id}
                category={event.category}
                title={event.title}
                meta={event.meta}
              />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
