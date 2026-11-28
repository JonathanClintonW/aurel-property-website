'use client';

import Link from 'next/link';
import { LEVEL_LOBBY, LEVEL_ROOF, RESIDENTIAL_FLOORS, templateForLevel, type TemplateId } from '@/lib/architecture/constants';
import { AVAILABILITY_LABEL, formatPrice } from '@/lib/format';
import type { Availability, Inventory, Unit } from '@/lib/inventory/types';
import { STATUS_COLOR, StatusDot, StatusLegend } from '@/components/ui/StatusBadge';
import { CountUp } from './CountUp';

const CATEGORIES: Array<{ template: TemplateId; name: string; levels: string; beds: string }> = [
  { template: 'A', name: 'Residences', levels: 'Levels 1–10', beds: '1–3 bedrooms' },
  { template: 'B', name: 'Sky Residences', levels: 'Levels 11–17', beds: '2–4 bedrooms' },
  { template: 'C', name: 'Penthouses', levels: 'Levels 18–20', beds: '3 bedrooms + library' },
];

export function categoryStats(units: Unit[], template: TemplateId) {
  const list = units.filter((u) => u.layout.template === template);
  const count = (a: Availability) => list.filter((u) => u.availability === a).length;
  const open = list.filter((u) => u.availability !== 'sold');
  return {
    total: list.length,
    available: count('available'),
    reserved: count('reserved'),
    sold: count('sold'),
    from: open.length ? Math.min(...open.map((u) => u.price)) : null,
  };
}

function Cell({ unit }: { unit: Unit }) {
  const color = STATUS_COLOR[unit.availability];
  const letter = unit.code.replace(/^\d+/, '');
  return (
    <Link
      href={`/?residence=${unit.code}`}
      title={`Residence ${unit.code} · ${AVAILABILITY_LABEL[unit.availability]}`}
      aria-label={`Residence ${unit.code}, ${unit.typeLabel}, ${AVAILABILITY_LABEL[unit.availability]}`}
      className={`inline-flex h-7 min-w-10 flex-1 items-center justify-center gap-1.5 border text-[10px] font-semibold tabular transition-colors hover:border-champagne hover:text-ivory ${unit.availability === 'sold' ? 'pattern-sold text-ivory/45' : 'text-ivory/80'}`}
      style={{ borderColor: `${color}80`, backgroundColor: unit.availability === 'available' ? `${color}1f` : unit.availability === 'reserved' ? `${color}14` : 'transparent' }}
    >
      <StatusDot status={unit.availability} />
      {letter}
    </Link>
  );
}

export function AvailabilityBoard({ inventory }: { inventory: Inventory | null }) {
  if (!inventory) {
    return (
      <div className="space-y-2" aria-busy>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-7 animate-pulse bg-ivory/5" />
        ))}
      </div>
    );
  }
  const units = inventory.units;
  const byLevel = new Map<number, Unit[]>();
  for (const u of units) byLevel.set(u.level, [...(byLevel.get(u.level) ?? []), u]);
  const totals = {
    total: units.length,
    available: units.filter((u) => u.availability === 'available').length,
    reserved: units.filter((u) => u.availability === 'reserved').length,
    sold: units.filter((u) => u.availability === 'sold').length,
  };
  const levels = [LEVEL_ROOF, ...Array.from({ length: RESIDENTIAL_FLOORS }, (_, i) => RESIDENTIAL_FLOORS - i), LEVEL_LOBBY];
  return (
    <div className="grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="min-w-0 space-y-10">
        <dl className="grid grid-cols-2 gap-px border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-4">
          {(
            [
              ['Residences', totals.total, 'text-ivory'],
              ['Available', totals.available, 'text-available'],
              ['Reserved', totals.reserved, 'text-reserved'],
              ['Sold', totals.sold, 'text-sold'],
            ] as const
          ).map(([label, value, tone]) => (
            <div key={label} className="bg-obsidian/85 p-5">
              <dt className="eyebrow text-ivory/50">{label}</dt>
              <dd className={`display mt-3 text-5xl ${tone}`}>
                <CountUp value={value} />
              </dd>
            </div>
          ))}
        </dl>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Availability by residence category (sample data)</caption>
          <thead>
            <tr className="border-b border-[var(--hairline)] text-[10px] uppercase tracking-[0.22em] text-ivory/45">
              <th scope="col" className="py-3 font-semibold">Collection</th>
              <th scope="col" className="py-3 text-right font-semibold">Avail.</th>
              <th scope="col" className="hidden py-3 text-right font-semibold sm:table-cell">Res.</th>
              <th scope="col" className="hidden py-3 text-right font-semibold sm:table-cell">Sold</th>
              <th scope="col" className="py-3 text-right font-semibold">From</th>
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((c) => {
              const s = categoryStats(units, c.template);
              return (
                <tr key={c.template} className="border-b border-[var(--hairline)] align-top">
                  <th scope="row" className="py-4 pr-4 font-normal">
                    <span className="block font-serif text-2xl leading-tight text-ivory">{c.name}</span>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-ivory/45">
                      {c.levels} &middot; {c.beds}
                    </span>
                  </th>
                  <td className="py-4 text-right tabular text-available">
                    {s.available}/{s.total}
                  </td>
                  <td className="hidden py-4 text-right tabular text-reserved sm:table-cell">{s.reserved}</td>
                  <td className="hidden py-4 text-right tabular text-sold sm:table-cell">{s.sold}</td>
                  <td className="py-4 text-right tabular text-champagne-soft">{s.from ? formatPrice(s.from, 'USD', true) : 'Sold out'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-[11px] leading-relaxed text-ivory/45">
          Sample prices and availability for a fictional development. Nothing shown here is an offer; a reservation is only held once a sales advisor confirms it.
        </p>
      </div>
      <div className="glass min-w-0 p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow text-champagne">Level by level</p>
          <StatusLegend includeSelected={false} />
        </div>
        <ol className="space-y-1.5" aria-label="Residences on each level, top to bottom">
          {levels.map((level) => {
            const list = (byLevel.get(level) ?? []).sort((a, b) => a.code.localeCompare(b.code));
            const label = level === LEVEL_ROOF ? 'R' : level === LEVEL_LOBBY ? 'G' : String(level);
            const amenity = level === LEVEL_ROOF ? 'Sky Deck · pool & gardens' : level === LEVEL_LOBBY ? 'Garden Lobby · pavilions' : null;
            const t = level >= 1 && level <= RESIDENTIAL_FLOORS ? templateForLevel(level) : null;
            return (
              <li key={level} className="flex items-center gap-3">
                <Link
                  href={amenity ? `/?view=amenities&amenity=${level === LEVEL_ROOF ? 'pool' : 'lobby'}` : `/?level=${level}`}
                  className="w-8 shrink-0 text-right font-serif text-[17px] leading-none text-ivory/70 tabular hover:text-champagne-soft"
                  aria-label={amenity ?? `Level ${level}, ${t === 'A' ? 'Residences' : t === 'B' ? 'Sky Residences' : 'Penthouses'}`}
                >
                  {label}
                </Link>
                {amenity ? (
                  <span className="flex h-7 flex-1 items-center border border-dashed border-[var(--hairline-strong)] px-3 text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/45">{amenity}</span>
                ) : (
                  <span className="flex flex-1 gap-1.5">
                    {list.map((u) => (
                      <Cell key={u.unitId} unit={u} />
                    ))}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
