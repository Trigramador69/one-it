import { cn } from '@/lib/utils/cn';

// Ícono "lounge" (booth en U, vista de planta) — el elemento visual
// característico de una mesa en todo el proyecto (ver docs/guia-diseno).
// Se usa tanto en el mapa público (VenueMap) como en el editor visual del
// admin (TableMapEditor), para que una mesa se vea igual en los dos lugares.
export const LOUNGE_PATH = 'M4,4 L44,4 L44,44 L33,44 L33,18 L15,18 L15,44 L4,44 Z';

// Un lounge de 8 personas se lee mejor más grande que una mesa de 4; escala
// con la capacidad real en vez de asumir qué sector es.
export function iconSizeForCapacity(capacity: number) {
  return capacity >= 6 ? 52 : 44;
}

export interface LoungeIconProps {
  size: number;
  label: string;
  /** Clases Tailwind (fill-*, drop-shadow-*) para colores fijos y conocidos. */
  fillClassName?: string;
  /** Color crudo (ej. el hex de un sector) para colores dinámicos en runtime. */
  fillColor?: string;
  labelClassName?: string;
}

export function LoungeIcon({
  size,
  label,
  fillClassName,
  fillColor,
  labelClassName,
}: LoungeIconProps) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className="overflow-visible">
      <path d={LOUNGE_PATH} fill="rgba(0,0,0,0.4)" transform="translate(1,2)" />
      <path
        d={LOUNGE_PATH}
        className={fillClassName}
        style={fillColor ? { fill: fillColor } : undefined}
      />
      <rect x="7" y="7" width="34" height="6" rx="2" fill="rgba(255,255,255,0.12)" />
      <text
        x="24"
        y="36"
        textAnchor="middle"
        dominantBaseline="middle"
        className={cn('select-none font-mono text-[9px] font-medium', labelClassName ?? 'fill-white')}
      >
        {label}
      </text>
    </svg>
  );
}
