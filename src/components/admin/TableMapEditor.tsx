'use client';

import {
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
  type SetStateAction,
} from 'react';
import {
  createTableAction,
  updateTableAction,
  updateTablePositionAction,
  deleteTableAction,
} from '@/server/actions/table.action';
import { cn } from '@/lib/utils/cn';
import { LoungeIcon, iconSizeForCapacity } from '@/components/venue/LoungeIcon';
import type { AdminSector, AdminTable } from './types';

const DEFAULT_CAPACITY = 4;
const DEFAULT_BASE_PRICE = 0;
// Movimiento mínimo (px) para tratar un gesto como drag y no como click/selección.
const DRAG_THRESHOLD_PX = 4;
const PERCENT_MAX = 100;

const inputClass =
  'w-full rounded-lg border border-brand-line bg-brand-ink px-3 py-2 text-sm text-brand-text outline-none focus:border-brand-magenta';

const clampPercent = (value: number) => Math.min(PERCENT_MAX, Math.max(0, value));

type CreatedTableRow = Extract<
  Awaited<ReturnType<typeof createTableAction>>,
  { success: true }
>['data'];

function mapRowToAdminTable(row: CreatedTableRow): AdminTable {
  return {
    id: row.id,
    label: row.label,
    sectorId: row.sectorId,
    capacity: row.capacity,
    basePrice: Number(row.basePrice),
    posX: Number(row.posX),
    posY: Number(row.posY),
    isActive: row.isActive,
  };
}

export interface TableMapEditorProps {
  venueId: string;
  mapImageUrl: string | null;
  sectors: AdminSector[];
  tables: AdminTable[];
  onTablesChange: Dispatch<SetStateAction<AdminTable[]>>;
}

