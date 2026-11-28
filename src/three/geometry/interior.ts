import * as THREE from 'three';
import { CEILING_H, HALF_D, HALF_W, type TemplateId } from '@/lib/architecture/constants';
import { getFloorLayout, type Door, type FloorLayout, type Rect, type Room, type Side, type UnitLayout } from '@/lib/architecture/layouts';
import { THEMES, type InteriorTheme, type ThemeId } from '@/lib/interior/themes';
import { GeoBuilder } from './builder';
import * as F from './furniture';

export interface AABB {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface DoorObj {
  id: string;
  unit: string | null;
  kind: Door['kind'];
  hinge: [number, number];
  width: number;
  closedRot: number;
  openRot: number;
  defaultOpen: boolean;
  opening: AABB;
  rooms: [string, string];
}

export interface CurtainObj {
  id: string;
  room: string;
  geometry: THREE.BufferGeometry;
  anchor: [number, number];
  rot: number;
  length: number;
}

export interface RoomLight {
  roomId: string;
  label: string;
  type: Room['type'];
  x: number;
  z: number;
  area: number;
  downlights: THREE.BufferGeometry | null;
}

export interface UnitInterior {
  unitId: string;
  floor: Record<string, THREE.BufferGeometry>;
  walls: Record<string, THREE.BufferGeometry>;
  furniture: Record<string, THREE.BufferGeometry>;
  ceiling: THREE.BufferGeometry | null;
  doors: DoorObj[];
  curtains: CurtainObj[];
  lights: RoomLight[];
  colliders: AABB[];
  hotspots: Array<{ roomId: string; label: string; x: number; z: number }>;
  start: { x: number; z: number; lookX: number; lookZ: number };
}

export interface FloorInterior {
  template: TemplateId;
  theme: ThemeId;
  units: Record<string, UnitInterior>;
  common: { floor: Record<string, THREE.BufferGeometry>; walls: Record<string, THREE.BufferGeometry>; colliders: AABB[] };
}

const T_INNER = 0.12;
const SKIRT = 0.08;
const DOOR_H = 2.12;

type Inward = [number, number];

const INWARD: Record<Side, Inward> = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] };

function sideLine(r: Rect, s: Side): number {
  return s === 'N' ? r.z0 : s === 'S' ? r.z1 : s === 'W' ? r.x0 : r.x1;
}

function sideRange(r: Rect, s: Side): [number, number] {
  return s === 'N' || s === 'S' ? [r.x0, r.x1] : [r.z0, r.z1];
}

function sideAxis(s: Side): 'x' | 'z' {
  return s === 'N' || s === 'S' ? 'x' : 'z';
}

function perpendicular(s: Side): Side[] {
  return s === 'N' || s === 'S' ? ['W', 'E'] : ['N', 'S'];
}

function opposite(s: Side): Side {
  return s === 'N' ? 'S' : s === 'S' ? 'N' : s === 'W' ? 'E' : 'W';
}

function pointOn(r: Rect, s: Side, along: number, offset: number): [number, number] {
  const [nx, nz] = INWARD[s];
  const line = sideLine(r, s);
  return sideAxis(s) === 'x' ? [along, line + nz * offset] : [line + nx * offset, along];
}

function against(r: Rect, s: Side, along: number, offset: number): F.Place {
  const [x, z] = pointOn(r, s, along, offset);
  const [nx, nz] = INWARD[s];
  return { x, z, rot: F.facing(nx, nz) };
}

function footprint(p: F.Place, sx: number, sz: number): AABB {
  const swap = Math.abs(Math.sin(p.rot)) > 0.5;
  const hx = (swap ? sz : sx) / 2;
  const hz = (swap ? sx : sz) / 2;
  return { x0: p.x - hx, z0: p.z - hz, x1: p.x + hx, z1: p.z + hz };
}

function overlaps(a: AABB, b: AABB): boolean {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
}

interface RoomCtx {
  room: Room;
  r: Rect;
  w: number;
  d: number;
  cx: number;
  cz: number;
  windows: Side[];
  doors: Array<{ side: Side; a: number; b: number }>;
  solid: Record<Side, boolean>;
  spans: Record<Side, Array<[number, number]>>;
}

class Placer {
  items: AABB[] = [];
  zones: AABB[] = [];
  constructor(public ctx: RoomCtx, public colliders: AABB[]) {
    for (const d of ctx.doors) {
      const [nx, nz] = INWARD[d.side];
      const line = sideLine(ctx.r, d.side);
      if (sideAxis(d.side) === 'x') {
        const z1 = line + nz * 0.95;
        this.zones.push({ x0: d.a - 0.1, x1: d.b + 0.1, z0: Math.min(line, z1), z1: Math.max(line, z1) });
      } else {
        const x1 = line + nx * 0.95;
        this.zones.push({ x0: Math.min(line, x1), x1: Math.max(line, x1), z0: d.a - 0.1, z1: d.b + 0.1 });
      }
    }
  }
  fits(box: AABB, inset = 0.04): boolean {
    const r = this.ctx.r;
    if (box.x0 < r.x0 + inset - 0.001 || box.x1 > r.x1 - inset + 0.001 || box.z0 < r.z0 + inset - 0.001 || box.z1 > r.z1 - inset + 0.001) return false;
    for (const z of this.zones) if (overlaps(box, z)) return false;
    for (const i of this.items) if (overlaps(box, i)) return false;
    return true;
  }
  claim(box: AABB, collide = true) {
    this.items.push(box);
    if (collide) this.colliders.push(box);
  }
  tryPlace(p: F.Place, sx: number, sz: number, collide = true): boolean {
    const box = footprint(p, sx, sz);
    if (!this.fits(box)) return false;
    this.claim(box, collide);
    return true;
  }
}

function roomContext(layout: FloorLayout, room: Room): RoomCtx {
  const r = room.rect;
  const windows = layout.glazing.filter((g) => g.room === room.id).map((g) => g.side);
  const doors: RoomCtx['doors'] = [];
  for (const d of layout.doors) {
    if (!d.rooms.includes(room.id)) continue;
    const side = (['N', 'S', 'W', 'E'] as Side[]).find((s) => sideAxis(s) === d.axis && Math.abs(sideLine(r, s) - d.line) < 0.01);
    if (side) doors.push({ side, a: d.center - d.width / 2, b: d.center + d.width / 2 });
  }
  const spans = { N: [], S: [], W: [], E: [] } as Record<Side, Array<[number, number]>>;
  const solid = { N: false, S: false, W: false, E: false } as Record<Side, boolean>;
  for (const s of ['N', 'S', 'W', 'E'] as Side[]) {
    const line = sideLine(r, s);
    const [lo, hi] = sideRange(r, s);
    const list: Array<[number, number]> = [];
    for (const wl of layout.walls) {
      if (!wl.rooms.includes(room.id) || wl.axis !== sideAxis(s) || Math.abs(wl.line - line) > 0.01) continue;
      const a = Math.max(lo, wl.from);
      const b = Math.min(hi, wl.to);
      if (b - a > 0.05) list.push([a, b]);
    }
    list.sort((p, q) => p[0] - q[0]);
    spans[s] = list;
    const covered = list.reduce((sum, [a, b]) => sum + (b - a), 0);
    const doorLen = doors.filter((d) => d.side === s).reduce((sum, d) => sum + (d.b - d.a), 0);
    solid[s] = !windows.includes(s) && doorLen === 0 && covered >= hi - lo - 0.05;
    if (!solid[s] && covered + doorLen >= hi - lo - 0.05 && !windows.includes(s)) spans[s] = list;
  }
  return { room, r, w: r.x1 - r.x0, d: r.z1 - r.z0, cx: (r.x0 + r.x1) / 2, cz: (r.z0 + r.z1) / 2, windows, doors, solid, spans };
}

