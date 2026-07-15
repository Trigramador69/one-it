'use client';

import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import {
  createSectorAction,
  updateSectorAction,
  deleteSectorAction,
} from '@/server/actions/sector.action';
import type { AdminSector } from './types';

// El admin ingresa la comisión en % (10, 15); se guarda como fracción (0.10).
const PERCENT_DIVISOR = 100;
const DEFAULT_COMMISSION_PERCENT = '10';
const DEFAULT_SECTOR_COLOR = '#22c55e';

const inputClass =
  'w-full rounded-lg border border-brand-line bg-brand-ink px-3 py-2 text-sm text-brand-text outline-none focus:border-brand-magenta';

type SectorRow = Awaited<ReturnType<typeof createSectorAction>>;

function extractSector(result: Extract<SectorRow, { success: true }>): AdminSector {
  const { id, name, commissionRate, colorHex } = result.data;
  return { id, name, commissionRate: Number(commissionRate), colorHex };
}

export interface SectorManagerProps {
  venueId: string;
  sectors: AdminSector[];
  onSectorsChange: Dispatch<SetStateAction<AdminSector[]>>;
}

export function SectorManager({ venueId, sectors, onSectorsChange }: SectorManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [commissionPercent, setCommissionPercent] = useState(DEFAULT_COMMISSION_PERCENT);
  const [colorHex, setColorHex] = useState(DEFAULT_SECTOR_COLOR);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setCommissionPercent(DEFAULT_COMMISSION_PERCENT);
    setColorHex(DEFAULT_SECTOR_COLOR);
    setError(null);
  }

  function startEdit(sector: AdminSector) {
    setEditingId(sector.id);
    setName(sector.name);
    setCommissionPercent((sector.commissionRate * PERCENT_DIVISOR).toString());
    setColorHex(sector.colorHex ?? DEFAULT_SECTOR_COLOR);
    setError(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const commissionRate = Number(commissionPercent) / PERCENT_DIVISOR;
    const result = editingId
      ? await updateSectorAction({ sectorId: editingId, name, commissionRate, colorHex })
      : await createSectorAction({ venueId, name, commissionRate, colorHex });
    setPending(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    const saved = extractSector(result);
    onSectorsChange((prev) =>
      editingId ? prev.map((sector) => (sector.id === saved.id ? saved : sector)) : [...prev, saved],
    );
    resetForm();
  }

  async function onDelete(sector: AdminSector) {
    setError(null);
    setPending(true);
    const result = await deleteSectorAction({ sectorId: sector.id });
    setPending(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    onSectorsChange((prev) => prev.filter((current) => current.id !== sector.id));
    if (editingId === sector.id) resetForm();
  }

  return (
    <section className="rounded-2xl border border-brand-line bg-brand-surface p-5">
      <h2 className="mb-4 font-display text-xl uppercase tracking-tight">Sectores</h2>

      <ul className="mb-5 flex flex-col gap-2">
        {sectors.length === 0 ? (
          <li className="text-sm text-brand-muted">Todavía no hay sectores.</li>
        ) : (
          sectors.map((sector) => (
            <li
              key={sector.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-brand-line bg-brand-ink px-3 py-2"
            >
              <span className="flex items-center gap-2">
                <span
                  className="inline-block h-3 w-3 rounded-full"
                  style={{ backgroundColor: sector.colorHex ?? 'var(--brand-muted)' }}
                />
                <span className="text-sm font-semibold">{sector.name}</span>
                <span className="font-mono text-xs text-brand-muted">
                  {Math.round(sector.commissionRate * PERCENT_DIVISOR)}%
                </span>
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(sector)}
                  className="font-mono text-xs uppercase text-brand-amber hover:underline"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(sector)}
                  disabled={pending}
                  className="font-mono text-xs uppercase text-brand-magenta hover:underline disabled:opacity-50"
                >
                  Borrar
                </button>
              </span>
            </li>
          ))
        )}
      </ul>

      <form onSubmit={onSubmit} className="flex flex-col gap-3 border-t border-brand-line pt-4">
        <p className="font-mono text-xs uppercase tracking-wider text-brand-muted">
          {editingId ? 'Editar sector' : 'Nuevo sector'}
        </p>
        <input
          className={inputClass}
          placeholder="Nombre (VIP, General…)"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
        <div className="flex gap-3">
          <label className="flex flex-1 items-center gap-2 text-sm text-brand-muted">
            Comisión %
            <input
              className={inputClass}
              type="number"
              min={0}
              max={100}
              step={1}
              value={commissionPercent}
              onChange={(event) => setCommissionPercent(event.target.value)}
              required
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-brand-muted">
            Color
            <input
              type="color"
              value={colorHex}
              onChange={(event) => setColorHex(event.target.value)}
              className="h-9 w-10 cursor-pointer rounded border border-brand-line bg-transparent"
            />
          </label>
        </div>

        {error ? <p className="text-sm text-brand-magenta">{error}</p> : null}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-brand-magenta px-4 py-2 text-sm font-semibold text-white hover:bg-brand-magenta/90 disabled:opacity-50"
          >
            {pending ? 'Guardando…' : editingId ? 'Guardar' : 'Agregar'}
          </button>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-full border border-brand-line px-4 py-2 text-sm font-semibold text-brand-text hover:border-brand-magenta"
            >
              Cancelar
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
