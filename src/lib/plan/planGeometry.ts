import { HALF_D, HALF_W, type TemplateId } from '../architecture/constants';
import {
  getFloorLayout,
  roomArea,
  type Axis,
  type Door,
  type DoorKind,
  type FloorLayout,
  type Rect,
  type Room,
  type RoomType,
  type Wall,
  type WallKind,
} from '../architecture/layouts';

export interface PlanPoint {
  x: number;
  y: number;
}

export interface PlanRoom {
  id: string;
  unit: string | null;
  label: string;
  type: RoomType;
  rect: Rect;
  area: number;
}

export interface PlanWall {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  kind: WallKind | 'facade';
}

export interface PlanDoor {
  id: string;
  x: number;
  y: number;
  width: number;
  axis: Axis;
  kind: DoorKind;
  unit: string | null;
  hinge: PlanPoint;
  closed: PlanPoint;
  open: PlanPoint;
  radius: number;
  sweep: 0 | 1;
  arcPath: string;
}

export interface PlanGlazing {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  axis: Axis;
  slider: boolean;
}

export interface PlanSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface PlanViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PlanUnit {
  id: string;
  typeLabel: string;
  rects: Rect[];
  outline: PlanSegment[];
  center: PlanPoint;
  bounds: Rect;
}

export interface UnitPlanGeometry {
  template: TemplateId;
  unitId: string;
  viewBox: PlanViewBox;
  bounds: Rect;
  rooms: PlanRoom[];
  balconies: PlanRoom[];
  walls: PlanWall[];
  doors: PlanDoor[];
  glazing: PlanGlazing[];
  outline: Rect[];
  outlineSegments: PlanSegment[];
}

export interface FloorPlanGeometry {
  template: TemplateId;
  viewBox: PlanViewBox;
  plate: Rect;
  rooms: PlanRoom[];
  common: PlanRoom[];
  balconies: PlanRoom[];
  walls: PlanWall[];
  doors: PlanDoor[];
  glazing: PlanGlazing[];
  solid: PlanWall[];
  units: PlanUnit[];
}

const GLASS_T = 0.12;
const FACADE_T = 0.3;
const EPS = 1e-6;

const r3 = (v: number) => Math.round(v * 1000) / 1000;

function toPlanRoom(room: Room): PlanRoom {
  return { id: room.id, unit: room.unit, label: room.label, type: room.type, rect: room.rect, area: roomArea(room) };
}

function doorAtEnd(layout: FloorLayout, wall: Wall, at: number): boolean {
  return layout.doors.some(
    (d) =>
      d.axis === wall.axis &&
      Math.abs(d.line - wall.line) < 0.01 &&
      (Math.abs(d.center - d.width / 2 - at) < 0.01 || Math.abs(d.center + d.width / 2 - at) < 0.01),
  );
}

function wallRect(layout: FloorLayout, wall: Wall): PlanWall {
  const h = wall.thickness / 2;
  const from = doorAtEnd(layout, wall, wall.from) ? wall.from : wall.from - h;
  const to = doorAtEnd(layout, wall, wall.to) ? wall.to : wall.to + h;
  if (wall.axis === 'x') return { x0: r3(from), y0: r3(wall.line - h), x1: r3(to), y1: r3(wall.line + h), kind: wall.kind };
  return { x0: r3(wall.line - h), y0: r3(from), x1: r3(wall.line + h), y1: r3(to), kind: wall.kind };
}

function planDoor(door: Door, rooms: Map<string, Room>): PlanDoor {
  const into = rooms.get(door.swingInto);
  const c = into ? { x: (into.rect.x0 + into.rect.x1) / 2, z: (into.rect.z0 + into.rect.z1) / 2 } : { x: 0, z: 0 };
  const w = door.width;
  let hinge: PlanPoint;
  let closed: PlanPoint;
  let open: PlanPoint;
  let x: number;
  let y: number;
  if (door.axis === 'x') {
    const dir = c.z > door.line ? 1 : -1;
    hinge = { x: door.center - w / 2, y: door.line };
    closed = { x: door.center + w / 2, y: door.line };
    open = { x: hinge.x, y: door.line + dir * w };
    x = door.center;
    y = door.line;
  } else {
    const dir = c.x > door.line ? 1 : -1;
    hinge = { x: door.line, y: door.center - w / 2 };
    closed = { x: door.line, y: door.center + w / 2 };
    open = { x: door.line + dir * w, y: hinge.y };
    x = door.line;
    y = door.center;
  }
  const cross = (closed.x - hinge.x) * (open.y - hinge.y) - (closed.y - hinge.y) * (open.x - hinge.x);
  const sweep: 0 | 1 = cross > 0 ? 1 : 0;
  const arcPath = `M ${r3(closed.x)} ${r3(closed.y)} A ${r3(w)} ${r3(w)} 0 0 ${sweep} ${r3(open.x)} ${r3(open.y)}`;
  return {
    id: door.id,
    x: r3(x),
    y: r3(y),
    width: w,
    axis: door.axis,
    kind: door.kind,
    unit: door.unit,
    hinge,
    closed,
    open,
    radius: w,
    sweep,
    arcPath,
  };
}