function sideLength(ctx: RoomCtx, s: Side): number {
  const [a, b] = sideRange(ctx.r, s);
  return b - a;
}

function depthFrom(ctx: RoomCtx, s: Side): number {
  return sideAxis(s) === 'x' ? ctx.d : ctx.w;
}

function mainWindow(ctx: RoomCtx): Side | null {
  const facade = ctx.windows.filter((s) => s === 'N' || s === 'S');
  return facade[0] ?? ctx.windows[0] ?? null;
}

function longestSolid(ctx: RoomCtx, exclude: Side[] = []): Side | null {
  let best: Side | null = null;
  for (const s of ['N', 'S', 'W', 'E'] as Side[]) {
    if (!ctx.solid[s] || exclude.includes(s)) continue;
    if (!best || sideLength(ctx, s) > sideLength(ctx, best)) best = s;
  }
  return best;
}

function bestSpan(ctx: RoomCtx, s: Side, min: number): [number, number] | null {
  const doors = ctx.doors.filter((d) => d.side === s).map((d) => [d.a - 0.15, d.b + 0.15] as [number, number]);
  let best: [number, number] | null = null;
  for (const [a0, b0] of ctx.spans[s]) {
    let pieces: Array<[number, number]> = [[a0, b0]];
    for (const [da, db] of doors) {
      const next: Array<[number, number]> = [];
      for (const [a, b] of pieces) {
        if (db <= a || da >= b) next.push([a, b]);
        else {
          if (da > a) next.push([a, da]);
          if (db < b) next.push([db, b]);
        }
      }
      pieces = next;
    }
    for (const p of pieces) if (p[1] - p[0] >= min && (!best || p[1] - p[0] > best[1] - best[0])) best = p;
  }
  return best;
}

interface UnitCtx {
  unit: UnitLayout;
  hasDining: boolean;
  theme: InteriorTheme;
}

function furnishLiving(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx, variant: 'living' | 'family') {
  const t = u.theme;
  const r = ctx.r;
  const win = mainWindow(ctx);
  if (!win) return furnishMedia(b, P, ctx, u);
  const [lo, hi] = sideRange(r, win);
  const par = hi - lo;
  const perp = depthFrom(ctx, win);
  const mid = (lo + hi) / 2;
  const [nx, nz] = INWARD[win];
  const sofaLen = Math.min(3.1, Math.max(2.0, par * 0.48));
  const dS = Math.min(perp - 0.75, Math.max(2.5, perp * 0.62));
  const sofaP: F.Place = { ...against(r, win, mid, dS), rot: F.facing(-nx, -nz) };
  if (P.tryPlace(sofaP, sofaLen, 1.0)) F.sofa(b, sofaP, sofaLen, t);
  const tableP: F.Place = { ...against(r, win, mid, dS - 1.18), rot: sofaP.rot };
  if (P.tryPlace(tableP, Math.min(1.4, sofaLen * 0.5), 0.75)) F.coffeeTable(b, tableP, Math.min(1.4, sofaLen * 0.5), 0.75, t);
  const [rx, rz] = pointOn(r, win, mid, dS - 0.78);
  F.rugRect(b, rx, rz, sideAxis(win) === 'x' ? sofaLen + 1.5 : 2.7, sideAxis(win) === 'x' ? 2.7 : sofaLen + 1.5);
  for (const sgn of [-1, 1]) {
    const along = mid + sgn * (sofaLen / 2 + 0.62);
    const [ax, az] = pointOn(r, win, along, dS - 1.12);
    const [tx, tz] = pointOn(r, win, mid, dS - 1.18);
    const p: F.Place = { x: ax, z: az, rot: F.facing(tx - ax, tz - az) };
    if (P.tryPlace({ ...p, rot: 0 }, 0.82, 0.82)) F.armchair(b, p, t);
  }
  const lampP: F.Place = { ...against(r, win, mid + sofaLen / 2 + 0.32, dS + 0.12), rot: 0 };
  if (P.tryPlace(lampP, 0.34, 0.34, false)) F.floorLamp(b, lampP, t);
  const sideP: F.Place = { ...against(r, win, mid - sofaLen / 2 - 0.34, dS + 0.05), rot: 0 };
  if (P.tryPlace(sideP, 0.5, 0.5, false)) F.sideTable(b, sideP);
  if (dS + 0.95 < perp - 0.15) {
    const cp: F.Place = { ...against(r, win, mid, dS + 0.78), rot: sofaP.rot };
    if (P.tryPlace(cp, sofaLen * 0.75, 0.38)) F.consoleTable(b, { ...cp, rot: cp.rot + Math.PI }, sofaLen * 0.75, t);
  }
  for (const s of perpendicular(win)) {
    const span = bestSpan(ctx, s, 2.2);
    if (!span) continue;
    const len = Math.min(2.4, span[1] - span[0] - 0.4);
    const along = (span[0] + span[1]) / 2;
    const p = against(r, s, along, 0.25);
    if (variant === 'family') {
      if (P.tryPlace(p, len, 0.5)) F.tvUnit(b, p, len, t);
    } else if (P.tryPlace(p, len, 0.5)) {
      F.sideboard(b, p, len, t);
      F.artFrame(b, against(r, s, along, 0.0), Math.min(1.6, len * 0.7), 1.0, 1.75);
    }
    break;
  }
  const corners: Array<[number, number]> = [
    [lo + 0.45, 0.5],
    [hi - 0.45, 0.5],
  ];
  for (const [al, off] of corners) {
    const [px, pz] = pointOn(r, win, al, off);
    if (P.fits(footprint({ x: px, z: pz, rot: 0 }, 0.6, 0.6))) {
      P.claim(footprint({ x: px, z: pz, rot: 0 }, 0.6, 0.6));
      F.plant(b, px, pz, 1.25 * (0.8 + t.plants * 0.3), t.plants > 0.8 ? 'olive' : 'tall');
      break;
    }
  }
}

function furnishMedia(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  const t = u.theme;
  const r = ctx.r;
  const wall = longestSolid(ctx) ?? (['N', 'S', 'W', 'E'] as Side[]).find((s) => bestSpan(ctx, s, 2.0)) ?? null;
  if (!wall) return;
  const span = bestSpan(ctx, wall, 1.6) ?? sideRange(r, wall);
  const along = (span[0] + span[1]) / 2;
  const len = Math.min(2.2, span[1] - span[0] - 0.3);
  const tv = against(r, wall, along, 0.25);
  if (P.tryPlace(tv, len, 0.5)) F.tvUnit(b, tv, len, t);
  const depth = depthFrom(ctx, wall);
  const dist = Math.min(depth - 0.65, 3.1);
  const sofaLen = Math.min(2.8, sideLength(ctx, wall) - 0.8);
  const sp: F.Place = { ...against(r, wall, along, dist), rot: tv.rot + Math.PI };
  if (P.tryPlace(sp, sofaLen, 1.0)) F.sofa(b, sp, sofaLen, t);
  const tp: F.Place = { ...against(r, wall, along, dist - 1.15), rot: sp.rot };
  if (P.tryPlace(tp, 1.1, 0.65)) F.coffeeTable(b, tp, 1.1, 0.65, t);
  const [rx, rz] = pointOn(r, wall, along, dist - 0.8);
  F.rugRect(b, rx, rz, sideAxis(wall) === 'x' ? sofaLen + 1 : 2.4, sideAxis(wall) === 'x' ? 2.4 : sofaLen + 1);
}

