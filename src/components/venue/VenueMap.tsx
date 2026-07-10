import { cn } from '@/lib/utils/cn';

// Componente genérico del mapa del boliche. Es data-driven: recibe el croquis
// como imagen de fondo y las mesas como hotspots posicionados por coordenadas
// porcentuales. NUNCA asume qué boliche es (regla inmutable de CLAUDE.md) — el
// mismo componente sirve para los 90 boliches. Se construye de verdad en el
// paso 4 del roadmap; acá queda la firma para fijar el contrato de props.

export interface VenueMapTable {
  id: string;
  label: string;
  posX: number; // % 0-100 sobre el croquis
  posY: number; // % 0-100 sobre el croquis
  status: 'free' | 'pending' | 'confirmed';
}

export interface VenueMapProps {
  mapImageUrl: string;
  tables: VenueMapTable[];
  onSelectTable?: (tableId: string) => void;
}

const STATUS_COLOR: Record<VenueMapTable['status'], string> = {
  free: 'bg-green-500',
  pending: 'bg-yellow-500',
  confirmed: 'bg-red-500',
};

export function VenueMap({ mapImageUrl, tables, onSelectTable }: VenueMapProps) {
  return (
    <div
      className="relative aspect-video w-full bg-cover bg-center"
      style={{ backgroundImage: `url(${mapImageUrl})` }}
    >
      {tables.map((table) => (
        <button
          key={table.id}
          type="button"
          onClick={() => onSelectTable?.(table.id)}
          style={{ left: `${table.posX}%`, top: `${table.posY}%` }}
          className={cn(
            'absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-xs font-medium text-white',
            STATUS_COLOR[table.status],
          )}
        >
          {table.label}
        </button>
      ))}
    </div>
  );
}
