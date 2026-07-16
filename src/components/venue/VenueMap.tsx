import { cn } from '@/lib/utils/cn';
import styles from './VenueMap.module.css';

// Componente genérico del mapa del boliche. Es data-driven: recibe el croquis
// como imagen de fondo y las mesas como hotspots posicionados por coordenadas
// porcentuales. NUNCA asume qué boliche es (regla inmutable de CLAUDE.md) — el
// mismo componente sirve para los 90 boliches. Estética "lounge" y tokens de
// marca de docs/guia-diseno.

export interface VenueMapTable {
  id: string;
  label: string;
  posX: number; // % 0-100 sobre el croquis
  posY: number; // % 0-100 sobre el croquis
  capacity: number;
  sectorName: string;
  sectorColorHex?: string | null;
  status: 'free' | 'pending' | 'confirmed';
}

export interface VenueMapProps {
  /** Croquis de fondo del boliche. Si el venue todavía no subió uno, se usa una grilla neutra. */
  mapImageUrl?: string | null;
  tables: VenueMapTable[];
  selectedTableId?: string | null;
  onSelectTable?: (tableId: string) => void;
}

const LOUNGE_PATH = 'M4,4 L44,4 L44,44 L33,44 L33,18 L15,18 L15,44 L4,44 Z';

const STATUS_LABEL: Record<VenueMapTable['status'], string> = {
  free: 'Libre',
  pending: 'En hold',
  confirmed: 'Confirmada',
};

const STATUS_FILL: Record<VenueMapTable['status'], string> = {
  free: 'fill-green-500 drop-shadow-[0_0_6px_rgba(34,197,94,0.5)]',
  pending: 'fill-brand-amber',
  confirmed: 'fill-brand-line',
};

// Un lounge de 8 personas se lee mejor más grande que una mesa de 4; escala
// con la capacidad real en vez de asumir qué sector es.
function iconSizeForCapacity(capacity: number) {
  return capacity >= 6 ? 52 : 44;
}

// Agrupa preservando el orden en que aparece cada sector por primera vez —
// no se asume ningún orden ni cantidad de sectores fijo.
function groupBySector(tables: VenueMapTable[]) {
  const order: string[] = [];
  const bySector = new Map<string, VenueMapTable[]>();

  for (const table of tables) {
    if (!bySector.has(table.sectorName)) {
      bySector.set(table.sectorName, []);
      order.push(table.sectorName);
    }
    bySector.get(table.sectorName)!.push(table);
  }

  return order.map((sectorName) => ({ sectorName, tables: bySector.get(sectorName)! }));
}

export function VenueMap({
  mapImageUrl,
  tables,
  selectedTableId,
  onSelectTable,
}: VenueMapProps) {
  return (
    <div className="w-full space-y-4">
      <div className="overflow-hidden rounded-2xl border border-brand-line bg-brand-surface">
        <div className={cn(styles.band, 'flex h-12 items-center justify-center')}>
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-brand-magenta/50">
            Planta del venue
          </span>
        </div>

        {mapImageUrl ? (
          <div
            className="relative aspect-video w-full bg-cover bg-center"
            style={{ backgroundImage: `url(${mapImageUrl})` }}
          >
            {tables.map((table) => (
              <LoungeHotspot
                key={table.id}
                table={table}
                selected={table.id === selectedTableId}
                onSelect={onSelectTable}
                position={{ left: `${table.posX}%`, top: `${table.posY}%` }}
              />
            ))}
          </div>
        ) : (
          // Sin croquis todavía (admin, Fase 2): en vez de forzar 90+ mesas
          // en una caja 16:9 chica, se agrupan por sector en flujo natural,
          // con scroll propio para no empujar el resto de la página.
          <div className="max-h-[70vh] divide-y divide-brand-line overflow-y-auto bg-brand-ink">
            {groupBySector(tables).map(({ sectorName, tables: sectorTables }) => (
              <div key={sectorName} className="px-6 py-6">
                <div className="mb-4 flex items-center justify-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-brand-amber"
                    style={
                      sectorTables[0]?.sectorColorHex
                        ? { backgroundColor: sectorTables[0].sectorColorHex }
                        : undefined
                    }
                  />
                  <span className="font-display text-sm uppercase tracking-wide text-brand-text">
                    {sectorName}
                  </span>
                  <span className="font-mono text-xs text-brand-muted">
                    · {sectorTables.length}
                  </span>
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                  {sectorTables.map((table) => (
                    <LoungeHotspot
                      key={table.id}
                      table={table}
                      selected={table.id === selectedTableId}
                      onSelect={onSelectTable}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <VenueMapLegend />
    </div>
  );
}

function LoungeHotspot({
  table,
  selected,
  onSelect,
  position,
}: {
  table: VenueMapTable;
  selected: boolean;
  onSelect?: (tableId: string) => void;
  /** Si viene, la mesa se ancla por % sobre un croquis. Si no, fluye en su sección. */
  position?: { left: string; top: string };
}) {
  const isSelectable = table.status === 'free';
  const size = iconSizeForCapacity(table.capacity);

  return (
    <button
      type="button"
      disabled={!isSelectable}
      aria-pressed={selected}
      aria-label={`Mesa ${table.label} — ${STATUS_LABEL[table.status]}`}
      onClick={() => (isSelectable ? onSelect?.(table.id) : undefined)}
      style={position}
      className={cn(
        'transition-transform',
        position && 'absolute -translate-x-1/2 -translate-y-1/2',
        size >= 52 ? 'h-[52px] w-[52px]' : 'h-11 w-11',
        isSelectable ? 'cursor-pointer hover:brightness-125' : 'cursor-not-allowed',
        selected && 'scale-110',
      )}
    >
      <svg viewBox="0 0 48 48" width={size} height={size} className="overflow-visible">
        <path d={LOUNGE_PATH} fill="rgba(0,0,0,0.4)" transform="translate(1,2)" />
        <path
          d={LOUNGE_PATH}
          className={cn(
            selected
              ? 'fill-venue-primary drop-shadow-[0_0_14px_var(--venue-primary)]'
              : STATUS_FILL[table.status],
          )}
        />
        <rect x="7" y="7" width="34" height="6" rx="2" fill="rgba(255,255,255,0.12)" />
        <text
          x="24"
          y="36"
          textAnchor="middle"
          dominantBaseline="middle"
          className={cn(
            'select-none font-mono text-[9px] font-medium',
            table.status === 'confirmed' ? 'fill-brand-muted' : 'fill-white',
          )}
        >
          {table.label}
        </text>
      </svg>
    </button>
  );
}

function VenueMapLegend() {
  return (
    <div className="flex flex-wrap justify-center gap-6">
      {(Object.keys(STATUS_LABEL) as VenueMapTable['status'][]).map((status) => (
        <div key={status} className="flex items-center gap-2">
          <svg viewBox="0 0 48 48" width={16} height={16}>
            <path d={LOUNGE_PATH} className={STATUS_FILL[status]} />
          </svg>
          <span className="font-mono text-xs tracking-wide text-brand-muted">
            {STATUS_LABEL[status]}
          </span>
        </div>
      ))}
    </div>
  );
}
