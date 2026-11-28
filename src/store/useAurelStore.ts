'use client';

import { create } from 'zustand';
import { createJSONStorage, persist, subscribeWithSelector } from 'zustand/middleware';
import { LEVEL_LOBBY, LEVEL_ROOF, RESIDENTIAL_FLOORS, levelName } from '@/lib/architecture/constants';
import { EMPTY_FILTERS, type UnitFilters } from '@/lib/filters';
import type { Amenity, Inventory, Unit } from '@/lib/inventory/types';
import type { ThemeId } from '@/lib/interior/themes';
import { detectQuality, type QualityLevel, type QualitySetting } from '@/lib/quality';

export type Mode = 'BUILDING' | 'FLOOR' | 'APARTMENT' | 'WALKTHROUGH' | 'EXPLODED' | 'AMENITIES';

export interface NavState {
  mode: Mode;
  level: number | null;
  unit: string | null;
  amenity: string | null;
}

export type NavInput = { mode: Mode; level?: number | null; unit?: string | null; amenity?: string | null };

export type Panel = 'search' | 'saved' | 'compare' | 'help' | 'settings' | 'menu' | null;
export type FormKind = 'viewing' | 'inquiry' | 'reservation' | 'contact' | 'mortgage';
export type IntroPhase = 'loading' | 'intro' | 'ready';

export interface ExplodeLayers {
  facade: boolean;
  structure: boolean;
  layouts: boolean;
  landscape: boolean;
}

export interface InteriorState {
  theme: ThemeId;
  lights: Record<string, boolean>;
  doors: Record<string, boolean>;
  curtains: Record<string, boolean>;
  fabric: number;
  joinery: number;
  stone: number;
}

export interface ReservationRecord {
  unitId: string;
  reference: string;
  at: string;
}

interface AurelState {
  inventory: Inventory | null;
  inventoryStatus: 'idle' | 'loading' | 'ready' | 'error';
  loadInventory: () => Promise<Inventory | null>;

  nav: NavState;
  prevNav: NavState | null;
  navSeq: number;
  navigate: (input: NavInput, opts?: { replace?: boolean; fromHistory?: boolean }) => void;
  back: () => void;
  transitioning: boolean;
  setTransitioning: (v: boolean) => void;

  hoveredLevel: number | null;
  hoveredUnit: string | null;
  pointer: { x: number; y: number; touch: boolean };
  setHoveredLevel: (level: number | null) => void;
  setHoveredUnit: (unit: string | null) => void;
  setPointer: (x: number, y: number, touch: boolean) => void;

  floorView: { projection: 'iso' | 'top'; furnished: boolean; dimensions: boolean };
  setFloorView: (patch: Partial<AurelState['floorView']>) => void;

  explode: { distance: number; layers: ExplodeLayers };
  setExplodeDistance: (d: number) => void;
  toggleExplodeLayer: (layer: keyof ExplodeLayers) => void;

  time: number;
  cycle: boolean;
  setTime: (t: number) => void;
  setCycle: (on: boolean) => void;

  quality: QualitySetting;
  resolvedQuality: QualityLevel;
  setQuality: (q: QualitySetting) => void;
  demoteQuality: (to: QualityLevel) => void;

  interior: InteriorState;
  setTheme: (theme: ThemeId) => void;
  toggleLight: (roomId: string) => void;
  setAllLights: (roomIds: string[], on: boolean) => void;
  toggleDoor: (doorId: string, currentlyOpen: boolean) => void;
  toggleCurtain: (roomId: string) => void;
  setAllCurtains: (roomIds: string[], open: boolean) => void;
  cycleMaterial: (slot: 'fabric' | 'joinery' | 'stone') => void;

  fov: number;
  setFov: (fov: number) => void;
  pointerLocked: boolean;
  setPointerLocked: (v: boolean) => void;

  filters: UnitFilters;
  setFilters: (patch: Partial<UnitFilters>) => void;
  resetFilters: () => void;

  saved: string[];
  toggleSaved: (unitId: string) => void;
  compare: string[];
  toggleCompare: (unitId: string) => void;
  clearCompare: () => void;
  reservations: ReservationRecord[];
  addReservation: (r: ReservationRecord) => void;

  panel: Panel;
  setPanel: (p: Panel) => void;
  form: { kind: FormKind; unitId?: string } | null;
  openForm: (kind: FormKind, unitId?: string) => void;
  closeForm: () => void;
  toast: { id: number; message: string } | null;
  showToast: (message: string) => void;

