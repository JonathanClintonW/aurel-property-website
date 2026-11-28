'use client';

import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { UnitPlan } from '@/components/plan/UnitPlan';
import { Chip } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ORIENTATION_LABEL, formatArea, formatBaths, formatElevation, formatPrice, formatSqft } from '@/lib/format';
import type { Unit } from '@/lib/inventory/types';
import { estimateMonthly } from '@/lib/mortgage';
import { MortgageCalculator } from './MortgageCalculator';
import { UnitActions } from './UnitActions';

export function UnitSpecs({ unit, columns = 2 }: { unit: Unit; columns?: 2 | 3 }) {
  const rows: Array<[string, string]> = [
    ['Level', `${unit.level}`],
    ['Elevation', formatElevation(unit.elevation)],
    ['Type', unit.typeLabel],
    ['Bedrooms', String(unit.bedrooms)],
    ['Bathrooms', formatBaths(unit.bathrooms)],
    ['Aspect', ORIENTATION_LABEL[unit.orientation]],
    ['Interior', formatArea(unit.interiorArea)],
    ['Balcony', formatArea(unit.balconyArea)],
    ['Total', `${formatArea(unit.totalArea)} · ${formatSqft(unit.totalArea)}`],
    ['Price per m²', formatPrice(unit.pricePerSqm, unit.currency)],
    ['Est. monthly', formatPrice(estimateMonthly(unit.price), unit.currency)],
    ['Unit ID', `${unit.buildingId} / ${unit.floorId} / ${unit.unitId}`],
  ];
  return (
    <dl className={`grid grid-cols-1 gap-x-8 ${columns === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'}`}>
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-4 border-b border-[var(--hairline)] py-2.5">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/45">{k}</dt>
          <dd className="tabular text-right text-[13px] text-ivory/90">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function UnitDetailPanel({ unit, show3D = true, showDetailsLink = true }: { unit: Unit; show3D?: boolean; showDetailsLink?: boolean }) {
  const [dims, setDims] = useState(false);
  return (
    <section aria-labelledby={`unit-${unit.code}-title`} className="space-y-7">
      <header>
        <p className="eyebrow text-champagne">
          Level {unit.level} &middot; {ORIENTATION_LABEL[unit.orientation]} aspect
        </p>
        <h2 id={`unit-${unit.code}-title`} className="display mt-3 text-5xl text-ivory">
          Residence {unit.code}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="font-serif text-xl italic text-champagne-soft">{unit.typeLabel}</p>
          <StatusBadge status={unit.availability} />
        </div>
        <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="tabular font-serif text-4xl text-ivory">{formatPrice(unit.price, unit.currency)}</span>
          <span className="text-[11px] uppercase tracking-[0.2em] text-ivory/45">Sample price</span>
        </p>
      </header>
      <div>
        <div className="border border-[var(--hairline)] bg-obsidian p-3">
          <UnitPlan template={unit.layout.template} unitId={unit.layout.unit} dimensions={dims} ariaLabel={`Floor plan of Residence ${unit.code}`} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <Chip active={dims} onClick={() => setDims((d) => !d)}>
            Dimensions
          </Chip>
          <a href={`${unit.floorPlanRef}?inline=1`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/55 hover:text-ivory">
            Open full plan <ArrowUpRight size={13} strokeWidth={1.5} />
          </a>
        </div>
      </div>
      <UnitSpecs unit={unit} />
      <div>
        <p className="eyebrow mb-3 text-ivory/50">The view</p>
        <p className="text-[14px] leading-relaxed text-ivory/80">{unit.viewDescription}.</p>
        <ul className="mt-4 space-y-1.5">
          {unit.features.map((f) => (
            <li key={f} className="flex items-start gap-3 text-[13px] text-ivory/75">
              <span aria-hidden className="mt-[7px] h-1 w-1 shrink-0 bg-champagne" />
              {f}
            </li>
          ))}
        </ul>
      </div>
      <UnitActions unit={unit} show3D={show3D} />
      <details className="group border-t border-[var(--hairline)] pt-5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-semibold uppercase tracking-[0.22em] text-ivory/75 hover:text-ivory">
          Mortgage estimate
          <span aria-hidden className="text-champagne transition-transform duration-300 group-open:rotate-45">+</span>
        </summary>
        <div className="mt-5">
          <MortgageCalculator price={unit.price} currency={unit.currency} compact />
        </div>
      </details>
      {showDetailsLink && (
        <Link href={`/residences/${unit.code}`} className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne hover:text-champagne-soft">
          Full residence details <ArrowUpRight size={14} strokeWidth={1.5} />
        </Link>
      )}
    </section>
  );
}