function furnishLounge(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  const t = u.theme;
  const r = ctx.r;
  const sides = (['W', 'E', 'N', 'S'] as Side[]).filter((s) => ctx.solid[s]);
  const wall = sides.sort((a, c) => sideLength(ctx, c) - sideLength(ctx, a))[0];
  if (!wall) return;
  const along = (sideRange(r, wall)[0] + sideRange(r, wall)[1]) / 2;
  const len = Math.min(2.8, sideLength(ctx, wall) - 1.0);
  const sp = against(r, wall, along, 0.55);
  if (P.tryPlace(sp, len, 1.0)) F.sofa(b, sp, len, t);
  const tp = against(r, wall, along, 1.6);
  if (P.tryPlace(tp, 1.2, 0.7)) F.coffeeTable(b, tp, 1.2, 0.7, t);
  F.artFrame(b, against(r, wall, along, 0), Math.min(2.0, len * 0.8), 1.1, 1.75);
  const [rx, rz] = pointOn(r, wall, along, 1.3);
  F.rugRound(b, rx, rz, 1.4);
}

function furnishLibrary(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  const t = u.theme;
  const r = ctx.r;
  let k = 0;
  for (const s of ['N', 'S', 'W', 'E'] as Side[]) {
    const span = bestSpan(ctx, s, 1.4);
    if (!span) continue;
    const len = span[1] - span[0] - 0.15;
    const p = against(r, s, (span[0] + span[1]) / 2, 0.2);
    if (P.tryPlace(p, len, 0.4)) F.shelving(b, p, len, 2.4, 0.36, 6, 3 + k++);
  }
  const win = mainWindow(ctx);
  if (win) {
    const [lo, hi] = sideRange(r, win);
    const mid = (lo + hi) / 2;
    for (const sgn of [-1, 1]) {
      const [x, z] = pointOn(r, win, mid + sgn * 0.75, 1.3);
      const [tx, tz] = pointOn(r, win, mid, 1.5);
      const p = { x, z, rot: F.facing(tx - x, tz - z) };
      if (P.tryPlace({ ...p, rot: 0 }, 0.85, 0.85)) F.armchair(b, p, t);
    }
    const sp = { ...against(r, win, mid, 1.15), rot: 0 };
    if (P.tryPlace(sp, 0.5, 0.5, false)) F.sideTable(b, sp);
    const lp = { ...against(r, win, mid + 1.45, 0.6), rot: 0 };
    if (P.tryPlace(lp, 0.34, 0.34, false)) F.floorLamp(b, lp, t);
    const [rx, rz] = pointOn(r, win, mid, 1.35);
    F.rugRect(b, rx, rz, sideAxis(win) === 'x' ? 2.8 : 2.0, sideAxis(win) === 'x' ? 2.0 : 2.8);
  }
}

function furnishDining(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  const t = u.theme;
  const alongX = ctx.w >= ctx.d;
  const len = Math.min(2.6, (alongX ? ctx.w : ctx.d) - 1.9);
  const wid = 1.0;
  const p: F.Place = { x: ctx.cx, z: ctx.cz, rot: alongX ? 0 : Math.PI / 2 };
  if (P.tryPlace(p, len + 1.3, wid + 1.2)) {
    F.diningTable(b, p, len, wid, t);
    F.rugRect(b, ctx.cx, ctx.cz, alongX ? len + 1.8 : 2.8, alongX ? 2.8 : len + 1.8);
    if (len > 2.0 && t.lampStyle !== 'chandelier') {
      for (const s of [-1, 1]) F.pendant(b, ctx.cx + (alongX ? s * len * 0.25 : 0), ctx.cz + (alongX ? 0 : s * len * 0.25), t, 1.0);
    } else F.pendant(b, ctx.cx, ctx.cz, t, 1.0, 1.25);
  }
  for (const s of ['N', 'S', 'W', 'E'] as Side[]) {
    const span = bestSpan(ctx, s, 2.0);
    if (!span) continue;
    const l = Math.min(2.0, span[1] - span[0] - 0.4);
    const sp = against(ctx.r, s, (span[0] + span[1]) / 2, 0.25);
    if (P.tryPlace(sp, l, 0.5)) {
      F.sideboard(b, sp, l, t);
      F.artFrame(b, against(ctx.r, s, (span[0] + span[1]) / 2, 0), Math.min(1.4, l * 0.7), 0.9, 1.7);
      break;
    }
  }
}

function furnishKitchen(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  const t = u.theme;
  const r = ctx.r;
  const back = longestSolid(ctx, ctx.windows) ?? (sideAxis('N') === 'x' && ctx.w >= ctx.d ? 'N' : 'W');
  const [lo, hi] = sideRange(r, back);
  const total = hi - lo;
  const [nx, nz] = INWARD[back];
  const perp = perpendicular(back);
  const tallAtLo = ctx.solid[perp[0]];
  const tallAtHi = !tallAtLo && ctx.solid[perp[1]];
  const tallN = total > 4.4 ? 2 : 1;
  const tallW = tallN * 0.62;
  let runLo = lo + 0.05;
  let runHi = hi - 0.05;
  if (tallAtLo || !tallAtHi) {
    const tp = against(r, back, lo + 0.05 + tallW / 2, 0.33);
    F.tallUnits(b, tp, tallN);
    P.claim(footprint(tp, tallW, 0.66));
    runLo += tallW;
  } else {
    const tp = against(r, back, hi - 0.05 - tallW / 2, 0.33);
    F.tallUnits(b, tp, tallN);
    P.claim(footprint(tp, tallW, 0.66));
    runHi -= tallW;
  }
  const runLen = runHi - runLo;
  const runP = against(r, back, (runLo + runHi) / 2, 0.33);
  F.kitchenRun(b, runP, runLen, t, true);
  P.claim(footprint(runP, runLen, 0.66));
  const depth = depthFrom(ctx, back);
  const off = 2.2;
  const pend = (al: number, o: number) => {
    const [x, z] = pointOn(r, back, al, o);
    F.pendant(b, x, z, t, 0.85);
  };
  if (u.hasDining) {
    const len = Math.min(3.0, Math.max(1.6, total * 0.42));
    const ip: F.Place = { ...against(r, back, (lo + hi) / 2, off), rot: F.facing(nx, nz) };
    if (depth > 3.2 && P.tryPlace(ip, len, 1.9)) {
      F.island(b, ip, len, t, true);
      pend((lo + hi) / 2 - len * 0.25, off);
      pend((lo + hi) / 2 + len * 0.25, off);
    }
    return;
  }
  const small = total < 5.6;
  const islandLen = small ? 1.6 : Math.min(2.4, total * 0.36);
  const tableLen = small ? 1.2 : 1.7;
  const islandAlong = (tallAtLo || !tallAtHi ? hi - 0.35 - islandLen / 2 : lo + 0.35 + islandLen / 2);
  const tableAlong = (tallAtLo || !tallAtHi ? lo + 0.4 + (tableLen + (tableLen >= 1.6 ? 1.2 : 0.4)) / 2 : hi - 0.4 - (tableLen + (tableLen >= 1.6 ? 1.2 : 0.4)) / 2);
  const ip: F.Place = { ...against(r, back, islandAlong, off), rot: F.facing(nx, nz) };
  if (depth > 3.2 && P.tryPlace(ip, islandLen, 1.9)) {
    F.island(b, ip, islandLen, t, true);
    pend(islandAlong, off);
  }
  const tp: F.Place = { ...against(r, back, tableAlong, Math.min(depth - 1.0, 2.55)), rot: sideAxis(back) === 'x' ? 0 : Math.PI / 2 };
  if (P.tryPlace(tp, tableLen + (tableLen >= 1.6 ? 1.2 : 0.2), 1.0 + 1.1)) {
    F.diningTable(b, tp, tableLen, 0.92, t);
    F.pendant(b, tp.x, tp.z, t, 0.95, tableLen > 1.5 ? 1.2 : 1);
  }
}