function glazingRect(g: { axis: Axis; line: number; from: number; to: number; slider: boolean }): PlanGlazing {
  const h = GLASS_T / 2;
  if (g.axis === 'x') return { x0: g.from, y0: r3(g.line - h), x1: g.to, y1: r3(g.line + h), axis: g.axis, slider: g.slider };
  return { x0: r3(g.line - h), y0: g.from, x1: r3(g.line + h), y1: g.to, axis: g.axis, slider: g.slider };
}

function solidRect(s: { axis: Axis; line: number; from: number; to: number; side: string }): PlanWall {
  const inward = s.side === 'N' || s.side === 'W' ? 1 : -1;
  const a = s.line;
  const b = s.line + inward * FACADE_T;
  if (s.axis === 'x') return { x0: s.from, y0: r3(Math.min(a, b)), x1: s.to, y1: r3(Math.max(a, b)), kind: 'facade' };
  return { x0: r3(Math.min(a, b)), y0: s.from, x1: r3(Math.max(a, b)), y1: s.to, kind: 'facade' };
}

function inside(rects: Rect[], x: number, y: number): boolean {
  return rects.some((r) => x > r.x0 + EPS && x < r.x1 - EPS && y > r.z0 + EPS && y < r.z1 - EPS);
}

export function outlineSegments(rects: Rect[]): PlanSegment[] {
  const xs = [...new Set(rects.flatMap((r) => [r.x0, r.x1]))].sort((a, b) => a - b);
  const zs = [...new Set(rects.flatMap((r) => [r.z0, r.z1]))].sort((a, b) => a - b);
  const d = 0.01;
  const raw: PlanSegment[] = [];
  for (const r of rects) {
    const horizontal: Array<[number, number]> = [
      [r.z0, -d],
      [r.z1, d],
    ];
    for (const [z, off] of horizontal) {
      const cuts = [r.x0, ...xs.filter((x) => x > r.x0 + EPS && x < r.x1 - EPS), r.x1];
      for (let i = 0; i < cuts.length - 1; i++) {
        const mid = (cuts[i] + cuts[i + 1]) / 2;
        if (!inside(rects, mid, z + off)) raw.push({ x0: cuts[i], y0: z, x1: cuts[i + 1], y1: z });
      }
    }
    const vertical: Array<[number, number]> = [
      [r.x0, -d],
      [r.x1, d],
    ];
    for (const [x, off] of vertical) {
      const cuts = [r.z0, ...zs.filter((z) => z > r.z0 + EPS && z < r.z1 - EPS), r.z1];
      for (let i = 0; i < cuts.length - 1; i++) {
        const mid = (cuts[i] + cuts[i + 1]) / 2;
        if (!inside(rects, x + off, mid)) raw.push({ x0: x, y0: cuts[i], x1: x, y1: cuts[i + 1] });
      }
    }
  }
  const seen = new Set<string>();
  const unique = raw.filter((s) => {
    const k = `${r3(s.x0)},${r3(s.y0)},${r3(s.x1)},${r3(s.y1)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const merged: PlanSegment[] = [];
  const horiz = unique.filter((s) => s.y0 === s.y1).sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const vert = unique.filter((s) => s.x0 === s.x1).sort((a, b) => a.x0 - b.x0 || a.y0 - b.y0);
  for (const s of horiz) {
    const last = merged[merged.length - 1];
    if (last && last.y0 === last.y1 && Math.abs(last.y0 - s.y0) < EPS && Math.abs(last.x1 - s.x0) < EPS) last.x1 = s.x1;
    else merged.push({ ...s });
  }
  for (const s of vert) {
    const last = merged[merged.length - 1];
    if (last && last.x0 === last.x1 && Math.abs(last.x0 - s.x0) < EPS && Math.abs(last.y1 - s.y0) < EPS) last.y1 = s.y1;
    else merged.push({ ...s });
  }
  return merged;
}

function unionBounds(rects: Rect[]): Rect {
  return rects.reduce<Rect>(
    (a, r) => ({ x0: Math.min(a.x0, r.x0), z0: Math.min(a.z0, r.z0), x1: Math.max(a.x1, r.x1), z1: Math.max(a.z1, r.z1) }),
    { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity },
  );
}

const unitCache = new Map<string, UnitPlanGeometry>();

export function getUnitPlanGeometry(template: TemplateId, unitId: string, opts: { pad?: number } = {}): UnitPlanGeometry {
  const pad = opts.pad ?? 1.2;
  const key = `${template}:${unitId}:${pad}`;
  const hit = unitCache.get(key);
  if (hit) return hit;
  const layout = getFloorLayout(template);
  const unit = layout.units.find((u) => u.id === unitId);
  if (!unit) throw new Error(`Unknown unit ${template}${unitId}`);
  const roomIds = new Set(unit.rooms.map((r) => r.id));
  const roomMap = new Map([...layout.rooms, ...layout.balconies].map((r) => [r.id, r]));
  const walls = layout.walls.filter((w) => roomIds.has(w.rooms[0]) || roomIds.has(w.rooms[1])).map((w) => wallRect(layout, w));
  const doors = layout.doors.filter((d) => roomIds.has(d.rooms[0]) || roomIds.has(d.rooms[1])).map((d) => planDoor(d, roomMap));
  const glazing = layout.glazing.filter((g) => g.unit === unitId).map(glazingRect);
  const outline = unit.rooms.map((r) => r.rect);
  const all = [...outline, ...unit.balconies.map((b) => b.rect)];
  const bounds = unionBounds(all);
  const geometry: UnitPlanGeometry = {
    template,
    unitId,
    viewBox: { x: r3(bounds.x0 - pad), y: r3(bounds.z0 - pad), w: r3(bounds.x1 - bounds.x0 + pad * 2), h: r3(bounds.z1 - bounds.z0 + pad * 2) },
    bounds,
    rooms: unit.rooms.map(toPlanRoom),
    balconies: unit.balconies.map(toPlanRoom),
    walls,
    doors,
    glazing,
    outline,
    outlineSegments: outlineSegments(outline),
  };
  unitCache.set(key, geometry);
  return geometry;
}

const floorCache = new Map<TemplateId, FloorPlanGeometry>();

export function getFloorPlanGeometry(template: TemplateId): FloorPlanGeometry {
  const hit = floorCache.get(template);
  if (hit) return hit;
  const layout = getFloorLayout(template);
  const roomMap = new Map([...layout.rooms, ...layout.balconies].map((r) => [r.id, r]));
  const plate: Rect = { x0: -HALF_W, z0: -HALF_D, x1: HALF_W, z1: HALF_D };
  const bounds = unionBounds([plate, ...layout.balconies.map((b) => b.rect)]);
  const pad = 1.6;
  const geometry: FloorPlanGeometry = {
    template,
    viewBox: { x: r3(bounds.x0 - pad), y: r3(bounds.z0 - pad), w: r3(bounds.x1 - bounds.x0 + pad * 2), h: r3(bounds.z1 - bounds.z0 + pad * 2) },
    plate,
    rooms: layout.rooms.filter((r) => r.unit !== null).map(toPlanRoom),
    common: layout.common.map(toPlanRoom),
    balconies: layout.balconies.map(toPlanRoom),
    walls: layout.walls.map((w) => wallRect(layout, w)),
    doors: layout.doors.map((d) => planDoor(d, roomMap)),
    glazing: layout.glazing.map(glazingRect),
    solid: layout.solidFacade.map(solidRect),
    units: layout.units.map((u) => {
      const rects = u.rooms.map((r) => r.rect);
      return {
        id: u.id,
        typeLabel: u.typeLabel,
        rects,
        outline: outlineSegments(rects),
        center: { x: u.center.x, y: u.center.z },
        bounds: unionBounds(rects),
      };
    }),
  };
  floorCache.set(template, geometry);
  return geometry;
}

export function segmentsPath(segments: PlanSegment[]): string {
  return segments.map((s) => `M${r3(s.x0)} ${r3(s.y0)}L${r3(s.x1)} ${r3(s.y1)}`).join('');
}

export function rectPath(r: Rect): string {
  return `M${r3(r.x0)} ${r3(r.z0)}H${r3(r.x1)}V${r3(r.z1)}H${r3(r.x0)}Z`;
}
