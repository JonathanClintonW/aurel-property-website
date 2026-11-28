import { isFilterActive, unitMatches, type UnitFilters } from '@/lib/filters';
import type { Inventory } from '@/lib/inventory/types';
import { requestRender } from './anim';

export const filterState = {
  active: false,
  levels: new Set<number>(),
  units: new Set<string>(),
  counts: new Map<number, number>(),
};

export function updateFilterState(inv: Inventory | null, filters: UnitFilters) {
  filterState.active = isFilterActive(filters);
  filterState.levels.clear();
  filterState.units.clear();
  filterState.counts.clear();
  if (inv && filterState.active) {
    for (const u of inv.units) {
      if (!unitMatches(u, filters)) continue;
      filterState.units.add(u.unitId);
      filterState.levels.add(u.level);
      filterState.counts.set(u.level, (filterState.counts.get(u.level) ?? 0) + 1);
    }
  }
  requestRender();
}