function furnishBedroom(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx, master: boolean) {
  const t = u.theme;
  const r = ctx.r;
  const win = mainWindow(ctx) ?? 'S';
  const cands = [...perpendicular(win), opposite(win)];
  const doorSides = new Set(ctx.doors.map((d) => d.side));
  let head = cands.find((s) => ctx.solid[s]) ?? cands.find((s) => !doorSides.has(s) && !ctx.windows.includes(s)) ?? perpendicular(win)[0];
  if (cands.filter((s) => ctx.solid[s]).length > 1) {
    const solidOnes = cands.filter((s) => ctx.solid[s] && s !== opposite(win));
    if (solidOnes.length) head = solidOnes[0];
  }
  const width = master ? 1.93 : 1.6;
  const [lo, hi] = sideRange(r, head);
  let along = (lo + hi) / 2;
  if (head !== opposite(win)) {
    const winLine = sideLine(r, win);
    const dir = Math.sign(((lo + hi) / 2) - winLine) || 1;
    along = Math.max(lo + width / 2 + 0.7, Math.min(hi - width / 2 - 0.7, (lo + hi) / 2 + dir * 0.15));
  }
  const bp = against(r, head, along, 1.12);
  const placed = P.tryPlace(bp, width + 0.3, 2.24);
  if (placed) {
    F.bed(b, bp, width, t, master);
    const [rx, rz] = pointOn(r, head, along, 1.4);
    F.rugRect(b, rx, rz, sideAxis(head) === 'x' ? width + 1.6 : 2.6, sideAxis(head) === 'x' ? 2.6 : width + 1.6);
    for (const sgn of [-1, 1]) {
      const np = against(r, head, along + sgn * (width / 2 + 0.42), 0.26);
      if (P.tryPlace(np, 0.5, 0.42)) F.nightstand(b, np, t);
    }
    F.artFrame(b, against(r, head, along, 0), Math.min(1.6, width), 0.8, 1.85);
    if (master && depthFrom(ctx, head) > 3.9) {
      const benchP = against(r, head, along, 2.55);
      if (P.tryPlace(benchP, width * 0.8, 0.45)) {
        F.sideboard(b, benchP, width * 0.75, t, 0.45);
      }
    }
  }
  const wardSide = opposite(win) !== head ? opposite(win) : perpendicular(win).find((s) => s !== head) ?? opposite(head);
  const span = bestSpan(ctx, wardSide, 1.2);
  if (span && u.theme) {
    const len = Math.min(master ? 2.4 : 2.0, span[1] - span[0] - 0.1);
    const wp = against(r, wardSide, (span[0] + span[1]) / 2, 0.31);
    if (P.tryPlace(wp, len, 0.62)) F.wardrobe(b, wp, len, t);
  }
  const [wlo, whi] = sideRange(r, win);
  for (const al of [wlo + 0.55, whi - 0.55]) {
    const ap = against(r, win, al, 0.75);
    const [cx, cz] = pointOn(r, win, (wlo + whi) / 2, 1.6);
    const p = { ...ap, rot: F.facing(cx - ap.x, cz - ap.z) };
    if (P.tryPlace({ ...ap, rot: 0 }, 0.85, 0.85)) {
      F.armchair(b, p, t);
      const lp = against(r, win, al + (al < (wlo + whi) / 2 ? 0.6 : -0.6), 0.35);
      if (P.tryPlace({ ...lp, rot: 0 }, 0.34, 0.34, false)) F.floorLamp(b, lp, t);
      break;
    }
  }
}

function furnishStudy(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  const t = u.theme;
  const r = ctx.r;
  const win = mainWindow(ctx);
  if (win) {
    const [lo, hi] = sideRange(r, win);
    const len = Math.min(1.8, hi - lo - 0.6);
    const [nx, nz] = INWARD[win];
    const dp: F.Place = { ...against(r, win, (lo + hi) / 2, 0.55), rot: F.facing(nx, nz) };
    if (P.tryPlace(dp, len, 1.3)) F.desk(b, { ...dp, rot: dp.rot }, len, t);
  }
  for (const s of ['W', 'E', 'N', 'S'] as Side[]) {
    const span = bestSpan(ctx, s, 1.6);
    if (!span) continue;
    const len = Math.min(2.4, span[1] - span[0] - 0.2);
    const p = against(r, s, (span[0] + span[1]) / 2, 0.2);
    if (P.tryPlace(p, len, 0.4)) {
      F.shelving(b, p, len, 2.2, 0.34, 5, 7);
      break;
    }
  }
  const ap = { x: ctx.cx, z: ctx.cz + (win === 'N' ? 1.0 : -1.0), rot: 0 };
  if (P.tryPlace(ap, 0.85, 0.85)) F.armchair(b, { ...ap, rot: win === 'N' ? Math.PI : 0 }, t);
}

function furnishDressing(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  for (const s of ['N', 'S', 'W', 'E'] as Side[]) {
    if (ctx.windows.includes(s)) continue;
    const span = bestSpan(ctx, s, 1.0);
    if (!span) continue;
    const depth = depthFrom(ctx, s);
    if (depth < 1.3) continue;
    const len = span[1] - span[0] - 0.05;
    const p = against(ctx.r, s, (span[0] + span[1]) / 2, 0.3);
    if (P.tryPlace(p, len, 0.6)) F.wardrobe(b, p, len, u.theme, 2.5, 0.58);
  }
}

