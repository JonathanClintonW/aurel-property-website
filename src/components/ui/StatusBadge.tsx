import type { Availability } from '@/lib/inventory/types';
import { AVAILABILITY_LABEL } from '@/lib/format';

export const STATUS_COLOR: Record<Availability | 'selected', string> = {
  available: '#6fb08a',
  reserved: '#e0a84e',
  sold: '#9a7f7f',
  selected: '#c4a47c',
};

export function StatusDot({ status, className = '' }: { status: Availability | 'selected'; className?: string }) {
  const shape =
    status === 'sold' ? 'rotate-45 rounded-none' : status === 'reserved' ? 'rounded-none' : 'rounded-full';
  return (
    <span
      aria-hidden
      className={`inline-block h-2 w-2 shrink-0 ${shape} ${className}`}
      style={{ background: STATUS_COLOR[status] }}
    />
  );
}

export function StatusBadge({ status, size = 'md' }: { status: Availability; size?: 'sm' | 'md' }) {
  return (
    <span
      className={`inline-flex items-center gap-2 border font-semibold uppercase ${
        size === 'sm' ? 'h-6 px-2 text-[9px] tracking-[0.18em]' : 'h-7 px-2.5 text-[10px] tracking-[0.2em]'
      } ${status === 'sold' ? 'pattern-sold' : ''}`}
      style={{ borderColor: `${STATUS_COLOR[status]}66`, color: STATUS_COLOR[status] }}
    >
      <StatusDot status={status} />
      {AVAILABILITY_LABEL[status]}
    </span>
  );
}

export function StatusLegend({ className = '', includeSelected = true }: { className?: string; includeSelected?: boolean }) {
  const items: Array<{ key: Availability | 'selected'; label: string }> = [
    { key: 'available', label: 'Available' },
    { key: 'reserved', label: 'Reserved' },
    { key: 'sold', label: 'Sold' },
  ];
  if (includeSelected) items.push({ key: 'selected', label: 'Selected' });
  return (
    <ul className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${className}`} aria-label="Availability legend">
      {items.map((i) => (
        <li key={i.key} className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/70">
          <StatusDot status={i.key} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
