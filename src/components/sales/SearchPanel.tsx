'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { filterUnits, sortUnits, type SortKey } from '@/lib/filters';
import type { Unit } from '@/lib/inventory/types';
import { useAurelStore } from '@/store/useAurelStore';
import { FilterControls } from './FilterControls';
import { UnitCard } from './UnitCard';

export const SORT_OPTIONS: Array<{ id: SortKey; label: string }> = [
  { id: 'level-desc', label: 'Highest level first' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'area-desc', label: 'Largest first' },
];

export function SortSelect({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) {
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="label-caps text-ivory/50">
        Sort
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as SortKey)}
        className="h-9 border border-[var(--hairline)] bg-obsidian px-3 text-[12px] text-ivory focus:border-champagne focus:outline-none"
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function SearchPanel({ onSelectUnit }: { onSelectUnit?: (u: Unit) => void }) {
  const panel = useAurelStore((s) => s.panel);
  const setPanel = useAurelStore((s) => s.setPanel);
  const inventory = useAurelStore((s) => s.inventory);
  const loadInventory = useAurelStore((s) => s.loadInventory);
  const filters = useAurelStore((s) => s.filters);
  const setFilters = useAurelStore((s) => s.setFilters);
  const resetFilters = useAurelStore((s) => s.resetFilters);
  const navigate = useAurelStore((s) => s.navigate);
  const selectedUnit = useAurelStore((s) => s.nav.unit);
  const [sort, setSort] = useState<SortKey>('level-desc');
  const open = panel === 'search';

  useEffect(() => {
    if (open && !inventory) void loadInventory();
  }, [open, inventory, loadInventory]);

  const units = useMemo(() => inventory?.units ?? [], [inventory]);
  const results = useMemo(() => sortUnits(filterUnits(units, filters), sort), [units, filters, sort]);

  const select = (u: Unit) => {
    if (onSelectUnit) onSelectUnit(u);
    else navigate({ mode: 'APARTMENT', unit: u.unitId });
    if (typeof window !== 'undefined' && window.innerWidth < 1024) setPanel(null);
  };

  return (
    <Sheet open={open} onClose={() => setPanel(null)} eyebrow="Explore Residences" title="Find your residence" modal={false} width="sm:w-[460px]">
      {!inventory ? (
        <div className="space-y-3" aria-busy>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="h-28 animate-pulse border border-[var(--hairline)] bg-ivory/[0.03]" />
          ))}
        </div>
      ) : (
        <>
          <FilterControls filters={filters} onChange={setFilters} onReset={resetFilters} units={units} resultCount={results.length} />
          <div className="mt-9 flex items-center justify-between gap-3 border-t border-[var(--hairline)] pt-5">
            <p className="eyebrow text-ivory/60">{results.length === 1 ? '1 residence' : `${results.length} residences`}</p>
            <SortSelect value={sort} onChange={setSort} />
          </div>
          {results.length === 0 ? (
            <div className="mt-6 border border-dashed border-[var(--hairline-strong)] px-5 py-8 text-center">
              <p className="display text-2xl text-ivory">No residences match.</p>
              <p className="mt-2 text-[13px] text-ivory/55">Widen the price or level range, or reset the filters.</p>
              <button type="button" onClick={resetFilters} className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
                Reset filters
              </button>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {results.map((u) => (
                <li key={u.unitId}>
                  <UnitCard unit={u} onSelect={select} selected={u.unitId === selectedUnit} />
                </li>
              ))}
            </ul>
          )}
          <p className="mt-8 text-[11px] leading-relaxed text-ivory/40">{inventory.building.sampleNotice}</p>
        </>
      )}
    </Sheet>
  );
}