function furnishBath(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  const r = ctx.r;
  const longX = ctx.w >= ctx.d;
  const L = longX ? ctx.w : ctx.d;
  const W = longX ? ctx.d : ctx.w;
  const door = ctx.doors[0];
  const longSides: Side[] = longX ? ['N', 'S'] : ['W', 'E'];
  const endSides: Side[] = longX ? ['W', 'E'] : ['N', 'S'];
  const doorCenter = door ? (door.a + door.b) / 2 : longX ? ctx.cx : ctx.cz;
  const lowEnd = longX ? r.x0 : r.z0;
  const highEnd = longX ? r.x1 : r.z1;
  const doorOnLong = door ? longSides.includes(door.side) : false;
  let doorAlong = doorCenter;
  if (door && !doorOnLong) doorAlong = door.side === endSides[0] ? lowEnd : highEnd;
  const farIsLow = doorAlong - lowEnd > highEnd - doorAlong;
  const fixtureSide: Side = doorOnLong && door ? opposite(door.side) : ctx.solid[longSides[0]] ? longSides[0] : longSides[1];
  const wide = ctx.room.type === 'ensuite' && W >= 3.0;

  if (ctx.room.type === 'wc') {
    const endSide = farIsLow ? endSides[0] : endSides[1];
    const across = longX ? ctx.cz : ctx.cx;
    const tp = against(r, endSide, across, 0.36);
    if (P.tryPlace(tp, 0.5, 0.7)) F.toilet(b, tp);
    const along = farIsLow ? lowEnd + 1.5 : highEnd - 1.5;
    const vp = against(r, fixtureSide, along, 0.27);
    if (P.tryPlace(vp, 0.7, 0.52)) F.vanity(b, vp, 0.7, 1);
    return;
  }

  const showerLen = wide ? 1.3 : 1.25;
  const sh0 = farIsLow ? lowEnd : highEnd - showerLen;
  const sh1 = farIsLow ? lowEnd + showerLen : highEnd;
  if (!wide) {
    const box = longX ? { x0: sh0, x1: sh1, z0: r.z0, z1: r.z1 } : { x0: r.x0, x1: r.x1, z0: sh0, z1: sh1 };
    const glassSide: Side = longX ? (farIsLow ? 'E' : 'W') : farIsLow ? 'S' : 'N';
    F.shower(b, box.x0 + 0.02, box.z0 + 0.02, box.x1 - 0.02, box.z1 - 0.02, [glassSide]);
    P.claim(box);
    const tAlong = farIsLow ? sh1 + 0.5 : sh0 - 0.5;
    const tp = against(r, fixtureSide, tAlong, 0.36);
    if (P.tryPlace(tp, 0.5, 0.7)) F.toilet(b, tp);
    const vLen = Math.min(1.4, Math.max(0.8, L - showerLen - 1.0 - 1.2));
    const vAlong = farIsLow ? tAlong + 0.45 + vLen / 2 + 0.15 : tAlong - 0.45 - vLen / 2 - 0.15;
    const vp = against(r, fixtureSide, vAlong, 0.27);
    if (W >= 1.45 && P.tryPlace(vp, vLen, 0.52)) F.vanity(b, vp, vLen, vLen > 1.3 ? 2 : 1);
    else {
      const vp2 = against(r, opposite(fixtureSide), vAlong, 0.27);
      if (P.tryPlace(vp2, 0.8, 0.52)) F.vanity(b, vp2, 0.8, 1);
    }
    return;
  }
  const corner = { x0: 0, x1: 0, z0: 0, z1: 0 };
  const farAcross = fixtureSide;
  if (longX) {
    corner.x0 = sh0;
    corner.x1 = sh1;
    corner.z0 = farAcross === 'N' ? r.z0 : r.z1 - 1.3;
    corner.z1 = farAcross === 'N' ? r.z0 + 1.3 : r.z1;
  } else {
    corner.z0 = sh0;
    corner.z1 = sh1;
    corner.x0 = farAcross === 'W' ? r.x0 : r.x1 - 1.3;
    corner.x1 = farAcross === 'W' ? r.x0 + 1.3 : r.x1;
  }
  const glass: Side[] = [];
  if (longX) {
    glass.push(farIsLow ? 'E' : 'W');
    glass.push(farAcross === 'N' ? 'S' : 'N');
  } else {
    glass.push(farIsLow ? 'S' : 'N');
    glass.push(farAcross === 'W' ? 'E' : 'W');
  }
  F.shower(b, corner.x0 + 0.02, corner.z0 + 0.02, corner.x1 - 0.02, corner.z1 - 0.02, glass);
  P.claim(corner);
  const tubSide: Side = ctx.windows[0] ?? opposite(fixtureSide);
  const [tlo, thi] = sideRange(r, tubSide);
  const tp = against(r, tubSide, (tlo + thi) / 2, 0.75);
  if (P.tryPlace(tp, 1.9, 0.9)) F.bathtub(b, { ...tp, rot: tp.rot + Math.PI / 2 }, 1.7);
  const vSide = [fixtureSide, opposite(tubSide), ...longSides, ...endSides].find((s) => s !== tubSide && bestSpan(ctx, s, 1.8)) ?? fixtureSide;
  const span = bestSpan(ctx, vSide, 1.2) ?? sideRange(r, vSide);
  const vLen = Math.min(2.0, span[1] - span[0] - 0.3);
  let vAlong = (span[0] + span[1]) / 2;
  for (const shift of [0, 0.4, -0.4, 0.8, -0.8]) {
    const vp = against(r, vSide, vAlong + shift, 0.27);
    if (P.tryPlace(vp, vLen, 0.52)) {
      F.vanity(b, vp, vLen, vLen > 1.5 ? 2 : 1);
      vAlong += shift;
      break;
    }
  }
  for (const s of [fixtureSide, ...longSides, ...endSides]) {
    const [lo2, hi2] = sideRange(r, s);
    let done = false;
    for (let a = lo2 + 0.45; a <= hi2 - 0.45; a += 0.3) {
      const p = against(r, s, a, 0.36);
      if (P.tryPlace(p, 0.5, 0.72)) {
        F.toilet(b, p);
        done = true;
        break;
      }
    }
    if (done) break;
  }
}

function furnishLaundry(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  const r = ctx.r;
  const longX = ctx.w >= ctx.d;
  const longSides: Side[] = longX ? ['N', 'S'] : ['W', 'E'];
  const s = longSides.find((x) => bestSpan(ctx, x, 2.0)) ?? longSides[0];
  const span = bestSpan(ctx, s, 1.0) ?? sideRange(r, s);
  const wp = against(r, s, span[0] + 0.4, 0.33);
  if (P.tryPlace(wp, 0.62, 0.64)) F.washerStack(b, wp);
  if (span[1] - span[0] > 2.0) {
    const len = Math.min(1.8, span[1] - span[0] - 1.0);
    const kp = against(r, s, span[0] + 0.75 + len / 2, 0.33);
    if (P.tryPlace(kp, len, 0.64)) F.kitchenRun(b, kp, len, u.theme, false);
  }
  const os = opposite(s);
  const span2 = bestSpan(ctx, os, 1.2);
  if (span2 && depthFrom(ctx, s) > 1.5) {
    const len = span2[1] - span2[0] - 0.2;
    const p = against(r, os, (span2[0] + span2[1]) / 2, 0.18);
    if (P.tryPlace(p, len, 0.34)) F.shelving(b, p, len, 2.2, 0.3, 5, 11);
  }
}

function furnishPantry(b: GeoBuilder, P: Placer, ctx: RoomCtx) {
  for (const s of ['N', 'S', 'W', 'E'] as Side[]) {
    const span = bestSpan(ctx, s, 1.4);
    if (!span) continue;
    const len = span[1] - span[0] - 0.1;
    const p = against(ctx.r, s, (span[0] + span[1]) / 2, 0.2);
    if (P.tryPlace(p, len, 0.4)) F.shelving(b, p, len, 2.3, 0.36, 6, 19);
  }
}

function furnishEntry(b: GeoBuilder, P: Placer, ctx: RoomCtx, u: UnitCtx) {
  const t = u.theme;
  for (const s of ['W', 'E', 'N', 'S'] as Side[]) {
    const span = bestSpan(ctx, s, 1.4);
    if (!span || depthFrom(ctx, s) < 1.35) continue;
    const len = Math.min(1.4, span[1] - span[0] - 0.3);
    const al = (span[0] + span[1]) / 2;
    const p = against(ctx.r, s, al, 0.2);
    if (P.tryPlace(p, len, 0.38)) {
      F.consoleTable(b, p, len, t);
      F.mirrorPanel(b, against(ctx.r, s, al, 0), Math.min(1.0, len * 0.8), 1.1, 1.55);
      const [lx, lz] = F.loc(p, len / 2 - 0.2, 0);
      F.tableLamp(b, lx, 0.82, lz, t);
      return;
    }
  }
}

function furnishCirculation(b: GeoBuilder, P: Placer, ctx: RoomCtx) {
  for (const s of ['N', 'S', 'W', 'E'] as Side[]) {
    const span = bestSpan(ctx, s, 1.6);
    if (!span) continue;
    const len = span[1] - span[0];
    if (len < 1.6 || depthFrom(ctx, s) < 1.2) continue;
    const al = (span[0] + span[1]) / 2;
    F.artFrame(b, against(ctx.r, s, al, 0), Math.min(1.4, len * 0.5), 0.95, 1.55);
    return;
  }
}

