'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils/cn';
import { createReservationAction } from '@/server/actions/reservation.action';
import { HOLD_DURATION_MINUTES } from '@/lib/config';
import styles from './LoungeDetailCard.module.css';
import type { ReservableTable } from './types';

export interface LoungeDetailCardProps {
  table: ReservableTable;
  eventId: string | null;
  /** Se llama tras un hold exitoso, para que el padre refresque la disponibilidad. */
  onReserved?: () => void;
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

// Panel de detalle al elegir una mesa libre (sidebar de /reservar). Crea el
// hold (Fase 4, flows.md) vía Server Action; el pago en sí es Fase 5.
export function LoungeDetailCard({ table, eventId, onReserved }: LoungeDetailCardProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reserved, setReserved] = useState(false);

  const isReservable = table.status === 'free' && !reserved;

  async function handleReserve() {
    if (!eventId) {
      setError('No hay ningún evento programado todavía.');
      return;
    }
    setPending(true);
    setError(null);

    const result = await createReservationAction({
      eventId,
      tableId: table.id,
      guestCount: table.capacity,
    });

    setPending(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setReserved(true);
    onReserved?.();
  }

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
          {error ? <p className="mb-3 font-mono text-xs text-brand-magenta">{error}</p> : null}
          {reserved ? (
            <p className="mb-3 font-mono text-xs leading-relaxed text-green-500">
              ¡Reservada! Tenés {HOLD_DURATION_MINUTES} minutos para pagar (el pago se habilita
              en un paso posterior del roadmap).
            </p>
          ) : (
            <p className="mb-3 font-mono text-xs leading-relaxed text-brand-line">
              El hold dura {HOLD_DURATION_MINUTES} minutos. El pago se habilita en un paso
              posterior del roadmap.
            </p>
          )}
          <Button
            type="button"
            variant="venue"
            disabled={!isReservable || pending}
            onClick={handleReserve}
            className="w-full"
          >
            {reserved ? 'Reservada' : pending ? 'Reservando…' : 'Reservar mesa'}
          </Button>
        </div>
      </div>
    </div>
  );
}
