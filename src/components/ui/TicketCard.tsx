import { cn } from '@/lib/utils/cn';
import styles from './TicketCard.module.css';

// Event ticket card — the platform's signature component (see docs/guia-diseno).
// Data-driven: every field arrives as a prop, nothing about a specific event or
// venue is hardcoded, so the same card renders any listing.
export interface TicketCardProps {
  category: string;
  title: string;
  meta: string;
  onSelect?: () => void;
}

export function TicketCard({ category, title, meta, onSelect }: TicketCardProps) {
  return (
    <article
      className={cn(
        'group overflow-hidden rounded-2xl border border-brand-line bg-brand-surface transition-all duration-200',
        'hover:-translate-y-1 hover:border-brand-magenta',
        onSelect && 'cursor-pointer',
      )}
      onClick={onSelect}
    >
      <div className={cn(styles.image, 'relative h-36')}>
        <span className="absolute left-3 top-3 rounded-full bg-brand-ink/70 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-brand-amber">
          {category}
        </span>
      </div>

      <div className={styles.perforation} />

      <div className="px-5 pb-5 pt-4">
        <h3 className="mb-2 text-lg font-bold">{title}</h3>
        <p className="font-mono text-xs text-brand-muted">{meta}</p>
      </div>
    </article>
  );
}