function furnishBalcony(b: GeoBuilder, P: Placer, ctx: RoomCtx, colliders: AABB[]) {
  const r = ctx.r;
  const out: Side = Math.abs(r.z0 - HALF_D) < 0.01 ? 'S' : Math.abs(r.z1 + HALF_D) < 0.01 ? 'N' : Math.abs(r.x0 - HALF_W) < 0.01 ? 'E' : 'W';
  const facadeSide: Side = opposite(out);
  const [nx, nz] = INWARD[facadeSide];
  const [lo, hi] = sideRange(r, facadeSide);
  const depth = depthFrom(ctx, facadeSide);
  const loungeOff = Math.min(depth - 0.6, 1.2);
  for (const al of [lo + 1.0, lo + 2.0]) {
    if (al > hi - 0.6) break;
    const p: F.Place = { ...against(r, facadeSide, al, loungeOff), rot: F.facing(nx, nz) };
    if (P.tryPlace(p, 0.74, 0.8)) F.outdoorLounge(b, p);
  }
  const [stx, stz] = pointOn(r, facadeSide, lo + 1.5, loungeOff + 0.1);
  F.outdoorTable(b, stx, stz, 0.2, 0.42);
  if (depth >= 2.5 && hi - lo >= 6) {
    const [tx, tz] = pointOn(r, facadeSide, hi - 2.2, depth / 2 + 0.1);
    F.outdoorTable(b, tx, tz, 0.55, 0.74);
    P.claim({ x0: tx - 0.6, x1: tx + 0.6, z0: tz - 0.6, z1: tz + 0.6 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      F.diningChair(b, { x: tx + Math.cos(a) * 0.85, z: tz + Math.sin(a) * 0.85, rot: F.facing(-Math.cos(a), -Math.sin(a)) }, THEMES.japandi);
    }
  }
  const [px, pz] = pointOn(r, facadeSide, hi - 0.4, depth - 0.35);
  F.planterBox(b, px, pz, sideAxis(facadeSide) === 'x' ? 0.6 : 0.5, sideAxis(facadeSide) === 'x' ? 0.5 : 0.6);
  const rails: Side[] = (['N', 'S', 'W', 'E'] as Side[]).filter((s) => s !== facadeSide);
  for (const s of rails) {
    const line = sideLine(r, s);
    const [a, c] = sideRange(r, s);
    const inset = INWARD[s];
    const pos = line + (sideAxis(s) === 'x' ? inset[1] : inset[0]) * 0.05;
    if (sideAxis(s) === 'x') {
      b.boxMinMax('glass', a, 0, pos - 0.012, c, 1.05, pos + 0.012);
      b.boxMinMax('metal', a, 1.05, pos - 0.035, c, 1.1, pos + 0.035);
      colliders.push({ x0: a, x1: c, z0: pos - 0.05, z1: pos + 0.05 });
    } else {
      b.boxMinMax('glass', pos - 0.012, 0, a, pos + 0.012, 1.05, c);
      b.boxMinMax('metal', pos - 0.035, 1.05, a, pos + 0.035, 1.1, c);
      colliders.push({ x0: pos - 0.05, x1: pos + 0.05, z0: a, z1: c });
    }
  }
}

function addWall(b: GeoBuilder, axis: 'x' | 'z', line: number, from: number, to: number, thick: number, offset: number, y0: number, y1: number, classic: boolean) {
  const len = to - from;
  const mid = (from + to) / 2;
  const c = line + offset;
  if (axis === 'x') {
    b.box('wall', len, y1 - y0, thick, mid, (y0 + y1) / 2, c);
    if (y0 === 0) b.box('wainscot', len, SKIRT, thick + 0.024, mid, SKIRT / 2, c);
    if (classic && y0 === 0) {
      b.box('wainscot', len, 0.045, thick + 0.03, mid, 0.95, c);
      b.box('wainscot', len, 0.07, thick + 0.04, mid, CEILING_H - 0.035, c);
    }
  } else {
    b.box('wall', thick, y1 - y0, len, c, (y0 + y1) / 2, mid);
    if (y0 === 0) b.box('wainscot', thick + 0.024, SKIRT, len, c, SKIRT / 2, mid);
    if (classic && y0 === 0) {
      b.box('wainscot', thick + 0.03, 0.045, len, c, 0.95, mid);
      b.box('wainscot', thick + 0.04, 0.07, len, c, CEILING_H - 0.035, mid);
    }
  }
}

function roomSideOf(room: Room, axis: 'x' | 'z', line: number): -1 | 1 {
  const r = room.rect;
  if (axis === 'x') return Math.abs(r.z1 - line) < 0.01 ? -1 : 1;
  return Math.abs(r.x1 - line) < 0.01 ? -1 : 1;
}

function buildDoor(d: Door, byId: Map<string, Room>): DoorObj {
  const into = byId.get(d.swingInto)!;
  const side = roomSideOf(into, d.axis, d.line);
  const hingeAlong = d.center - d.width / 2;
  const hinge: [number, number] = d.axis === 'x' ? [hingeAlong, d.line] : [d.line, hingeAlong];
  const closedRot = d.axis === 'x' ? 0 : -Math.PI / 2;
  const openRot = d.axis === 'x' ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : side > 0 ? 0 : Math.PI;
  const half = 0.07;
  const opening: AABB =
    d.axis === 'x'
      ? { x0: d.center - d.width / 2, x1: d.center + d.width / 2, z0: d.line - half, z1: d.line + half }
      : { x0: d.line - half, x1: d.line + half, z0: d.center - d.width / 2, z1: d.center + d.width / 2 };
  return {
    id: d.id,
    unit: d.unit,
    kind: d.kind,
    hinge,
    width: d.width,
    closedRot,
    openRot,
    defaultOpen: d.kind === 'swing',
    opening,
    rooms: d.rooms,
  };
}

function curtainGeometry(len: number): THREE.BufferGeometry {
  const segs = Math.max(8, Math.round(len * 14));
  const g = new THREE.PlaneGeometry(len, CEILING_H - 0.12, segs, 1);
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin((x / len) * Math.PI * 2 * (len / 0.16)) * 0.045);
  }
  g.translate(len / 2, (CEILING_H - 0.12) / 2 + 0.02, 0);
  g.computeVertexNormals();
  return g;
}

const CURTAIN_ROOMS = new Set(['living', 'family', 'master', 'bedroom', 'dining', 'study', 'library', 'media', 'lounge']);
const STONE_FLOORS = new Set(['bath', 'ensuite', 'wc', 'laundry', 'pantry']);

