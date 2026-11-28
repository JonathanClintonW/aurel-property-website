import type { Availability, Unit, UnitTypeId } from './inventory/types';

export type ViewDirection = 'N' | 'E' | 'S' | 'W';

export interface UnitFilters {
  price: [number, number] | null;
  levels: [number, number] | null;
  area: [number, number] | null;
  bedrooms: number[];
  minBathrooms: number | null;
  views: ViewDirection[];
  types: UnitTypeId[];
  availability: Availability[];
}

export const EMPTY_FILTERS: UnitFilters = {
  price: null,
  levels: null,
  area: null,
  bedrooms: [],
  minBathrooms: null,
  views: [],
  types: [],
  availability: [],
};

export const TYPE_OPTIONS: Array<{ id: UnitTypeId; label: string }> = [
  { id: 'one-bedroom', label: '1 Bed + Study' },
  { id: 'two-bedroom', label: '2 Bedroom' },
  { id: 'three-bedroom', label: '3 Bedroom' },
  { id: 'sky-residence', label: 'Sky Residence' },
  { id: 'penthouse', label: 'Penthouse' },
];

export const VIEW_OPTIONS: Array<{ id: ViewDirection; label: string }> = [
  { id: 'S', label: 'Bay (South)' },
  { id: 'E', label: 'Harbour (East)' },
  { id: 'W', label: 'Promenade (West)' },
  { id: 'N', label: 'Hills (North)' },
];

export function isFilterActive(f: UnitFilters): boolean {
  return (
    f.price !== null ||
    f.levels !== null ||
    f.area !== null ||
    f.bedrooms.length > 0 ||
    f.minBathrooms !== null ||
    f.views.length > 0 ||
    f.types.length > 0 ||
    f.availability.length > 0
  );
}

export function unitMatches(u: Unit, f: UnitFilters): boolean {
  if (f.price && (u.price < f.price[0] || u.price > f.price[1])) return false;
  if (f.levels && (u.level < f.levels[0] || u.level > f.levels[1])) return false;
  if (f.area && (u.totalArea < f.area[0] || u.totalArea > f.area[1])) return false;
  if (f.bedrooms.length && !f.bedrooms.some((b) => (b >= 4 ? u.bedrooms >= 4 : u.bedrooms === b))) return false;
  if (f.minBathrooms !== null && u.bathrooms < f.minBathrooms) return false;
  if (f.views.length && !f.views.some((v) => u.orientation.includes(v))) return false;
  if (f.types.length && !f.types.includes(u.type)) return false;
  if (f.availability.length && !f.availability.includes(u.availability)) return false;
  return true;
}

export function filterUnits(units: Unit[], f: UnitFilters): Unit[] {
  return units.filter((u) => unitMatches(u, f));
}

export interface FilterBounds {
  price: [number, number];
  area: [number, number];
  levels: [number, number];
}

export function filterBounds(units: Unit[]): FilterBounds {
  if (!units.length) return { price: [0, 1], area: [0, 1], levels: [1, 20] };
  let p0 = Infinity;
  let p1 = -Infinity;
  let a0 = Infinity;
  let a1 = -Infinity;
  let l0 = Infinity;
  let l1 = -Infinity;
  for (const u of units) {
    p0 = Math.min(p0, u.price);
    p1 = Math.max(p1, u.price);
    a0 = Math.min(a0, u.totalArea);
    a1 = Math.max(a1, u.totalArea);
    l0 = Math.min(l0, u.level);
    l1 = Math.max(l1, u.level);
  }
  return {
    price: [Math.floor(p0 / 50000) * 50000, Math.ceil(p1 / 50000) * 50000],
    area: [Math.floor(a0 / 5) * 5, Math.ceil(a1 / 5) * 5],
    levels: [l0, l1],
  };
}

export type SortKey = 'price-asc' | 'price-desc' | 'level-desc' | 'area-desc';

export function sortUnits(units: Unit[], key: SortKey): Unit[] {
  const list = [...units];
  switch (key) {
    case 'price-asc':
      return list.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return list.sort((a, b) => b.price - a.price);
    case 'level-desc':
      return list.sort((a, b) => b.level - a.level || a.code.localeCompare(b.code));
    case 'area-desc':
      return list.sort((a, b) => b.totalArea - a.totalArea);
  }
}