  introPhase: IntroPhase;
  introSeen: boolean;
  setIntroPhase: (p: IntroPhase) => void;
  uiHidden: boolean;
  setUiHidden: (v: boolean) => void;
  announcement: string;
}

const BUILDING_NAV: NavState = { mode: 'BUILDING', level: null, unit: null, amenity: null };

export function levelFromCode(code: string): number | null {
  const m = /^(\d{1,2})[A-Z]$/.exec(code);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= RESIDENTIAL_FLOORS ? n : null;
}

function findUnit(inv: Inventory | null, code: string | null | undefined): Unit | undefined {
  if (!inv || !code) return undefined;
  return inv.units.find((u) => u.unitId === code);
}

export function normalizeNav(input: NavInput, inv: Inventory | null): NavState | null {
  switch (input.mode) {
    case 'BUILDING':
      return BUILDING_NAV;
    case 'EXPLODED':
      return { mode: 'EXPLODED', level: null, unit: null, amenity: null };
    case 'AMENITIES': {
      const amenity = input.amenity && (!inv || inv.amenities.some((a) => a.id === input.amenity)) ? input.amenity : null;
      return { mode: 'AMENITIES', level: null, unit: null, amenity };
    }
    case 'FLOOR': {
      const level = input.level ?? null;
      if (level === LEVEL_LOBBY) return { mode: 'AMENITIES', level: null, unit: null, amenity: 'lobby' };
      if (level === LEVEL_ROOF) return { mode: 'AMENITIES', level: null, unit: null, amenity: 'pool' };
      if (level === null || level < 1 || level > RESIDENTIAL_FLOORS) return null;
      return { mode: 'FLOOR', level, unit: null, amenity: null };
    }
    case 'APARTMENT':
    case 'WALKTHROUGH': {
      const code = input.unit ?? null;
      if (!code) return null;
      const unit = findUnit(inv, code);
      const level = unit?.level ?? levelFromCode(code);
      if (level === null || (inv && !unit)) return null;
      return { mode: input.mode, level, unit: code, amenity: null };
    }
  }
}