function buildUnit(layout: FloorLayout, unit: UnitLayout, theme: InteriorTheme, byId: Map<string, Room>): UnitInterior {
  const floor = new GeoBuilder();
  const walls = new GeoBuilder();
  const furn = new GeoBuilder();
  const ceil = new GeoBuilder();
  const colliders: AABB[] = [];
  const classic = theme.wainscot;
  const unitCtx: UnitCtx = { unit, hasDining: unit.rooms.some((r) => r.type === 'dining'), theme };

  for (const room of [...unit.rooms, ...unit.balconies]) {
    const r = room.rect;
    const slot = room.type === 'balcony' ? 'deck' : STONE_FLOORS.has(room.type) || (room.type === 'kitchen' && theme.id === 'modern-luxury') ? 'floorStone' : 'floorWood';
    floor.plane(slot, r.x1 - r.x0, r.z1 - r.z0, (r.x0 + r.x1) / 2, room.type === 'balcony' ? -0.015 : 0.004, (r.z0 + r.z1) / 2, { uv: slot === 'floorWood' ? (theme.floor.pattern === 'herringbone' ? 2.4 : 1.6) : 1.2 });
    if (room.type !== 'balcony') ceil.plane('ceiling', r.x1 - r.x0, r.z1 - r.z0, (r.x0 + r.x1) / 2, CEILING_H, (r.z0 + r.z1) / 2, { facing: 'down' });
  }

  for (const w of layout.walls) {
    const roomsHere = w.rooms.map((id) => byId.get(id)!).filter((r) => r.unit === unit.id);
    if (!roomsHere.length) continue;
    if (w.kind === 'interior') {
      addWall(walls, w.axis, w.line, w.from, w.to, T_INNER, 0, 0, CEILING_H, classic);
      colliders.push(w.axis === 'x' ? { x0: w.from, x1: w.to, z0: w.line - T_INNER / 2, z1: w.line + T_INNER / 2 } : { x0: w.line - T_INNER / 2, x1: w.line + T_INNER / 2, z0: w.from, z1: w.to });
    } else {
      const half = w.thickness / 2;
      const s = roomSideOf(roomsHere[0], w.axis, w.line);
      addWall(walls, w.axis, w.line, w.from, w.to, half, (s * half) / 2, 0, CEILING_H, classic);
      const c = w.line + (s * half) / 2;
      colliders.push(w.axis === 'x' ? { x0: w.from, x1: w.to, z0: c - half / 2, z1: c + half / 2 } : { x0: c - half / 2, x1: c + half / 2, z0: w.from, z1: w.to });
    }
  }

  const doors: DoorObj[] = [];
  for (const d of layout.doors) {
    const rooms = d.rooms.map((id) => byId.get(id)!);
    const mine = rooms.filter((r) => r.unit === unit.id);
    if (!mine.length) continue;
    const isParty = rooms.some((r) => r.unit !== unit.id);
    const thick = isParty ? 0.12 : T_INNER;
    const off = isParty ? (roomSideOf(mine[0], d.axis, d.line) * thick) / 2 : 0;
    addWall(walls, d.axis, d.line, d.center - d.width / 2, d.center + d.width / 2, thick, off, DOOR_H, CEILING_H, false);
    const frameT = thick + 0.03;
    const a = d.center - d.width / 2;
    const c2 = d.center + d.width / 2;
    if (d.axis === 'x') {
      walls.boxMinMax('door', a - 0.04, 0, d.line + off - frameT / 2, a, DOOR_H + 0.04, d.line + off + frameT / 2);
      walls.boxMinMax('door', c2, 0, d.line + off - frameT / 2, c2 + 0.04, DOOR_H + 0.04, d.line + off + frameT / 2);
      walls.boxMinMax('door', a - 0.04, DOOR_H, d.line + off - frameT / 2, c2 + 0.04, DOOR_H + 0.04, d.line + off + frameT / 2);
    } else {
      walls.boxMinMax('door', d.line + off - frameT / 2, 0, a - 0.04, d.line + off + frameT / 2, DOOR_H + 0.04, a);
      walls.boxMinMax('door', d.line + off - frameT / 2, 0, c2, d.line + off + frameT / 2, DOOR_H + 0.04, c2 + 0.04);
      walls.boxMinMax('door', d.line + off - frameT / 2, DOOR_H, a - 0.04, d.line + off + frameT / 2, DOOR_H + 0.04, c2 + 0.04);
    }
    if (d.kind !== 'lift') doors.push(buildDoor(d, byId));
  }

  const curtains: CurtainObj[] = [];
  for (const g of layout.glazing) {
    if (g.unit !== unit.id) continue;
    const len = g.to - g.from;
    const mid = (g.from + g.to) / 2;
    const room = byId.get(g.room)!;
    const inward = INWARD[g.side];
    const line = g.line;
    const glassC = line + (g.axis === 'x' ? inward[1] : inward[0]) * 0.03;
    if (g.axis === 'x') walls.boxMinMax('glass', g.from, 0, glassC - 0.01, g.to, CEILING_H, glassC + 0.01);
    else walls.boxMinMax('glass', glassC - 0.01, 0, g.from, glassC + 0.01, CEILING_H, g.to);
    const n = Math.max(1, Math.round(len / 1.6));
    for (let i = 0; i <= n; i++) {
      const p = g.from + (len / n) * i;
      const thickM = g.slider && (i === 0 || i === n || i === Math.round(n / 2)) ? 0.09 : 0.05;
      if (g.axis === 'x') walls.box('metalDark', thickM, CEILING_H, 0.08, p, CEILING_H / 2, glassC);
      else walls.box('metalDark', 0.08, CEILING_H, thickM, glassC, CEILING_H / 2, p);
    }
    if (g.axis === 'x') {
      walls.box('metalDark', len, 0.06, 0.1, mid, 0.03, glassC);
      walls.box('metalDark', len, 0.06, 0.1, mid, CEILING_H - 0.03, glassC);
    } else {
      walls.box('metalDark', 0.1, 0.06, len, glassC, 0.03, mid);
      walls.box('metalDark', 0.1, 0.06, len, glassC, CEILING_H - 0.03, mid);
    }
    if (!g.slider) {
      colliders.push(g.axis === 'x' ? { x0: g.from, x1: g.to, z0: line - 0.08, z1: line + 0.08 } : { x0: line - 0.08, x1: line + 0.08, z0: g.from, z1: g.to });
    }
    if (CURTAIN_ROOMS.has(room.type)) {
      const cLine = line + (g.axis === 'x' ? inward[1] : inward[0]) * 0.16;
      const halfLen = len / 2 + 0.05;
      const geometry = curtainGeometry(halfLen);
      const rotA = g.axis === 'x' ? 0 : -Math.PI / 2;
      const rotB = g.axis === 'x' ? Math.PI : Math.PI / 2;
      const anchorA: [number, number] = g.axis === 'x' ? [g.from, cLine] : [cLine, g.from];
      const anchorB: [number, number] = g.axis === 'x' ? [g.to, cLine] : [cLine, g.to];
      curtains.push({ id: `${g.id}.a`, room: room.id, geometry, anchor: anchorA, rot: rotA, length: halfLen });
      curtains.push({ id: `${g.id}.b`, room: room.id, geometry, anchor: anchorB, rot: rotB, length: halfLen });
      if (g.axis === 'x') walls.box('metal', len, 0.025, 0.025, mid, CEILING_H - 0.05, cLine);
      else walls.box('metal', 0.025, 0.025, len, cLine, CEILING_H - 0.05, mid);
    }
  }

  const lights: RoomLight[] = [];
  const hotspots: UnitInterior['hotspots'] = [];
  for (const room of unit.rooms) {
    const ctx = roomContext(layout, room);
    const P = new Placer(ctx, colliders);
    switch (room.type) {
      case 'living':
        furnishLiving(furn, P, ctx, unitCtx, 'living');
        break;
      case 'family':
        furnishLiving(furn, P, ctx, unitCtx, 'family');
        break;
      case 'media':
        furnishMedia(furn, P, ctx, unitCtx);
        break;
      case 'lounge':
        furnishLounge(furn, P, ctx, unitCtx);
        break;
      case 'library':
        furnishLibrary(furn, P, ctx, unitCtx);
        break;
      case 'dining':
        furnishDining(furn, P, ctx, unitCtx);
        break;
      case 'kitchen':
        furnishKitchen(furn, P, ctx, unitCtx);
        break;
      case 'master':
        furnishBedroom(furn, P, ctx, unitCtx, true);
        break;
      case 'bedroom':
        furnishBedroom(furn, P, ctx, unitCtx, false);
        break;
      case 'study':
        furnishStudy(furn, P, ctx, unitCtx);
        break;
      case 'dressing':
        furnishDressing(furn, P, ctx, unitCtx);
        break;
      case 'bath':
      case 'ensuite':
      case 'wc':
        furnishBath(furn, P, ctx, unitCtx);
        break;
      case 'laundry':
        furnishLaundry(furn, P, ctx, unitCtx);
        break;
      case 'pantry':
        furnishPantry(furn, P, ctx);
        break;
      case 'entry':
        furnishEntry(furn, P, ctx, unitCtx);
        break;
      case 'hall':
      case 'gallery':
        furnishCirculation(furn, P, ctx);
        break;
      default:
        break;
    }
    const area = ctx.w * ctx.d;
    let dl: THREE.BufferGeometry | null = null;
    if (room.type !== 'hall' && room.type !== 'gallery' || area > 6) {
      const db = new GeoBuilder();
      const nx = Math.max(1, Math.round(ctx.w / 1.7));
      const nz = Math.max(1, Math.round(ctx.d / 1.7));
      for (let i = 0; i < nx; i++) {
        for (let k = 0; k < nz; k++) {
          db.cylinder('d', 0.05, 0.05, 0.015, room.rect.x0 + (ctx.w / nx) * (i + 0.5), CEILING_H - 0.006, room.rect.z0 + (ctx.d / nz) * (k + 0.5), { radial: 12 });
        }
      }
      dl = db.build().d ?? null;
    }
    lights.push({ roomId: room.id, label: room.label, type: room.type, x: ctx.cx, z: ctx.cz, area, downlights: dl });
    if (room.label && area >= 4) hotspots.push({ roomId: room.id, label: room.label, x: ctx.cx, z: ctx.cz });
  }
  for (const bal of unit.balconies) {
    const ctx = roomContext(layout, bal);
    ctx.doors = [];
    const P = new Placer(ctx, colliders);
    furnishBalcony(furn, P, ctx, colliders);
    hotspots.push({ roomId: bal.id, label: bal.label, x: ctx.cx, z: ctx.cz });
  }

  const living = unit.rooms.find((r) => r.type === 'living') ?? unit.rooms[0];
  const lctx = roomContext(layout, living);
  const win = mainWindow(lctx) ?? 'S';
  const [lo, hi] = sideRange(living.rect, win);
  const depth = depthFrom(lctx, win);
  const [sx, sz] = pointOn(living.rect, win, (lo + hi) / 2 - (hi - lo) * 0.24, depth - 0.45);
  const [lx, lz] = pointOn(living.rect, win, (lo + hi) / 2, -2);
  const start = { x: sx, z: sz, lookX: lx, lookZ: lz };

  return {
    unitId: unit.id,
    floor: floor.build(),
    walls: walls.build(),
    furniture: furn.build(),
    ceiling: ceil.build().ceiling ?? null,
    doors,
    curtains,
    lights,
    colliders,
    hotspots,
    start,
  };
}

