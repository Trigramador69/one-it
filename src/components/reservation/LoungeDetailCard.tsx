import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils/cn';
import styles from './LoungeDetailCard.module.css';
import type { ReservableTable } from './types';

export interface LoungeDetailCardProps {
  table: ReservableTable;
  onReserve?: () => void;
}

const STATUS_LABEL: Record<ReservableTable['status'], string> = {
  free: 'Libre',
  pending: 'En hold',
  confirmed: 'Confirmada',
};

const STATUS_TEXT_COLOR: Record<ReservableTable['status'], string> = {
  free: 'text-green-500',
  pending: 'text-brand-amber',
  confirmed: 'text-brand-muted',
};

// Panel de detalle al elegir una mesa libre (sidebar de /reservar). El
// checkout real (hold + pago) llega en la Fase 4/5 del roadmap — acá solo se
// muestra la info y un CTA deshabilitado si la mesa no está libre.
export function LoungeDetailCard({ table, onReserve }: LoungeDetailCardProps) {
  const isReservable = table.status === 'free';

  const rows = [
    { term: 'Precio', value: `Bs ${table.basePrice}`, className: 'text-brand-amber' },
    { term: 'Estado', value: STATUS_LABEL[table.status], className: STATUS_TEXT_COLOR[table.status] },
    { term: 'Zona', value: table.sectorName, className: 'text-brand-text' },
    { term: 'Personas', value: `hasta ${table.capacity}`, className: 'text-brand-text' },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-brand-line bg-brand-surface">
      <div className={cn(styles.band, 'flex items-end px-5 pb-3')}>
        <span className="rounded-full bg-brand-ink/70 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-brand-amber">
          {table.sectorName}
        </span>
      </div>

      <div className={styles.perforation} />

      <div className="flex flex-1 flex-col px-5 pt-5">
        <h2 className="font-display text-2xl uppercase leading-none">Mesa {table.label}</h2>
        <p className="mt-1 font-mono text-xs text-brand-muted">
          Capacidad {table.capacity} personas
        </p>

        <dl className="mt-4">
          {rows.map((row) => (
            <div
              key={row.term}
              className="flex items-center justify-between border-b border-brand-line py-3"
            >
              <dt className="font-mono text-[11px] uppercase tracking-wider text-brand-muted">
                {row.term}
              </dt>
              <dd className={cn('font-mono text-sm font-medium', row.className)}>{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex-1" />

        <div className="py-5">
          <p className="mb-3 font-mono text-xs leading-relaxed text-brand-line">
            El pago se habilita en un paso posterior del roadmap.
          </p>
          <Button type="button" variant="venue" disabled={!isReservable} onClick={onReserve} className="w-full">
            Reservar mesa
          </Button>
        </div>
      </div>
    </div>
  );
}
