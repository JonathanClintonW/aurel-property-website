import * as THREE from 'three';
import { CORE, FLOOR_H, HALF_D, HALF_W, SLAB_T, type TemplateId } from '@/lib/architecture/constants';
import { getFloorLayout, type Rect } from '@/lib/architecture/layouts';
import { GeoBuilder } from './builder';

export const MODULE = 1.6;
export const PIER = 1.6;
const GLASS_TOP = FLOOR_H - SLAB_T;
const SPINE_HALF = 4.8;

export interface ShellGeometry {
  slab: THREE.BufferGeometry;
  stone: THREE.BufferGeometry;
  fins: THREE.BufferGeometry;
  frames: THREE.BufferGeometry;
  railGlass?: THREE.BufferGeometry;
  decks?: THREE.BufferGeometry;
  rails?: THREE.BufferGeometry;
  planters?: THREE.BufferGeometry;
  green?: THREE.BufferGeometry;
  soffit?: THREE.BufferGeometry;
}

export interface FinStyle {
  regular: number;
  deep: number;
  every: number;
}

export const FIN_STYLE: Record<TemplateId, FinStyle> = {
  A: { regular: 0.24, deep: 0.55, every: 3 },
  B: { regular: 0.28, deep: 0.62, every: 2 },
  C: { regular: 0.36, deep: 0.95, every: 2 },
};

type Side = 'N' | 'S' | 'E' | 'W';

interface Pane {
  side: Side;
  a: number;
  b: number;
}

function sidePanes(side: Side): Pane[] {
  const panes: Pane[] = [];
  const half = side === 'N' || side === 'S' ? HALF_W : HALF_D;
  const start = -half + PIER;
  const count = Math.round((2 * half - 2 * PIER) / MODULE);
  for (let i = 0; i < count; i++) {
    const a = start + i * MODULE;
    const b = a + MODULE;
    if (side === 'N' && b > -SPINE_HALF + 0.01 && a < SPINE_HALF - 0.01) continue;
    panes.push({ side, a, b });
  }
  return panes;
}

export const PANES: Pane[] = (['S', 'E', 'N', 'W'] as Side[]).flatMap(sidePanes);

function finPositions(side: Side): number[] {
  const half = side === 'N' || side === 'S' ? HALF_W : HALF_D;
  const start = -half + PIER;
  const count = Math.round((2 * half - 2 * PIER) / MODULE);
  const out: number[] = [];
  for (let i = 0; i <= count; i++) {
    const p = start + i * MODULE;
    if (side === 'N' && p > -SPINE_HALF - 0.01 && p < SPINE_HALF + 0.01) continue;
    out.push(p);
  }
  return out;
}

function facadePoint(side: Side, along: number, out: number): [number, number] {
  switch (side) {
    case 'S':
      return [along, HALF_D + out];
    case 'N':
      return [along, -HALF_D - out];
    case 'E':
      return [HALF_W + out, along];
    case 'W':
      return [-HALF_W - out, along];
  }
}

export function addFins(b: GeoBuilder, style: FinStyle, y0: number, y1: number, slot = 'fins') {
  for (const side of ['S', 'N', 'E', 'W'] as Side[]) {
    const pos = finPositions(side);
    pos.forEach((p, i) => {
      const depth = i % style.every === 0 ? style.deep : style.regular;
      const [x, z] = facadePoint(side, p, depth / 2 + 0.02);
      const alongX = side === 'N' || side === 'S';
      b.box(slot, alongX ? 0.07 : depth, y1 - y0, alongX ? depth : 0.07, x, (y0 + y1) / 2, z);
    });
  }
}

export function addPiers(b: GeoBuilder, y0: number, y1: number, slot = 'stone') {
  const h = y1 - y0;
  const cy = (y0 + y1) / 2;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = sx * (HALF_W - PIER / 2 + 0.06);
      const z = sz * (HALF_D - PIER / 2 + 0.06);
      b.box(slot, PIER + 0.12, h, PIER + 0.12, x, cy, z, { uv: 2.4 });
    }
  }
  b.box(slot, SPINE_HALF * 2, h, 0.5, 0, cy, -HALF_D - 0.05, { uv: 2.4 });
}

