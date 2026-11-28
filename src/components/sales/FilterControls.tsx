'use client';

import { RotateCcw } from 'lucide-react';
import { useId, useMemo, type ReactNode } from 'react';
import { Chip } from '@/components/ui/Button';
import { AnimatedCounter } from '@/components/ui/Motion';
import { StatusDot } from '@/components/ui/StatusBadge';
import { AVAILABILITY_LABEL, formatPrice } from '@/lib/format';
import { TYPE_OPTIONS, VIEW_OPTIONS, filterBounds, isFilterActive, type UnitFilters } from '@/lib/filters';
import type { Availability, Unit } from '@/lib/inventory/types';

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export function DualRange({
  label,
  min,
  max,
  step,
  value,
  onChange,
  format,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: [number, number] | null;
  onChange: (v: [number, number] | null) => void;
  format: (v: number) => string;
}) {
  const id = useId();
  const a = Math.max(min, Math.min(value?.[0] ?? min, max));
  const b = Math.min(max, Math.max(value?.[1] ?? max, min));
  const span = max - min || 1;
  const pct = (v: number) => ((v - min) / span) * 100;
  const commit = (na: number, nb: number) => onChange(na <= min && nb >= max ? null : [na, nb]);
  const thumb =
    'aurel-range pointer-events-none absolute inset-x-0 top-0 [&::-moz-range-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:pointer-events-auto';
  return (
    <div role="group" aria-labelledby={id}>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <span id={id} className="label-caps text-ivory/60">
          {label}
        </span>
        <span className="tabular text-[12px] text-ivory/85">
          {format(a)} &ndash; {format(b)}
        </span>
      </div>
      <div className="relative h-[22px]">
        <div aria-hidden className="absolute top-1/2 h-px bg-champagne" style={{ left: `${pct(a)}%`, right: `${100 - pct(b)}%` }} />
        <input
          type="range"
          className={thumb}
          min={min}
          max={max}
          step={step}
          value={a}
          aria-label={`${label} minimum`}
          aria-valuetext={format(a)}
          onChange={(e) => commit(Math.min(Number(e.target.value), b - step), b)}
        />
        <input
          type="range"
          className={thumb}
          min={min}
          max={max}
          step={step}
          value={b}
          aria-label={`${label} maximum`}
          aria-valuetext={format(b)}
          onChange={(e) => commit(a, Math.max(Number(e.target.value), a + step))}
        />
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="label-caps mb-2.5 text-ivory/60">{label}</legend>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </fieldset>
  );
}

const AVAIL: Availability[] = ['available', 'reserved', 'sold'];

export function FilterControls({
  filters,
  onChange,
  onReset,
  units,
  resultCount,
}: {
  filters: UnitFilters;
  onChange: (patch: Partial<UnitFilters>) => void;
  onReset: () => void;
  units: Unit[];
  resultCount: number;
}) {
  const bounds = useMemo(() => filterBounds(units), [units]);
  const active = isFilterActive(filters);
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 border-b border-[var(--hairline)] pb-4">
        <p className="text-[13px] text-ivory/65" aria-live="polite">
          <AnimatedCounter value={resultCount} className="display mr-2 text-4xl text-ivory" duration={0.5} />
          of {units.length} residences
        </p>
        <button
          type="button"
          onClick={onReset}
          disabled={!active}
          className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne transition-opacity hover:text-champagne-soft disabled:opacity-30"
        >
          <RotateCcw size={13} strokeWidth={1.5} /> Reset
        </button>
      </div>
      <DualRange
        label="Price"
        min={bounds.price[0]}
        max={bounds.price[1]}
        step={50000}
        value={filters.price}
        onChange={(v) => onChange({ price: v })}
        format={(v) => formatPrice(v, 'USD', true)}
      />
      <DualRange
        label="Level"
        min={bounds.levels[0]}
        max={bounds.levels[1]}
        step={1}
        value={filters.levels}
        onChange={(v) => onChange({ levels: v })}
        format={(v) => `L${v}`}
      />
      <DualRange
        label="Total area"
        min={bounds.area[0]}
        max={bounds.area[1]}
        step={5}
        value={filters.area}
        onChange={(v) => onChange({ area: v })}
        format={(v) => `${v} m²`}
      />
      <Group label="Bedrooms">
        {[1, 2, 3, 4].map((b) => (
          <Chip key={b} active={filters.bedrooms.includes(b)} onClick={() => onChange({ bedrooms: toggle(filters.bedrooms, b) })} label={`${b === 4 ? '4 or more' : b} bedroom${b === 1 ? '' : 's'}`}>
            {b === 4 ? '4+' : b}
          </Chip>
        ))}
      </Group>
      <Group label="Bathrooms">
        {[null, 1, 2, 3, 4].map((b) => (
          <Chip key={String(b)} active={filters.minBathrooms === b} onClick={() => onChange({ minBathrooms: b })} label={b === null ? 'Any number of bathrooms' : `At least ${b} bathrooms`}>
            {b === null ? 'Any' : `${b}+`}
          </Chip>
        ))}
      </Group>
      <Group label="View">
        {VIEW_OPTIONS.map((v) => (
          <Chip key={v.id} active={filters.views.includes(v.id)} onClick={() => onChange({ views: toggle(filters.views, v.id) })}>
            {v.label}
          </Chip>
        ))}
      </Group>
      <Group label="Residence type">
        {TYPE_OPTIONS.map((t) => (
          <Chip key={t.id} active={filters.types.includes(t.id)} onClick={() => onChange({ types: toggle(filters.types, t.id) })}>
            {t.label}
          </Chip>
        ))}
      </Group>
      <Group label="Availability">
        {AVAIL.map((a) => (
          <Chip key={a} active={filters.availability.includes(a)} onClick={() => onChange({ availability: toggle(filters.availability, a) })}>
            <StatusDot status={a} />
            {AVAILABILITY_LABEL[a]}
          </Chip>
        ))}
      </Group>
    </div>
  );
}