export function navToSearch(nav: NavState): string {
  const p = new URLSearchParams();
  switch (nav.mode) {
    case 'FLOOR':
      p.set('level', String(nav.level));
      break;
    case 'APARTMENT':
      p.set('residence', nav.unit ?? '');
      break;
    case 'WALKTHROUGH':
      p.set('residence', nav.unit ?? '');
      p.set('view', 'tour');
      break;
    case 'EXPLODED':
      p.set('view', 'structure');
      break;
    case 'AMENITIES':
      p.set('view', 'amenities');
      if (nav.amenity) p.set('amenity', nav.amenity);
      break;
    default:
      break;
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

export function searchToNav(search: string): NavInput {
  const p = new URLSearchParams(search);
  const view = p.get('view');
  const residence = p.get('residence');
  const level = p.get('level');
  if (residence) return { mode: view === 'tour' ? 'WALKTHROUGH' : 'APARTMENT', unit: residence.toUpperCase() };
  if (level) return { mode: 'FLOOR', level: Number(level) };
  if (view === 'structure') return { mode: 'EXPLODED' };
  if (view === 'amenities') return { mode: 'AMENITIES', amenity: p.get('amenity') };
  return { mode: 'BUILDING' };
}

function sameNav(a: NavState, b: NavState): boolean {
  return a.mode === b.mode && a.level === b.level && a.unit === b.unit && a.amenity === b.amenity;
}

function describeNav(nav: NavState, inv: Inventory | null): string {
  switch (nav.mode) {
    case 'BUILDING':
      return 'Viewing the AUREL tower exterior';
    case 'FLOOR':
      return `Viewing ${levelName(nav.level ?? 1)} floor plan`;
    case 'APARTMENT': {
      const u = findUnit(inv, nav.unit);
      return u ? `Viewing Residence ${u.code}, ${u.typeLabel}` : `Viewing Residence ${nav.unit}`;
    }
    case 'WALKTHROUGH':
      return `Virtual tour of Residence ${nav.unit}. Use W A S D or arrow keys to walk.`;
    case 'EXPLODED':
      return 'Exploded structure view';
    case 'AMENITIES': {
      const a = inv?.amenities.find((x) => x.id === nav.amenity);
      return a ? `Amenity: ${a.name}` : 'Amenities overview';
    }
  }
}

const safeStorage = createJSONStorage(() => ({
  getItem: (k: string) => {
    try {
      return window.localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k: string, v: string) => {
    try {
      window.localStorage.setItem(k, v);
    } catch {}
  },
  removeItem: (k: string) => {
    try {
      window.localStorage.removeItem(k);
    } catch {}
  },
}));

const freshInterior = (theme: ThemeId): InteriorState => ({
  theme,
  lights: {},
  doors: {},
  curtains: {},
  fabric: 0,
  joinery: 0,
  stone: 0,
});

let toastSeq = 0;

export const useAurelStore = create<AurelState>()(
  subscribeWithSelector(
    persist(
      (set, get) => ({
        inventory: null,
        inventoryStatus: 'idle',
        loadInventory: async () => {
          const s = get();
          if (s.inventory) return s.inventory;
          set({ inventoryStatus: 'loading' });
          try {
            const res = await fetch('/api/inventory', { cache: 'no-store' });
            if (!res.ok) throw new Error(`Inventory request failed (${res.status})`);
            const inventory = (await res.json()) as Inventory;
            set({ inventory, inventoryStatus: 'ready' });
            return inventory;
          } catch (err) {
            console.error(err);
            set({ inventoryStatus: 'error' });
            return null;
          }
        },

        nav: BUILDING_NAV,
        prevNav: null,
        navSeq: 0,
        navigate: (input, opts = {}) => {
          const s = get();
          const nav = normalizeNav(input, s.inventory);
          if (!nav) return;
          if (sameNav(s.nav, nav)) return;
          const unitChanged = nav.unit !== s.nav.unit;
          set({
            prevNav: s.nav,
            nav,
            navSeq: s.navSeq + 1,
            hoveredLevel: null,
            hoveredUnit: null,
            interior: unitChanged ? freshInterior(s.interior.theme) : s.interior,
            panel: s.panel === 'menu' || s.panel === 'help' ? null : s.panel,
            announcement: describeNav(nav, s.inventory),
          });
          if (!opts.fromHistory && typeof window !== 'undefined' && window.location.pathname === '/') {
            const url = `/${navToSearch(nav)}`;
            if (opts.replace) window.history.replaceState({ aurel: nav }, '', url);
            else window.history.pushState({ aurel: nav }, '', url);
          }
        },
        back: () => {
          const { nav, navigate } = get();
          switch (nav.mode) {
            case 'WALKTHROUGH':
              navigate({ mode: 'APARTMENT', unit: nav.unit });
              break;
            case 'APARTMENT':
              navigate({ mode: 'FLOOR', level: nav.level });
              break;
            case 'AMENITIES':
              navigate(nav.amenity ? { mode: 'AMENITIES' } : { mode: 'BUILDING' });
              break;
            case 'FLOOR':
            case 'EXPLODED':
              navigate({ mode: 'BUILDING' });
              break;
            default:
              break;
          }
        },
        transitioning: false,
        setTransitioning: (v) => set({ transitioning: v }),

        hoveredLevel: null,
        hoveredUnit: null,
        pointer: { x: 0, y: 0, touch: false },
        setHoveredLevel: (level) => {
          if (get().hoveredLevel !== level) set({ hoveredLevel: level });
        },
        setHoveredUnit: (unit) => {
          if (get().hoveredUnit !== unit) set({ hoveredUnit: unit });
        },
        setPointer: (x, y, touch) => set({ pointer: { x, y, touch } }),

        floorView: { projection: 'iso', furnished: true, dimensions: false },
        setFloorView: (patch) => set({ floorView: { ...get().floorView, ...patch } }),

        explode: { distance: 2.4, layers: { facade: true, structure: true, layouts: true, landscape: true } },
        setExplodeDistance: (d) => set({ explode: { ...get().explode, distance: d } }),
        toggleExplodeLayer: (layer) => {
          const e = get().explode;
          set({ explode: { ...e, layers: { ...e.layers, [layer]: !e.layers[layer] } } });
        },

        time: 16.9,
        cycle: false,
        setTime: (t) => set({ time: ((t % 24) + 24) % 24 }),
        setCycle: (on) => set({ cycle: on }),

        quality: 'auto',
        resolvedQuality: 'high',
        setQuality: (q) => set({ quality: q, resolvedQuality: q === 'auto' ? detectQuality() : q }),
        demoteQuality: (to) => {
          if (get().quality === 'auto') set({ resolvedQuality: to });
        },

        interior: freshInterior('modern-luxury'),
        setTheme: (theme) => set({ interior: { ...get().interior, theme, fabric: 0, joinery: 0, stone: 0 } }),
        toggleLight: (roomId) => {
          const i = get().interior;
          set({ interior: { ...i, lights: { ...i.lights, [roomId]: !(i.lights[roomId] ?? true) } } });
        },
        setAllLights: (roomIds, on) => {
          const i = get().interior;
          const lights = { ...i.lights };
          for (const id of roomIds) lights[id] = on;
          set({ interior: { ...i, lights } });
        },
        toggleDoor: (doorId, currentlyOpen) => {
          const i = get().interior;
          set({ interior: { ...i, doors: { ...i.doors, [doorId]: !currentlyOpen } } });
        },
        toggleCurtain: (roomId) => {
          const i = get().interior;
          set({ interior: { ...i, curtains: { ...i.curtains, [roomId]: !(i.curtains[roomId] ?? true) } } });
        },
        setAllCurtains: (roomIds, open) => {
          const i = get().interior;
          const curtains = { ...i.curtains };
          for (const id of roomIds) curtains[id] = open;
          set({ interior: { ...i, curtains } });
        },
        cycleMaterial: (slot) => {
          const i = get().interior;
          set({ interior: { ...i, [slot]: i[slot] + 1 } });
        },

        fov: 68,
        setFov: (fov) => set({ fov }),
        pointerLocked: false,
        setPointerLocked: (v) => set({ pointerLocked: v }),

        filters: EMPTY_FILTERS,
        setFilters: (patch) => set({ filters: { ...get().filters, ...patch } }),
        resetFilters: () => set({ filters: EMPTY_FILTERS }),

        saved: [],
        toggleSaved: (unitId) => {
          const saved = get().saved;
          const on = saved.includes(unitId);
          set({ saved: on ? saved.filter((s) => s !== unitId) : [...saved, unitId] });
          get().showToast(on ? `Residence ${unitId} removed from saved` : `Residence ${unitId} saved`);
        },
        compare: [],
        toggleCompare: (unitId) => {
          const compare = get().compare;
          if (compare.includes(unitId)) {
            set({ compare: compare.filter((c) => c !== unitId) });
            return;
          }
          if (compare.length >= 3) {
            get().showToast('You can compare up to three residences. Remove one first.');
            return;
          }
          set({ compare: [...compare, unitId] });
          get().showToast(`Residence ${unitId} added to comparison`);
        },
        clearCompare: () => set({ compare: [] }),
        reservations: [],
        addReservation: (r) => set({ reservations: [...get().reservations.filter((x) => x.unitId !== r.unitId), r] }),

        panel: null,
        setPanel: (p) => set({ panel: p }),
        form: null,
        openForm: (kind, unitId) => set({ form: { kind, unitId }, panel: null }),
        closeForm: () => set({ form: null }),
        toast: null,
        showToast: (message) => set({ toast: { id: ++toastSeq, message } }),

        introPhase: 'loading',
        introSeen: false,
        setIntroPhase: (p) => set(p === 'ready' ? { introPhase: p, introSeen: true } : { introPhase: p }),
        uiHidden: false,
        setUiHidden: (v) => set({ uiHidden: v }),
        announcement: '',
      }),
      {
        name: 'aurel:v1',
        storage: safeStorage,
        skipHydration: true,
        partialize: (s) => ({
          saved: s.saved,
          compare: s.compare,
          quality: s.quality,
          introSeen: s.introSeen,
          reservations: s.reservations,
          interior: { ...freshInterior(s.interior.theme) },
        }),
        merge: (persisted, current) => {
          const p = (persisted ?? {}) as Partial<AurelState>;
          const quality = p.quality ?? current.quality;
          return {
            ...current,
            ...p,
            quality,
            resolvedQuality: quality === 'auto' ? detectQuality() : quality,
            interior: { ...current.interior, ...(p.interior ?? {}) },
          };
        },
      },
    ),
  ),
);

export function useUnit(code: string | null | undefined): Unit | undefined {
  return useAurelStore((s) => (code ? s.inventory?.units.find((u) => u.unitId === code) : undefined));
}

export function getUnit(code: string | null | undefined): Unit | undefined {
  return findUnit(useAurelStore.getState().inventory, code);
}

export const NO_UNITS: Unit[] = [];
export const NO_AMENITIES: Amenity[] = [];
