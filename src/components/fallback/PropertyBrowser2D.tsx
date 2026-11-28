'use client';

import { Building2, LayoutGrid, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FloorPlan } from '@/components/plan/FloorPlan';
import { FilterControls } from '@/components/sales/FilterControls';
import { SortSelect } from '@/components/sales/SearchPanel';
import { UnitCard } from '@/components/sales/UnitCard';
import { UnitDetailPanel } from '@/components/sales/UnitDetail';
import { StatusDot, StatusLegend } from '@/components/ui/StatusBadge';
import { LEVEL_LOBBY, LEVEL_ROOF, levelLabel } from '@/lib/architecture/constants';
import { filterUnits, isFilterActive, sortUnits, type SortKey } from '@/lib/filters';
import { formatElevation, formatPrice } from '@/lib/format';
import type { Availability, Floor, Inventory, Unit } from '@/lib/inventory/types';
import { useAurelStore } from '@/store/useAurelStore';

function readUrl(): { level: number | null; residence: string | null } {
  if (typeof window === 'undefined') return { level: null, residence: null };
  const p = new URLSearchParams(window.location.search);
  const level = p.get('level');
  return { level: level !== null && level !== '' ? Number(level) : null, residence: p.get('residence')?.toUpperCase() ?? null };
}

function writeUrl(level: number, residence: string | null) {
  if (typeof window === 'undefined') return;
  const p = new URLSearchParams();
  if (residence) p.set('residence', residence);
  else p.set('level', String(level));
  window.history.replaceState(window.history.state, '', `${window.location.pathname}?${p.toString()}`);
}

function LevelRow({
  floor,
  units,
  active,
  matches,
  filterActive,
  onSelect,
}: {
  floor: Floor;
  units: Unit[];
  active: boolean;
  matches: number;
  filterActive: boolean;
  onSelect: () => void;
}) {
  const available = units.filter((u) => u.availability === 'available').length;
  const amenity = floor.unitIds.length === 0;
  const dim = filterActive && !amenity && matches === 0;
  const description = amenity
    ? `${floor.label}, ${floor.categoryLabel}`
    : `${floor.label}, ${available} of ${units.length} residences available${filterActive ? `, ${matches} matching your filters` : ''}`;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      aria-label={description}
      className={`group flex w-full items-center gap-3 border-l-2 px-3 py-2 text-left transition-colors duration-300 ${
        active ? 'border-champagne bg-champagne/10' : 'border-transparent hover:bg-ivory/[0.04]'
      } ${dim ? 'opacity-35' : ''}`}
    >
      <span className={`tabular w-7 font-serif text-[20px] leading-none ${active ? 'text-champagne-soft' : 'text-ivory'}`}>{levelLabel(floor.level)}</span>
      <span className="flex flex-1 items-center gap-1">
        {amenity ? (
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory/45">{floor.level === LEVEL_ROOF ? 'Sky Deck' : 'Lobby'}</span>
        ) : (
          units.map((u) => <StatusDot key={u.unitId} status={u.availability} />)
        )}
      </span>
      {!amenity && (
        <span className="tabular text-[11px] text-ivory/55">
          {filterActive ? `${matches}` : `${available}/${units.length}`}
        </span>
      )}
    </button>
  );
}