function buildCommon(layout: FloorLayout, byId: Map<string, Room>): FloorInterior['common'] {
  const floor = new GeoBuilder();
  const walls = new GeoBuilder();
  const colliders: AABB[] = [];
  for (const room of layout.common) {
    const r = room.rect;
    const slot = room.type === 'corridor' || room.type === 'corehall' ? 'common' : 'core';
    floor.plane(slot, r.x1 - r.x0, r.z1 - r.z0, (r.x0 + r.x1) / 2, 0.004, (r.z0 + r.z1) / 2, { uv: 2.4 });
  }
  for (const w of layout.walls) {
    const rooms = w.rooms.map((id) => byId.get(id)!);
    const commons = rooms.filter((r) => r.unit === null);
    if (!commons.length) continue;
    if (w.kind === 'core') {
      walls.box('core', w.axis === 'x' ? w.to - w.from : w.thickness, CEILING_H, w.axis === 'x' ? w.thickness : w.to - w.from, w.axis === 'x' ? (w.from + w.to) / 2 : w.line, CEILING_H / 2, w.axis === 'x' ? w.line : (w.from + w.to) / 2);
    } else {
      const half = w.thickness / 2;
      const s = roomSideOf(commons[0], w.axis, w.line);
      addWall(walls, w.axis, w.line, w.from, w.to, half, (s * half) / 2, 0, CEILING_H, false);
    }
    colliders.push(w.axis === 'x' ? { x0: w.from, x1: w.to, z0: w.line - w.thickness / 2, z1: w.line + w.thickness / 2 } : { x0: w.line - w.thickness / 2, x1: w.line + w.thickness / 2, z0: w.from, z1: w.to });
  }
  for (const d of layout.doors) {
    const rooms = d.rooms.map((id) => byId.get(id)!);
    if (!rooms.some((r) => r.unit === null)) continue;
    if (d.kind === 'lift') {
      const t = 0.3;
      if (d.axis === 'x') {
        walls.boxMinMax('liftDoor', d.center - d.width / 2, 0, d.line - 0.02, d.center + d.width / 2, DOOR_H + 0.1, d.line + 0.02);
        walls.boxMinMax('core', d.center - d.width / 2, DOOR_H + 0.1, d.line - t / 2, d.center + d.width / 2, CEILING_H, d.line + t / 2);
      }
      colliders.push({ x0: d.center - d.width / 2, x1: d.center + d.width / 2, z0: d.line - 0.1, z1: d.line + 0.1 });
    } else if (rooms.every((r) => r.unit === null)) {
      if (d.axis === 'x') walls.boxMinMax('door', d.center - d.width / 2, 0, d.line - 0.03, d.center + d.width / 2, DOOR_H, d.line + 0.03);
      else walls.boxMinMax('door', d.line - 0.03, 0, d.center - d.width / 2, d.line + 0.03, DOOR_H, d.center + d.width / 2);
      colliders.push(d.axis === 'x' ? { x0: d.center - d.width / 2, x1: d.center + d.width / 2, z0: d.line - 0.1, z1: d.line + 0.1 } : { x0: d.line - 0.1, x1: d.line + 0.1, z0: d.center - d.width / 2, z1: d.center + d.width / 2 });
      const top = d.axis === 'x';
      if (top) walls.boxMinMax('core', d.center - d.width / 2, DOOR_H, d.line - 0.15, d.center + d.width / 2, CEILING_H, d.line + 0.15);
      else walls.boxMinMax('core', d.line - 0.15, DOOR_H, d.center - d.width / 2, d.line + 0.15, CEILING_H, d.center + d.width / 2);
    }
  }
  for (const g of layout.glazing) {
    if (g.unit !== null) continue;
    if (g.axis === 'z') walls.boxMinMax('glass', g.line - 0.01, 0, g.from, g.line + 0.01, CEILING_H, g.to);
    colliders.push({ x0: g.line - 0.08, x1: g.line + 0.08, z0: g.from, z1: g.to });
  }
  const corridor = layout.common.find((r) => r.type === 'corridor');
  if (corridor) {
    const r = corridor.rect;
    for (const x of [-3.9, 3.9]) {
      if (x < r.x0 || x > r.x1) continue;
      F.plant(walls, x, r.z1 - 0.35, 1.0, 'tall');
    }
  }
  return { floor: floor.build(), walls: walls.build(), colliders };
}

const cache = new Map<string, FloorInterior>();

export function prepareInterior(template: TemplateId, theme: ThemeId): FloorInterior {
  const key = `${template}:${theme}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const layout = getFloorLayout(template);
  const byId = new Map<string, Room>([...layout.rooms, ...layout.balconies].map((r) => [r.id, r]));
  const t = THEMES[theme];
  const units: Record<string, UnitInterior> = {};
  for (const unit of layout.units) units[unit.id] = buildUnit(layout, unit, t, byId);
  const result: FloorInterior = { template, theme, units, common: buildCommon(layout, byId) };
  cache.set(key, result);
  if (cache.size > 6) {
    const oldest = cache.keys().next().value;
    if (oldest && oldest !== key) {
      const old = cache.get(oldest)!;
      disposeInterior(old);
      cache.delete(oldest);
    }
  }
  return result;
}

export function peekInterior(template: TemplateId, theme: ThemeId): FloorInterior | undefined {
  return cache.get(`${template}:${theme}`);
}

function disposeInterior(fi: FloorInterior) {
  const all = (rec: Record<string, THREE.BufferGeometry>) => Object.values(rec).forEach((g) => g.dispose());
  for (const u of Object.values(fi.units)) {
    all(u.floor);
    all(u.walls);
    all(u.furniture);
    u.ceiling?.dispose();
    for (const l of u.lights) l.downlights?.dispose();
    for (const c of u.curtains) c.geometry.dispose();
  }
  all(fi.common.floor);
  all(fi.common.walls);
}