export function TableMapEditor({
  venueId,
  mapImageUrl,
  sectors,
  tables,
  onTablesChange,
}: TableMapEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; moved: boolean } | null>(
    null,
  );
  const [placingSectorId, setPlacingSectorId] = useState(sectors[0]?.id ?? '');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedTable = tables.find((table) => table.id === selectedId) ?? null;

  function percentFromEvent(event: ReactPointerEvent | { clientX: number; clientY: number }) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: clampPercent(((event.clientX - rect.left) / rect.width) * PERCENT_MAX),
      y: clampPercent(((event.clientY - rect.top) / rect.height) * PERCENT_MAX),
    };
  }

  function sectorColor(sectorId: string) {
    return sectors.find((sector) => sector.id === sectorId)?.colorHex ?? 'var(--brand-magenta)';
  }

  function onHotspotPointerDown(event: ReactPointerEvent<HTMLButtonElement>, tableId: string) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { id: tableId, startX: event.clientX, startY: event.clientY, moved: false };
  }

  function onHotspotPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (!drag.moved && distance < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    const { x, y } = percentFromEvent(event);
    onTablesChange((prev) =>
      prev.map((table) => (table.id === drag.id ? { ...table, posX: x, posY: y } : table)),
    );
  }

  async function onHotspotPointerUp(event: ReactPointerEvent<HTMLButtonElement>, tableId: string) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (!drag.moved) {
      setSelectedId(tableId);
      return;
    }
    const { x, y } = percentFromEvent(event);
    const result = await updateTablePositionAction({ tableId, posX: x, posY: y });
    if (!result.success) setError(result.error);
  }

  async function onMapClick(event: ReactPointerEvent<HTMLDivElement>) {
    const sector = sectors.find((current) => current.id === placingSectorId);
    if (!sector) {
      setError('Creá un sector y seleccionalo para colocar mesas.');
      return;
    }
    const { x, y } = percentFromEvent(event);
    const countInSector = tables.filter((table) => table.sectorId === sector.id).length;
    const label = `${sector.name.charAt(0).toUpperCase()}${countInSector + 1}`;

    setPending(true);
    setError(null);
    const result = await createTableAction({
      venueId,
      sectorId: sector.id,
      label,
      capacity: DEFAULT_CAPACITY,
      basePrice: DEFAULT_BASE_PRICE,
      posX: x,
      posY: y,
    });
    setPending(false);

    if (!result.success) {
      setError(result.error);
      return;
    }
    const created = mapRowToAdminTable(result.data);
    onTablesChange((prev) => [...prev, created]);
    setSelectedId(created.id);
  }

  return (
    <section className="rounded-2xl border border-brand-line bg-brand-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl uppercase tracking-tight">Mesas</h2>
        <label className="flex items-center gap-2 text-sm text-brand-muted">
          Colocar en
          <select
            value={placingSectorId}
            onChange={(event) => setPlacingSectorId(event.target.value)}
            className={inputClass}
          >
            {sectors.length === 0 ? (
              <option value="">Sin sectores</option>
            ) : (
              sectors.map((sector) => (
                <option key={sector.id} value={sector.id}>
                  {sector.name}
                </option>
              ))
            )}
          </select>
        </label>
      </div>

      <p className="mb-3 text-xs text-brand-muted">
        Clic en el croquis para colocar una mesa. Arrastrá una mesa para moverla. Clic en
        una mesa para editarla.
      </p>

      <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
        <div
          className={cn(
            'relative w-full overflow-hidden rounded-xl border border-brand-line bg-brand-surface-2',
            // Sin croquis: el lienzo no tiene una forma real que respetar, así
            // que se agranda para que 90+ mesas no queden amontonadas, con
            // scroll propio en vez de estirar la página (mismo criterio que
            // VenueMap cuando el venue todavía no subió su foto).
            mapImageUrl ? 'aspect-[16/10]' : 'max-h-[70vh] overflow-y-auto',
          )}
        >
          <div
            ref={containerRef}
            onClick={onMapClick}
            className={cn('relative w-full', !mapImageUrl && 'min-h-[1400px]')}
            style={
              mapImageUrl
                ? { backgroundImage: `url(${mapImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                : undefined
            }
          >
            {!mapImageUrl ? (
              <span className="pointer-events-none absolute inset-x-0 top-6 text-center font-mono text-xs uppercase tracking-wider text-brand-muted">
                Sin croquis cargado
              </span>
            ) : null}

            {tables.map((table) => {
              const isSelected = table.id === selectedId;
              return (
                <button
                  key={table.id}
                  type="button"
                  onClick={(event) => event.stopPropagation()}
                  onPointerDown={(event) => onHotspotPointerDown(event, table.id)}
                  onPointerMove={onHotspotPointerMove}
                  onPointerUp={(event) => onHotspotPointerUp(event, table.id)}
                  style={{ left: `${table.posX}%`, top: `${table.posY}%` }}
                  className={cn(
                    'absolute -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none transition-transform active:cursor-grabbing',
                    isSelected && 'scale-110 drop-shadow-[0_0_10px_rgba(255,255,255,0.6)]',
                    !table.isActive && 'opacity-40',
                  )}
                  title={table.label}
                >
                  <LoungeIcon
                    size={iconSizeForCapacity(table.capacity)}
                    label={table.label}
                    fillColor={sectorColor(table.sectorId)}
                    labelClassName="fill-brand-ink"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {selectedTable ? (
          <TableInspector
            key={selectedTable.id}
            table={selectedTable}
            sectors={sectors}
            onSaved={(updated) => {
              onTablesChange((prev) =>
                prev.map((table) => (table.id === updated.id ? updated : table)),
              );
            }}
            onDeleted={(deletedId) => {
              onTablesChange((prev) => prev.filter((table) => table.id !== deletedId));
              setSelectedId(null);
            }}
            onClose={() => setSelectedId(null)}
          />
        ) : (
          <p className="hidden text-sm text-brand-muted lg:block">
            Ninguna mesa seleccionada.
          </p>
        )}
      </div>

      {error ? <p className="mt-3 text-sm text-brand-magenta">{error}</p> : null}
      {pending ? <p className="mt-3 text-sm text-brand-muted">Guardando…</p> : null}
    </section>
  );
}

interface TableInspectorProps {
  table: AdminTable;
  sectors: AdminSector[];
  onSaved: (table: AdminTable) => void;
  onDeleted: (tableId: string) => void;
  onClose: () => void;
}

// Panel de edición de la mesa seleccionada. Se remonta por mesa (key en el
// padre), así el estado local arranca siempre desde la mesa actual.
function TableInspector({ table, sectors, onSaved, onDeleted, onClose }: TableInspectorProps) {
  const [sectorId, setSectorId] = useState(table.sectorId);
  const [label, setLabel] = useState(table.label);
  const [capacity, setCapacity] = useState(table.capacity.toString());
  const [basePrice, setBasePrice] = useState(table.basePrice.toString());
  const [isActive, setIsActive] = useState(table.isActive);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const result = await updateTableAction({
      tableId: table.id,
      sectorId,
      label,
      capacity: Number(capacity),
      basePrice: Number(basePrice),
      isActive,
    });
    setPending(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    onSaved(mapRowToAdminTable(result.data));
  }

  async function onDelete() {
    setError(null);
    setPending(true);
    const result = await deleteTableAction({ tableId: table.id });
    setPending(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    onDeleted(table.id);
  }

  return (
    <form
      onSubmit={onSave}
      className="flex flex-col gap-3 rounded-xl border border-brand-line bg-brand-ink p-4"
    >
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-wider text-brand-muted">Mesa</p>
        <button
          type="button"
          onClick={onClose}
          className="font-mono text-xs uppercase text-brand-muted hover:text-brand-text"
        >
          Cerrar
        </button>
      </div>

      <input
        className={inputClass}
        value={label}
        onChange={(event) => setLabel(event.target.value)}
        placeholder="Etiqueta"
        required
      />

      <select
        className={inputClass}
        value={sectorId}
        onChange={(event) => setSectorId(event.target.value)}
      >
        {sectors.map((sector) => (
          <option key={sector.id} value={sector.id}>
            {sector.name}
          </option>
        ))}
      </select>

      <label className="flex items-center justify-between gap-2 text-sm text-brand-muted">
        Capacidad
        <input
          className={`${inputClass} max-w-24`}
          type="number"
          min={1}
          max={50}
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
        />
      </label>

      <label className="flex items-center justify-between gap-2 text-sm text-brand-muted">
        Precio (BOB)
        <input
          className={`${inputClass} max-w-28`}
          type="number"
          min={0}
          step="0.01"
          value={basePrice}
          onChange={(event) => setBasePrice(event.target.value)}
        />
      </label>

      <label className="flex items-center gap-2 text-sm text-brand-muted">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(event) => setIsActive(event.target.checked)}
        />
        Activa
      </label>

      {error ? <p className="text-sm text-brand-magenta">{error}</p> : null}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-brand-magenta px-4 py-2 text-sm font-semibold text-white hover:bg-brand-magenta/90 disabled:opacity-50"
        >
          {pending ? 'Guardando…' : 'Guardar'}
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={pending}
          className="rounded-full border border-brand-line px-4 py-2 text-sm font-semibold text-brand-magenta hover:border-brand-magenta disabled:opacity-50"
        >
          Borrar
        </button>
      </div>
    </form>
  );
}