export function PropertyBrowser2D({ inventory, embedded = false }: { inventory: Inventory; embedded?: boolean }) {
  const filters = useAurelStore((s) => s.filters);
  const setFilters = useAurelStore((s) => s.setFilters);
  const resetFilters = useAurelStore((s) => s.resetFilters);
  const detailRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<'levels' | 'search'>('levels');
  const [sort, setSort] = useState<SortKey>('price-asc');

  useEffect(() => {
    if (!useAurelStore.getState().inventory) useAurelStore.setState({ inventory, inventoryStatus: 'ready' });
  }, [inventory]);

  const floors = useMemo(() => [...inventory.floors].sort((a, b) => b.level - a.level), [inventory]);
  const unitsByLevel = useMemo(() => {
    const m = new Map<number, Unit[]>();
    for (const u of inventory.units) m.set(u.level, [...(m.get(u.level) ?? []), u]);
    return m;
  }, [inventory]);

  const defaultLevel = useMemo(() => {
    const withAvail = floors.filter((f) => (unitsByLevel.get(f.level) ?? []).some((u) => u.availability === 'available'));
    return withAvail.find((f) => f.level === 12)?.level ?? withAvail[0]?.level ?? 12;
  }, [floors, unitsByLevel]);

  const [level, setLevel] = useState<number>(defaultLevel);
  const [unitCode, setUnitCode] = useState<string | null>(null);

  useEffect(() => {
    const { level: l, residence } = readUrl();
    const unit = residence ? inventory.units.find((u) => u.unitId === residence) : undefined;
    if (unit) {
      setLevel(unit.level);
      setUnitCode(unit.unitId);
    } else if (l !== null && inventory.floors.some((f) => f.level === l)) setLevel(l);
  }, [inventory]);

  const filterActive = isFilterActive(filters);
  const matchingUnits = useMemo(() => filterUnits(inventory.units, filters), [inventory, filters]);
  const matchingIds = useMemo(() => new Set(matchingUnits.map((u) => u.unitId)), [matchingUnits]);

  const floor = floors.find((f) => f.level === level) ?? floors[0];
  const levelUnits = unitsByLevel.get(level) ?? [];
  const unit = unitCode ? inventory.units.find((u) => u.unitId === unitCode) : undefined;

  const statuses = useMemo(() => {
    const out: Record<string, Availability> = {};
    for (const u of levelUnits) out[u.layout.unit] = u.availability;
    return out;
  }, [levelUnits]);

  const matchingLetters = useMemo(
    () => (filterActive ? new Set(levelUnits.filter((u) => matchingIds.has(u.unitId)).map((u) => u.layout.unit)) : null),
    [filterActive, levelUnits, matchingIds],
  );

  const chooseLevel = useCallback((l: number) => {
    setLevel(l);
    setUnitCode(null);
    writeUrl(l, null);
  }, []);

  const chooseUnit = useCallback(
    (u: Unit, scroll = true) => {
      setLevel(u.level);
      setUnitCode(u.unitId);
      setView('levels');
      writeUrl(u.level, u.unitId);
      if (scroll && typeof window !== 'undefined' && window.innerWidth < 1280) {
        window.setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      }
    },
    [],
  );

  const amenities = floor && floor.unitIds.length === 0
    ? inventory.amenities.filter((a) => (floor.level === LEVEL_ROOF ? a.level === 'R' : floor.level === LEVEL_LOBBY ? a.level !== 'R' : false))
    : [];

  const prices = levelUnits.map((u) => u.price);
  const results = useMemo(() => sortUnits(matchingUnits, sort), [matchingUnits, sort]);

  return (
    <div className={embedded ? '' : 'mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-10'}>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)] pb-5">
        <div role="tablist" aria-label="Browse mode" className="flex gap-1">
          {[
            { id: 'levels' as const, label: 'Browse by level', icon: Building2 },
            { id: 'search' as const, label: filterActive ? `Search (${matchingUnits.length})` : 'Search all residences', icon: Search },
          ].map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={view === t.id}
              onClick={() => setView(t.id)}
              className={`inline-flex h-11 items-center gap-2 border px-4 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                view === t.id ? 'border-champagne bg-champagne/10 text-champagne-soft' : 'border-[var(--hairline)] text-ivory/70 hover:text-ivory'
              }`}
            >
              <t.icon size={15} strokeWidth={1.5} />
              {t.label}
            </button>
          ))}
        </div>
        <StatusLegend />
      </div>

      {view === 'search' ? (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <FilterControls filters={filters} onChange={setFilters} onReset={resetFilters} units={inventory.units} resultCount={matchingUnits.length} />
          </aside>
          <div>
            <div className="mb-5 flex items-center justify-between gap-3">
              <p className="eyebrow text-ivory/60">{results.length === 1 ? '1 residence' : `${results.length} residences`}</p>
              <SortSelect value={sort} onChange={setSort} />
            </div>
            {results.length === 0 ? (
              <div className="border border-dashed border-[var(--hairline-strong)] px-6 py-12 text-center">
                <p className="display text-3xl text-ivory">No residences match.</p>
                <button type="button" onClick={resetFilters} className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
                  Reset filters
                </button>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {results.map((u) => (
                  <li key={u.unitId}>
                    <UnitCard unit={u} onSelect={(x) => chooseUnit(x)} showPlan />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-[200px_minmax(0,1fr)_420px] xl:gap-10">
          <nav aria-label="Levels" className="xl:sticky xl:top-28 xl:self-start">
            <p className="eyebrow mb-3 hidden text-ivory/50 xl:block">Levels</p>
            <div className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-5 xl:hidden">
              {floors.map((f) => {
                const active = f.level === level;
                return (
                  <button
                    key={f.floorId}
                    type="button"
                    onClick={() => chooseLevel(f.level)}
                    aria-pressed={active}
                    aria-label={`${f.label}`}
                    className={`tabular h-11 min-w-11 shrink-0 border px-2 font-serif text-[18px] ${
                      active ? 'border-champagne bg-champagne/10 text-champagne-soft' : 'border-[var(--hairline)] text-ivory/80'
                    }`}
                  >
                    {levelLabel(f.level)}
                  </button>
                );
              })}
            </div>
            <ul className="hidden max-h-[calc(100dvh-180px)] overflow-y-auto thin-scrollbar xl:block">
              {floors.map((f) => {
                const us = unitsByLevel.get(f.level) ?? [];
                return (
                  <li key={f.floorId}>
                    <LevelRow
                      floor={f}
                      units={us}
                      active={f.level === level}
                      matches={us.filter((u) => matchingIds.has(u.unitId)).length}
                      filterActive={filterActive}
                      onSelect={() => chooseLevel(f.level)}
                    />
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="min-w-0">
            {floor && (
              <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow text-champagne">{floor.categoryLabel}</p>
                  <h2 className="display mt-2 text-5xl text-ivory sm:text-6xl">{floor.label}</h2>
                  <p className="mt-2 text-[13px] text-ivory/60">
                    {formatElevation(floor.elevation)} &middot; {floor.viewDescription}
                  </p>
                </div>
                {levelUnits.length > 0 && (
                  <dl className="flex gap-8 text-right">
                    <div>
                      <dt className="eyebrow text-ivory/45">Available</dt>
                      <dd className="tabular mt-1 font-serif text-3xl text-ivory">
                        {levelUnits.filter((u) => u.availability === 'available').length}
                        <span className="text-lg text-ivory/40">/{levelUnits.length}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="eyebrow text-ivory/45">From</dt>
                      <dd className="tabular mt-1 font-serif text-3xl text-ivory">{formatPrice(Math.min(...prices), 'USD', true)}</dd>
                    </div>
                  </dl>
                )}
              </header>
            )}

            {floor?.template ? (
              <>
                <div className="border border-[var(--hairline)] bg-obsidian p-3 sm:p-5">
                  <FloorPlan
                    template={floor.template}
                    statuses={statuses}
                    selected={unit && unit.level === level ? unit.layout.unit : null}
                    matching={matchingLetters}
                    onUnitClick={(letter) => {
                      const u = levelUnits.find((x) => x.layout.unit === letter);
                      if (u) chooseUnit(u);
                    }}
                    unitLabel={(letter) => `${level}${letter}`}
                    ariaLabel={`${floor.label} floor plan. Select a residence to see its details.`}
                  />
                </div>
                <ul className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {levelUnits.map((u) => (
                    <li key={u.unitId} className={filterActive && !matchingIds.has(u.unitId) ? 'opacity-45' : ''}>
                      <UnitCard unit={u} onSelect={(x) => chooseUnit(x)} selected={u.unitId === unitCode} />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <ul className="grid grid-cols-1 gap-px border border-[var(--hairline)] bg-[var(--hairline)] md:grid-cols-2">
                {amenities.map((a) => (
                  <li key={a.id} className="bg-obsidian p-6">
                    <p className="eyebrow text-champagne">{a.location}</p>
                    <h3 className="display mt-2 text-3xl text-ivory">{a.name}</h3>
                    <p className="mt-3 text-[14px] leading-relaxed text-ivory/70">{a.description}</p>
                    <ul className="mt-4 space-y-1">
                      {a.details.map((d) => (
                        <li key={d} className="flex items-start gap-3 text-[13px] text-ivory/65">
                          <span aria-hidden className="mt-[7px] h-1 w-1 shrink-0 bg-champagne" />
                          {d}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-ivory/40">Hours &middot; {a.hours}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <aside ref={detailRef} aria-live="polite" className="scroll-mt-28 xl:sticky xl:top-28 xl:max-h-[calc(100dvh-140px)] xl:self-start xl:overflow-y-auto xl:pr-2 thin-scrollbar">
            {unit ? (
              <UnitDetailPanel unit={unit} show3D={!embedded} />
            ) : (
              <div className="border border-[var(--hairline)] p-6">
                <LayoutGrid size={20} strokeWidth={1.2} className="text-champagne" />
                <p className="display mt-4 text-3xl text-ivory">Select a residence</p>
                <p className="mt-3 text-[14px] leading-relaxed text-ivory/60">
                  Choose a residence on the plan or from the list to see its layout, specification, price and next steps.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
      <p className="mt-14 border-t border-[var(--hairline)] pt-6 text-[11px] leading-relaxed text-ivory/40">{inventory.building.sampleNotice}</p>
    </div>
  );
}
