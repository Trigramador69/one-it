'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { VenueMap } from '@/components/venue/VenueMap';
import { LoungeDetailCard } from './LoungeDetailCard';
import type { ReservableTable } from './types';

export interface ReservarMapViewProps {
  venueName: string;
  mapImageUrl: string | null;
  eventName: string | null;
  eventDateIso: string | null;
  eventId: string | null;
  tables: ReservableTable[];
}

const STATUS_COUNT_LABEL: Record<ReservableTable['status'], string> = {
  free: 'libres',
  pending: 'en hold',
  confirmed: 'confirmadas',
};

// Vista de selección de mesa: pinta el VenueMap y, al elegir una mesa libre,
// muestra su detalle en el sidebar. El checkout en sí (hold + pago) llega en
// la Fase 4/5 del roadmap — esto cubre el DoD de Fase 3 (lectura estática).
export function ReservarMapView({
  venueName,
  mapImageUrl,
  eventName,
  eventDateIso,
  eventId,
  tables,
}: ReservarMapViewProps) {
  const router = useRouter();
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const selectedTable = tables.find((table) => table.id === selectedTableId) ?? null;

  const counts = useMemo(
    () => ({
      free: tables.filter((table) => table.status === 'free').length,
      pending: tables.filter((table) => table.status === 'pending').length,
      confirmed: tables.filter((table) => table.status === 'confirmed').length,
    }),
    [tables],
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-8 p-8 lg:flex-row">
      <div className="flex-1">
        <header className="mb-6">
          <p className="mb-1.5 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.15em] text-brand-amber">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-venue-primary" />
            Reservá tu mesa
          </p>
          <h1 className="font-display text-4xl uppercase leading-none tracking-tight text-venue-primary sm:text-5xl">
            {venueName}
          </h1>
          {eventName ? (
            <p className="mt-2 text-sm text-brand-muted">
              {eventName}
              {eventDateIso
                ? ` · ${new Date(eventDateIso).toLocaleDateString('es-BO', { dateStyle: 'full' })}`
                : ''}
            </p>
          ) : (
            <p className="mt-2 text-sm text-brand-muted">
              No hay ningún evento programado todavía.
            </p>
          )}

          <div className="mt-5 flex gap-6">
            {(Object.keys(STATUS_COUNT_LABEL) as ReservableTable['status'][]).map((status) => (
              <div key={status}>
                <div className="font-display text-2xl leading-none">{counts[status]}</div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-brand-muted">
                  {STATUS_COUNT_LABEL[status]}
                </div>
              </div>
            ))}
          </div>
        </header>

        <VenueMap
          mapImageUrl={mapImageUrl}
          tables={tables}
          selectedTableId={selectedTableId}
          onSelectTable={setSelectedTableId}
        />
      </div>

      <aside className="w-full shrink-0 lg:sticky lg:top-8 lg:w-72 lg:self-start">
        {selectedTable ? (
          <LoungeDetailCard
            key={selectedTable.id}
            table={selectedTable}
            eventId={eventId}
            onReserved={() => router.refresh()}
          />
        ) : (
          <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-brand-line text-center lg:h-full">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-brand-line">
              <div className="h-3.5 w-5 rounded-sm border border-brand-line" />
            </div>
            <p className="font-mono text-[11px] uppercase leading-relaxed tracking-wider text-brand-muted">
              Seleccioná una
              <br />
              mesa disponible
            </p>
          </div>
        )}
      </aside>
    </main>
  );
}