function addFrames(b: GeoBuilder, y0: number, y1: number) {
  for (const pane of PANES) {
    const alongX = pane.side === 'N' || pane.side === 'S';
    const [xa, za] = facadePoint(pane.side, pane.a, 0.02);
    const [xb, zb] = facadePoint(pane.side, pane.b, 0.02);
    const cx = (xa + xb) / 2;
    const cz = (za + zb) / 2;
    const len = pane.b - pane.a;
    b.box('frames', alongX ? len : 0.1, 0.09, alongX ? 0.1 : len, cx, y0 + 0.045, cz);
    b.box('frames', alongX ? len : 0.1, 0.09, alongX ? 0.1 : len, cx, y1 - 0.045, cz);
    b.box('frames', alongX ? 0.05 : 0.1, y1 - y0, alongX ? 0.1 : 0.05, xa, (y0 + y1) / 2, za);
    b.box('frames', alongX ? len : 0.08, 0.05, alongX ? 0.08 : len, cx, y0 + 1.05, cz);
  }
}

function balconyEdges(rect: Rect): Array<{ axis: 'x' | 'z'; line: number; from: number; to: number; out: [number, number] }> {
  const edges: Array<{ axis: 'x' | 'z'; line: number; from: number; to: number; out: [number, number] }> = [];
  const onS = Math.abs(rect.z0 - HALF_D) < 0.01;
  const onN = Math.abs(rect.z1 + HALF_D) < 0.01;
  const onE = Math.abs(rect.x0 - HALF_W) < 0.01;
  const onW = Math.abs(rect.x1 + HALF_W) < 0.01;
  if (!onS) edges.push({ axis: 'x', line: rect.z0, from: rect.x0, to: rect.x1, out: [0, -1] });
  if (!onN) edges.push({ axis: 'x', line: rect.z1, from: rect.x0, to: rect.x1, out: [0, 1] });
  if (!onE) edges.push({ axis: 'z', line: rect.x0, from: rect.z0, to: rect.z1, out: [-1, 0] });
  if (!onW) edges.push({ axis: 'z', line: rect.x1, from: rect.z0, to: rect.z1, out: [1, 0] });
  return edges;
}

export function addBalconies(b: GeoBuilder, template: TemplateId) {
  const layout = getFloorLayout(template);
  const all = layout.balconies;
  for (const bal of all) {
    const r = bal.rect;
    b.boxMinMax('decks', r.x0, -SLAB_T + 0.04, r.z0, r.x1, -0.02, r.z1, { uv: 1.6 });
    const edges = balconyEdges(r).filter(
      (e) =>
        !all.some(
          (o) =>
            o !== bal &&
            ((e.axis === 'z' && Math.abs((e.out[0] > 0 ? o.rect.x0 : o.rect.x1) - e.line) < 0.01) ||
              (e.axis === 'x' && Math.abs((e.out[1] > 0 ? o.rect.z0 : o.rect.z1) - e.line) < 0.01)) &&
            (e.axis === 'z' ? o.rect.z0 < e.to && o.rect.z1 > e.from : o.rect.x0 < e.to && o.rect.x1 > e.from),
        ),
    );
    for (const e of edges) {
      const len = e.to - e.from;
      const mid = (e.from + e.to) / 2;
      const inset = 0.06;
      const lx = e.axis === 'x' ? mid : e.line - e.out[0] * inset;
      const lz = e.axis === 'x' ? e.line - e.out[1] * inset : mid;
      const sx = e.axis === 'x' ? len : 0.025;
      const sz = e.axis === 'x' ? 0.025 : len;
      b.box('railGlass', sx, 1.05, sz, lx, 0.55, lz);
      b.box('rails', e.axis === 'x' ? len : 0.07, 0.05, e.axis === 'x' ? 0.07 : len, lx, 1.1, lz);
      b.box('soffit', e.axis === 'x' ? len - 0.2 : 0.07, 0.03, e.axis === 'x' ? 0.07 : len - 0.2, e.axis === 'x' ? mid : e.line - e.out[0] * 0.25, -SLAB_T + 0.02, e.axis === 'x' ? e.line - e.out[1] * 0.25 : mid);
    }
    for (let o = 0; o < all.length; o++) {
      const other = all[o];
      if (other === bal || other.unit === bal.unit) continue;
      if (Math.abs(other.rect.x0 - r.x1) < 0.01 && other.rect.z0 < r.z1 && other.rect.z1 > r.z0) {
        b.boxMinMax('frames', r.x1 - 0.04, 0, Math.max(r.z0, other.rect.z0), r.x1 + 0.04, 2.6, Math.min(r.z1, other.rect.z1));
      }
    }
    const depth = Math.min(r.x1 - r.x0, r.z1 - r.z0);
    const length = Math.max(r.x1 - r.x0, r.z1 - r.z0);
    if (depth >= 2.5 && length >= 5) {
      const alongX = r.x1 - r.x0 > r.z1 - r.z0;
      const outerZ = Math.abs(r.z0 - HALF_D) < 0.01 ? r.z1 - 0.45 : r.z0 + 0.45;
      const outerX = Math.abs(r.x0 - HALF_W) < 0.01 ? r.x1 - 0.45 : r.x0 + 0.45;
      const n = Math.max(2, Math.floor(length / 4.2));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const px = alongX ? r.x0 + t * (r.x1 - r.x0) : outerX;
        const pz = alongX ? outerZ : r.z0 + t * (r.z1 - r.z0);
        b.box('planters', alongX ? 1.4 : 0.55, 0.5, alongX ? 0.55 : 1.4, px, 0.25, pz, { uv: 1.2 });
        for (let k = 0; k < 4; k++) {
          const off = (k - 1.5) * 0.32;
          b.sphere('green', 0.32 + (k % 2) * 0.08, px + (alongX ? off : 0), 0.62 + (k % 2) * 0.1, pz + (alongX ? 0 : off), { detail: 1, sy: 0.85 });
        }
      }
    }
  }
}

