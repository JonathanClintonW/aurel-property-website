'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { useMemo, useRef, type KeyboardEvent } from 'react';
import { StatusDot } from '@/components/ui/StatusBadge';
import { LEVEL_LOBBY, LEVEL_ROOF, RESIDENTIAL_FLOORS, levelLabel } from '@/lib/architecture/constants';
import { isFilterActive, unitMatches } from '@/lib/filters';
import { formatPrice } from '@/lib/format';
import type { Availability } from '@/lib/inventory/types';
import { useAurelStore } from '@/store/useAurelStore';

const ORDER = [LEVEL_ROOF, ...Array.from({ length: RESIDENTIAL_FLOORS }, (_, i) => RESIDENTIAL_FLOORS - i), LEVEL_LOBBY];

export function FloorSelector({ compact = false }: { compact?: boolean }) {
  const inventory = useAurelStore((s) => s.inventory);
  const nav = useAurelStore((s) => s.nav);
  const hovered = useAurelStore((s) => s.hoveredLevel);
  const setHovered = useAurelStore((s) => s.setHoveredLevel);
  const navigate = useAurelStore((s) => s.navigate);
  const filters = useAurelStore((s) => s.filters);
  const list = useRef<HTMLUListElement>(null);
  const rows = useMemo(() => {
    const byLevel = new Map<number, Array<{ code: string; status: Availability; price: number }>>();
    for (const u of inventory?.units ?? []) {
      const arr = byLevel.get(u.level) ?? [];
      arr.push({ code: u.unitId, status: u.availability, price: u.price });
      byLevel.set(u.level, arr);
    }
    return ORDER.map((level) => {
      const units = byLevel.get(level) ?? [];
      const available = units.filter((u) => u.status === 'available');
      return { level, units, available: available.length, from: available.length ? Math.min(...available.map((u) => u.price)) : null };
    });
  }, [inventory]);
  const current = nav.level ?? (nav.mode === 'AMENITIES' && nav.amenity === 'pool' ? LEVEL_ROOF : nav.mode === 'AMENITIES' && nav.amenity === 'lobby' ? LEVEL_LOBBY : null);
  const active = hovered ?? current;
  const matchLevels = useMemo(() => {
    if (!isFilterActive(filters) || !inventory) return null;
    const counts = new Map<number, number>();
    for (const u of inventory.units) if (unitMatches(u, filters)) counts.set(u.level, (counts.get(u.level) ?? 0) + 1);
    return counts;
  }, [filters, inventory]);

  const go = (level: number) => {
    if (level === LEVEL_LOBBY) navigate({ mode: 'AMENITIES', amenity: 'lobby' });
    else if (level === LEVEL_ROOF) navigate({ mode: 'AMENITIES', amenity: 'pool' });
    else navigate({ mode: 'FLOOR', level });
  };
  const step = (dir: 1 | -1) => {
    const base = current ?? 10;
    const next = Math.max(1, Math.min(RESIDENTIAL_FLOORS, base + dir));
    navigate({ mode: 'FLOOR', level: next });
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const buttons = list.current?.querySelectorAll<HTMLButtonElement>('button[data-level]');
    if (!buttons) return;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : Math.max(0, Math.min(buttons.length - 1, idx + (e.key === 'ArrowDown' ? 1 : -1)));
    buttons[next]?.focus();
    setHovered(Number(buttons[next]?.dataset.level));
  };

  const shown = active ?? 12;
  const shownLabel = active === null ? '–' : levelLabel(shown);

  return (
    <nav aria-label="Floor selector" className="pointer-events-auto flex flex-col items-end">
      <div className={`glass flex flex-col items-stretch ${compact ? 'w-[52px]' : 'w-[214px]'}`}>
        <div className={`flex items-center justify-between border-b border-[var(--hairline)] py-3 ${compact ? 'px-1.5' : 'px-3'}`}>
          {!compact && (
            <div>
              <p className="eyebrow text-ivory/45">{active === null ? 'Select a level' : active === LEVEL_ROOF ? 'Sky Deck' : active === LEVEL_LOBBY ? 'Garden Lobby' : 'Level'}</p>
              <p className="mt-1 font-serif text-[40px] leading-none text-ivory tabular" aria-live="polite">
                {shownLabel}
              </p>
            </div>
          )}
          <div className={`flex ${compact ? 'w-full flex-col items-center' : 'flex-col'} gap-1`}>
            <button type="button" aria-label="Go up one level" onClick={() => step(1)} className="inline-flex h-8 w-8 items-center justify-center border border-[var(--hairline)] text-ivory/70 transition-colors hover:border-champagne hover:text-champagne-soft">
              <ChevronUp size={15} strokeWidth={1.5} />
            </button>
            {compact && <span className="font-serif text-lg leading-none text-ivory tabular">{shownLabel}</span>}
            <button type="button" aria-label="Go down one level" onClick={() => step(-1)} className="inline-flex h-8 w-8 items-center justify-center border border-[var(--hairline)] text-ivory/70 transition-colors hover:border-champagne hover:text-champagne-soft">
              <ChevronDown size={15} strokeWidth={1.5} />
            </button>
          </div>
        </div>
        <ul ref={list} className="thin-scrollbar max-h-[calc(100dvh-330px)] min-h-[160px] overflow-y-auto py-1" onPointerLeave={() => setHovered(null)}>
          {rows.map((r, idx) => {
            const isCurrent = current === r.level;
            const isHover = hovered === r.level;
            const label = r.level === LEVEL_ROOF ? 'Sky Deck, rooftop amenities' : r.level === LEVEL_LOBBY ? 'Garden Lobby and pavilions' : `Level ${r.level}, ${r.available} of ${r.units.length} residences available${r.from ? `, from ${formatPrice(r.from)}` : ''}`;
            return (
              <li key={r.level}>
                <button
                  type="button"
                  data-level={r.level}
                  tabIndex={isCurrent || (current === null && idx === 0) ? 0 : -1}
                  onKeyDown={(e) => onKey(e, idx)}
                  onFocus={() => setHovered(r.level)}
                  onBlur={() => setHovered(null)}
                  onPointerEnter={() => setHovered(r.level)}
                  onClick={() => go(r.level)}
                  aria-label={label}
                  aria-current={isCurrent ? 'location' : undefined}
                  className={`group relative flex h-[24px] w-full items-center gap-2 px-3 text-left transition-colors ${
                    isCurrent ? 'bg-champagne/14 text-champagne-soft' : isHover ? 'bg-ivory/6 text-ivory' : 'text-ivory/70'
                  } ${matchLevels && r.units.length && !matchLevels.get(r.level) && !isCurrent ? 'opacity-45' : ''}`}
                >
                  <span aria-hidden className={`absolute left-0 top-1/2 h-3 w-px -translate-y-1/2 transition-colors ${isCurrent ? 'bg-champagne' : isHover ? 'bg-ivory/60' : 'bg-transparent'}`} />
                  <span className={`w-6 shrink-0 font-serif text-[15px] leading-none tabular ${compact ? 'mx-auto w-auto text-center' : ''}`}>{levelLabel(r.level)}</span>
                  {!compact && (
                    <>
                      <span className="flex flex-1 items-center gap-[3px]" aria-hidden>
                        {r.units.length ? (
                          r.units.map((u) => <StatusDot key={u.code} status={u.status} className="h-[7px] w-[7px]" />)
                        ) : (
                          <span className="text-[8.5px] font-semibold uppercase tracking-[0.2em] text-ivory/45">{r.level === LEVEL_ROOF ? 'Pool & garden' : 'Lobby & amenities'}</span>
                        )}
                      </span>
                      {r.units.length > 0 &&
                        (matchLevels ? (
                          <span className={`text-[10px] tabular ${matchLevels.get(r.level) ? 'text-champagne-soft' : 'text-ivory/30'}`}>
                            {matchLevels.get(r.level) ?? 0} match
                          </span>
                        ) : (
                          <span className="text-[10px] tabular text-ivory/50">
                            {r.available}/{r.units.length}
                          </span>
                        ))}
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
