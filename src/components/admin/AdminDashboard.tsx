'use client';

import { useState } from 'react';
import type { AdminSector, AdminTable } from './types';
import { SectorManager } from './SectorManager';
import { TableMapEditor } from './TableMapEditor';

// Orquestador del panel de admin. Mantiene el estado autoritativo de sectores y
// mesas (sembrado desde el servidor) y lo comparte entre el gestor de sectores
// y el editor visual de mesas — el editor necesita la lista de sectores para el
// selector y los colores.
export interface AdminDashboardProps {
  venueId: string;
  venueName: string;
  mapImageUrl: string | null;
  initialSectors: AdminSector[];
  initialTables: AdminTable[];
}

export function AdminDashboard({
  venueId,
  venueName,
  mapImageUrl,
  initialSectors,
  initialTables,
}: AdminDashboardProps) {
  const [sectors, setSectors] = useState<AdminSector[]>(initialSectors);
  const [tables, setTables] = useState<AdminTable[]>(initialTables);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-10">
        <p className="mb-3 flex items-center gap-2.5 font-mono text-[13px] uppercase tracking-[0.15em] text-brand-amber">
          <span className="inline-block h-2 w-2 rounded-full bg-venue-primary" />
          Panel de administración
        </p>
        <h1 className="font-display text-5xl uppercase tracking-tight sm:text-6xl">
          {venueName}
        </h1>
        <p className="mt-3 text-sm text-brand-muted">
          {sectors.length} sectores · {tables.length} mesas
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
        <SectorManager venueId={venueId} sectors={sectors} onSectorsChange={setSectors} />
        <TableMapEditor
          venueId={venueId}
          mapImageUrl={mapImageUrl}
          sectors={sectors}
          tables={tables}
          onTablesChange={setTables}
        />
      </div>
    </main>
  );
}
