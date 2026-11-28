'use client';

import { Box, CalendarDays, X } from 'lucide-react';
import { UnitPlan } from '@/components/plan/UnitPlan';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ORIENTATION_LABEL, formatArea, formatBaths, formatPrice } from '@/lib/format';
import type { Unit } from '@/lib/inventory/types';
import { estimateMonthly } from '@/lib/mortgage';
import { useAurelStore } from '@/store/useAurelStore';

interface Row {
  label: string;
  value: (u: Unit) => string;
  metric?: (u: Unit) => number;
  best?: 'min' | 'max';
  bestLabel?: string;
}

const ROWS: Row[] = [
  { label: 'Type', value: (u) => u.typeLabel },
  { label: 'Level', value: (u) => `${u.level} · +${u.elevation.toFixed(1)} m`, metric: (u) => u.level, best: 'max', bestLabel: 'Highest' },
  { label: 'Bedrooms', value: (u) => String(u.bedrooms), metric: (u) => u.bedrooms, best: 'max', bestLabel: 'Most' },
  { label: 'Bathrooms', value: (u) => formatBaths(u.bathrooms), metric: (u) => u.bathrooms, best: 'max', bestLabel: 'Most' },
  { label: 'Interior', value: (u) => formatArea(u.interiorArea), metric: (u) => u.interiorArea, best: 'max', bestLabel: 'Largest' },
  { label: 'Balcony', value: (u) => formatArea(u.balconyArea), metric: (u) => u.balconyArea, best: 'max', bestLabel: 'Largest' },
  { label: 'Total area', value: (u) => formatArea(u.totalArea), metric: (u) => u.totalArea, best: 'max', bestLabel: 'Largest' },
  { label: 'Aspect', value: (u) => ORIENTATION_LABEL[u.orientation] },
  { label: 'View', value: (u) => u.viewDescription },
  { label: 'Price', value: (u) => formatPrice(u.price, u.currency), metric: (u) => u.price, best: 'min', bestLabel: 'Lowest' },
  { label: 'Price per m²', value: (u) => formatPrice(u.pricePerSqm, u.currency), metric: (u) => u.pricePerSqm, best: 'min', bestLabel: 'Lowest' },
  { label: 'Est. monthly', value: (u) => formatPrice(estimateMonthly(u.price), u.currency), metric: (u) => u.price, best: 'min', bestLabel: 'Lowest' },
];

function bestIds(units: Unit[], row: Row): Set<string> {
  if (!row.metric || !row.best || units.length < 2) return new Set();
  const values = units.map((u) => row.metric!(u));
  const target = row.best === 'min' ? Math.min(...values) : Math.max(...values);
  if (values.every((v) => v === target)) return new Set();
  return new Set(units.filter((u) => row.metric!(u) === target).map((u) => u.unitId));
}

export function UnitComparison({ units, onView }: { units: Unit[]; onView: (code: string) => void }) {
  const toggleCompare = useAurelStore((s) => s.toggleCompare);
  const openForm = useAurelStore((s) => s.openForm);

  if (!units.length) {
    return (
      <div className="border border-dashed border-[var(--hairline-strong)] px-6 py-12 text-center">
        <p className="display text-3xl text-ivory">Nothing to compare yet.</p>
        <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-ivory/60">
          Use <span className="text-ivory">Compare</span> on any residence to add it here. You can compare up to three side by side.
        </p>
      </div>
    );
  }

  return (
    <div className="thin-scrollbar -mx-6 overflow-x-auto px-6 sm:-mx-9 sm:px-9">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <caption className="sr-only">Side-by-side comparison of {units.length} residences</caption>
        <thead>
          <tr>
            <th scope="col" className="w-36 align-bottom pb-4">
              <span className="eyebrow text-ivory/45">Sample data</span>
            </th>
            {units.map((u) => (
              <th key={u.unitId} scope="col" className="min-w-[200px] px-3 pb-4 align-top font-normal">
                <div className="relative border border-[var(--hairline)] bg-obsidian p-2">
                  <UnitPlan template={u.layout.template} unitId={u.layout.unit} labels={false} northArrow={false} scaleBar={false} ariaLabel={`Plan of Residence ${u.code}`} />
                  <button
                    type="button"
                    onClick={() => toggleCompare(u.unitId)}
                    aria-label={`Remove Residence ${u.code} from comparison`}
                    className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center bg-obsidian/80 text-ivory/70 hover:text-ivory"
                  >
                    <X size={15} strokeWidth={1.5} />
                  </button>
                </div>
                <p className="display mt-3 text-[26px] text-ivory">Residence {u.code}</p>
                <div className="mt-2">
                  <StatusBadge status={u.availability} size="sm" />
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const best = bestIds(units, row);
            return (
              <tr key={row.label} className="border-t border-[var(--hairline)]">
                <th scope="row" className="py-3 pr-3 align-top text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/50">
                  {row.label}
                </th>
                {units.map((u) => (
                  <td key={u.unitId} className="px-3 py-3 align-top text-[13px] text-ivory/85">
                    <span className="tabular">{row.value(u)}</span>
                    {best.has(u.unitId) && (
                      <span className="ml-2 inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-champagne">
                        <span aria-hidden className="h-1 w-1 bg-champagne" />
                        {row.bestLabel}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
          <tr className="border-t border-[var(--hairline)]">
            <th scope="row" className="sr-only">
              Actions
            </th>
            <td aria-hidden />
            {units.map((u) => (
              <td key={u.unitId} className="px-3 pt-5">
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onView(u.code)}
                    className="inline-flex h-10 items-center justify-center gap-2 border border-[var(--hairline-strong)] text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory hover:border-champagne"
                  >
                    <Box size={14} strokeWidth={1.5} /> View in 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => openForm('viewing', u.unitId)}
                    className="inline-flex h-10 items-center justify-center gap-2 bg-champagne text-[10px] font-semibold uppercase tracking-[0.18em] text-obsidian hover:bg-champagne-soft"
                  >
                    <CalendarDays size={14} strokeWidth={1.5} /> Book Viewing
                  </button>
                </div>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