const shellCache = new Map<TemplateId, ShellGeometry>();

export function getShell(template: TemplateId): ShellGeometry {
  const cached = shellCache.get(template);
  if (cached) return cached;
  const b = new GeoBuilder();
  b.boxMinMax('slab', -HALF_W - 0.25, -SLAB_T, -HALF_D - 0.25, HALF_W + 0.25, 0, HALF_D + 0.25, { uv: 2.4 });
  addPiers(b, -SLAB_T, GLASS_TOP);
  addFins(b, FIN_STYLE[template], -SLAB_T, GLASS_TOP);
  addFrames(b, 0, GLASS_TOP);
  addBalconies(b, template);
  const g = b.build();
  const shell: ShellGeometry = {
    slab: g.slab,
    stone: g.stone,
    fins: g.fins,
    frames: g.frames,
    railGlass: g.railGlass,
    decks: g.decks,
    rails: g.rails,
    planters: g.planters,
    green: g.green,
    soffit: g.soffit,
  };
  shellCache.set(template, shell);
  return shell;
}

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildGlass(seed: number, y0: number, y1: number, panes: Pane[] = PANES, inset = 0): THREE.BufferGeometry {
  const rand = seeded(seed * 7919 + 17);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const lit: number[] = [];
  for (const pane of panes) {
    const [xa, za] = facadePoint(pane.side, pane.a, -inset);
    const [xb, zb] = facadePoint(pane.side, pane.b, -inset);
    const n: [number, number, number] =
      pane.side === 'S' ? [0, 0, 1] : pane.side === 'N' ? [0, 0, -1] : pane.side === 'E' ? [1, 0, 0] : [-1, 0, 0];
    const flip = pane.side === 'S' || pane.side === 'W';
    const quad = flip
      ? [
          [xa, y0, za],
          [xb, y0, zb],
          [xb, y1, zb],
          [xa, y0, za],
          [xb, y1, zb],
          [xa, y1, za],
        ]
      : [
          [xb, y0, zb],
          [xa, y0, za],
          [xa, y1, za],
          [xb, y0, zb],
          [xa, y1, za],
          [xb, y1, zb],
        ];
    const quv = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ];
    const l = rand();
    for (let i = 0; i < 6; i++) {
      positions.push(...quad[i]);
      normals.push(...n);
      uvs.push(...quv[i]);
      lit.push(l);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

const glassCache = new Map<number, THREE.BufferGeometry>();

export function getLevelGlass(level: number): THREE.BufferGeometry {
  let g = glassCache.get(level);
  if (!g) {
    g = buildGlass(level, 0.02, GLASS_TOP);
    glassCache.set(level, g);
  }
  return g;
}

let structureGeom: THREE.BufferGeometry | null = null;

export function getStructure(): THREE.BufferGeometry {
  if (structureGeom) return structureGeom;
  const b = new GeoBuilder();
  const h = GLASS_TOP;
  const col = (x: number, z: number) => b.box('c', 0.6, h, 0.6, x, h / 2, z, { uv: 2 });
  for (const x of [-15.2, -10.4, -5.6, 5.6, 10.4, 15.2]) {
    col(x, 11.2);
    col(x, -11.2);
  }
  for (const z of [-5.6, 5.6]) {
    col(15.2, z);
    col(-15.2, z);
  }
  for (const x of [-10.4, 10.4]) {
    col(x, 1.5);
    col(x, -1.5);
  }
  const t = 0.3;
  b.boxMinMax('c', CORE.x0, 0, CORE.z0, CORE.x0 + t, h, CORE.z1, { uv: 2 });
  b.boxMinMax('c', CORE.x1 - t, 0, CORE.z0, CORE.x1, h, CORE.z1, { uv: 2 });
  b.boxMinMax('c', CORE.x0, 0, CORE.z0, CORE.x1, h, CORE.z0 + t, { uv: 2 });
  b.boxMinMax('c', CORE.x0, 0, -4.15, CORE.x1, h, -3.85, { uv: 2 });
  b.boxMinMax('c', -1.25, 0, CORE.z0, -0.95, h, -4, { uv: 2 });
  b.boxMinMax('c', 0.95, 0, CORE.z0, 1.25, h, -4, { uv: 2 });
  for (const x of [-3.5, 3.5, -1.1, 1.1]) b.boxMinMax('c', x - 0.12, 0, -4, x + 0.12, h, CORE.z1, { uv: 2 });
  structureGeom = b.build().c;
  return structureGeom;
}

const massingCache = new Map<TemplateId, THREE.BufferGeometry>();

export function getMassing(template: TemplateId): THREE.BufferGeometry {
  let g = massingCache.get(template);
  if (g) return g;
  const layout = getFloorLayout(template);
  const b = new GeoBuilder();
  for (const w of layout.walls) {
    const len = w.to - w.from;
    const mid = (w.from + w.to) / 2;
    if (w.axis === 'x') b.box('m', len, 1.2, w.thickness, mid, 0.6, w.line);
    else b.box('m', w.thickness, 1.2, len, w.line, 0.6, mid);
  }
  g = b.build().m;
  massingCache.set(template, g);
  return g;
}

const unitFillCache = new Map<string, THREE.BufferGeometry>();

export function getUnitFill(template: TemplateId, unitId: string, height = 0.04): THREE.BufferGeometry {
  const key = `${template}:${unitId}:${height}`;
  let g = unitFillCache.get(key);
  if (g) return g;
  const unit = getFloorLayout(template).units.find((u) => u.id === unitId);
  const b = new GeoBuilder();
  for (const room of unit?.rooms ?? []) {
    const r = room.rect;
    b.boxMinMax('f', r.x0 + 0.06, 0.01, r.z0 + 0.06, r.x1 - 0.06, 0.01 + height, r.z1 - 0.06);
  }
  g = b.build().f;
  unitFillCache.set(key, g);
  return g;
}

export function unitOutline(template: TemplateId, unitId: string): Array<[number, number, number, number]> {
  const unit = getFloorLayout(template).units.find((u) => u.id === unitId);
  if (!unit) return [];
  const segs: Array<[number, number, number, number]> = [];
  const rooms = unit.rooms;
  for (const room of rooms) {
    const r = room.rect;
    const sides: Array<{ axis: 'x' | 'z'; line: number; from: number; to: number }> = [
      { axis: 'x', line: r.z0, from: r.x0, to: r.x1 },
      { axis: 'x', line: r.z1, from: r.x0, to: r.x1 },
      { axis: 'z', line: r.x0, from: r.z0, to: r.z1 },
      { axis: 'z', line: r.x1, from: r.z0, to: r.z1 },
    ];
    for (const s of sides) {
      let pieces: Array<[number, number]> = [[s.from, s.to]];
      for (const other of rooms) {
        if (other === room) continue;
        const o = other.rect;
        let ov: [number, number] | null = null;
        if (s.axis === 'x' && (Math.abs(o.z0 - s.line) < 0.01 || Math.abs(o.z1 - s.line) < 0.01) && (Math.abs(o.z0 - s.line) < 0.01) !== (Math.abs(r.z0 - s.line) < 0.01)) {
          ov = [Math.max(s.from, o.x0), Math.min(s.to, o.x1)];
        }
        if (s.axis === 'z' && (Math.abs(o.x0 - s.line) < 0.01 || Math.abs(o.x1 - s.line) < 0.01) && (Math.abs(o.x0 - s.line) < 0.01) !== (Math.abs(r.x0 - s.line) < 0.01)) {
          ov = [Math.max(s.from, o.z0), Math.min(s.to, o.z1)];
        }
        if (!ov || ov[1] - ov[0] < 0.01) continue;
        const next: Array<[number, number]> = [];
        for (const [a, b2] of pieces) {
          if (ov[1] <= a || ov[0] >= b2) next.push([a, b2]);
          else {
            if (ov[0] > a) next.push([a, ov[0]]);
            if (ov[1] < b2) next.push([ov[1], b2]);
          }
        }
        pieces = next;
      }
      for (const [a, b2] of pieces) {
        if (b2 - a < 0.01) continue;
        if (s.axis === 'x') segs.push([a, s.line, b2, s.line]);
        else segs.push([s.line, a, s.line, b2]);
      }
    }
  }
  return segs;
}
