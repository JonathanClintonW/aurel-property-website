import * as THREE from 'three';
import { HALF_D, HALF_W, LOBBY_H, SLAB_T } from '@/lib/architecture/constants';
import { GeoBuilder } from './builder';
import { addPiers } from './tower';

export const PAVILION = { x0: HALF_W, x1: 38, z0: -10, z1: 8, h: 5.0 };
export const LOBBY_GLASS = { x: HALF_W - 1.2, z: HALF_D - 1.2 };

export interface PodiumPart {
  shell: Record<string, THREE.BufferGeometry>;
  props: Record<string, THREE.BufferGeometry>;
}

export interface PodiumGeometry {
  lobby: PodiumPart;
  west: PodiumPart;
  east: PodiumPart;
  westGlass: THREE.BufferGeometry;
  eastGlass: THREE.BufferGeometry;
  lobbyGlass: THREE.BufferGeometry;
  plunge: THREE.BufferGeometry;
}

let cached: PodiumGeometry | null = null;

function glassWall(list: THREE.BufferGeometry[], x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const g = new THREE.PlaneGeometry(len, y1 - y0);
  const ang = Math.atan2(z1 - z0, x1 - x0);
  g.rotateY(-ang);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  list.push(g);
}

function mullions(b: GeoBuilder, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, step: number, slot = 'bronze', depth = 0.12) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / step));
  const alongX = Math.abs(z1 - z0) < 0.001;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const z = z0 + (z1 - z0) * t;
    b.box(slot, alongX ? 0.06 : depth, y1 - y0, alongX ? depth : 0.06, x, (y0 + y1) / 2, z);
  }
  b.boxMinMax(slot, Math.min(x0, x1) - 0.03, y0, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, y0 + 0.08, Math.max(z0, z1) + 0.03);
  b.boxMinMax(slot, Math.min(x0, x1) - 0.03, y1 - 0.1, Math.min(z0, z1) - 0.03, Math.max(x0, x1) + 0.03, y1, Math.max(z0, z1) + 0.03);
}

function sofa(b: GeoBuilder, x: number, z: number, rot: number, len = 2.4, slot = 'fabric') {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const p = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
  let [px, pz] = p(0, 0);
  b.box(slot, len, 0.42, 0.95, px, 0.21, pz, { rotY: rot, radius: 0.05 });
  [px, pz] = p(0, -0.38);
  b.box(slot, len, 0.42, 0.2, px, 0.62, pz, { rotY: rot, radius: 0.06 });
  for (const sx of [-1, 1]) {
    [px, pz] = p(sx * (len / 2 - 0.1), 0);
    b.box(slot, 0.2, 0.62, 0.95, px, 0.31, pz, { rotY: rot, radius: 0.05 });
  }
}

function chair(b: GeoBuilder, x: number, z: number, rot: number, slot = 'fabric') {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  b.box(slot, 0.8, 0.4, 0.8, x, 0.2, z, { rotY: rot, radius: 0.06 });
  b.box(slot, 0.8, 0.45, 0.18, x - 0.31 * s, 0.6, z - 0.31 * c, { rotY: rot, radius: 0.06 });
}

function table(b: GeoBuilder, x: number, z: number, w: number, d: number, h: number, top = 'woodDark', leg = 'bronze') {
  b.box(top, w, 0.05, d, x, h - 0.025, z, { uv: 1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(leg, 0.05, h - 0.05, 0.05, x + sx * (w / 2 - 0.12), (h - 0.05) / 2, z + sz * (d / 2 - 0.12));
}

function indoorTree(b: GeoBuilder, x: number, z: number, s = 1) {
  b.cylinder('stoneDark', 0.55 * s, 0.45 * s, 0.7 * s, x, 0.35 * s, z, { radial: 16 });
  b.cylinder('trunk', 0.05 * s, 0.08 * s, 2.0 * s, x, 1.6 * s, z, { radial: 8 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.sphere('foliage', 0.55 * s, x + Math.cos(a) * 0.5 * s, 2.7 * s + (i % 2) * 0.3 * s, z + Math.sin(a) * 0.5 * s, { detail: 1 });
  }
}

function buildLobby(glass: THREE.BufferGeometry[]): PodiumPart {
  const b = new GeoBuilder();
  const p = new GeoBuilder();
  const top = LOBBY_H - SLAB_T;
  const gx = LOBBY_GLASS.x;
  const gz = LOBBY_GLASS.z;
  b.boxMinMax('floorStone', -HALF_W - 0.2, -0.05, -HALF_D - 0.2, HALF_W + 0.2, 0.05, HALF_D + 0.2, { uv: 2.4 });
  b.boxMinMax('ceiling', -HALF_W - 0.25, top - 0.06, -HALF_D - 0.25, HALF_W + 0.25, top, HALF_D + 0.25, { uv: 3 });
  for (let x = -12; x <= 12; x += 2.4) for (let z = -8.4; z <= 9.6; z += 2.4) b.cylinder('lights', 0.09, 0.09, 0.02, x, top - 0.07, z, { radial: 12 });
  addPiers(b, 0.05, top, 'stone');
  for (const x of [-9.6, -3.2, 3.2, 9.6]) b.cylinder('stone', 0.4, 0.4, top - 0.05, x, (top + 0.05) / 2, HALF_D - 0.4, { radial: 28, uv: 2 });
  for (const z of [-4.8, 4.8]) for (const x of [-HALF_W + 0.4, HALF_W - 0.4]) b.cylinder('stone', 0.4, 0.4, top - 0.05, x, (top + 0.05) / 2, z, { radial: 28, uv: 2 });
  const walls: Array<[number, number, number, number]> = [
    [-gx, gz, -1.7, gz],
    [1.7, gz, gx, gz],
    [gx, -gz, gx, gz],
    [-gx, -gz, -gx, gz],
    [-gx, -gz, -4.8, -gz],
    [4.8, -gz, gx, -gz],
  ];
  for (const [x0, z0, x1, z1] of walls) {
    glassWall(glass, x0, z0, x1, z1, 0.05, top - 0.1);
    mullions(b, x0, z0, x1, z1, 0.05, top - 0.1, 2.4);
  }
  glassWall(glass, -1.7, gz + 1.6, 1.7, gz + 1.6, 0.05, 3.0);
  b.boxMinMax('bronze', -1.75, 2.95, gz, 1.75, 3.1, gz + 1.65);
  b.boxMinMax('bronze', -1.75, 0.05, gz, -1.65, 3.0, gz + 1.65);
  b.boxMinMax('bronze', 1.65, 0.05, gz, 1.75, 3.0, gz + 1.65);
  glassWall(glass, -1.7, gz, -1.7, gz + 1.6, 0.05, 3.0);
  glassWall(glass, 1.7, gz, 1.7, gz + 1.6, 0.05, 3.0);
  b.boxMinMax('ceiling', -1.75, 3.0, gz, 1.75, top - 0.1, gz + 0.2);
  b.cylinder('glassFrame', 0.04, 0.04, 2.9, 0, 1.5, gz + 0.8, { radial: 8 });

  b.boxMinMax('woodDark', -4.5, 0.05, -1.5, 4.5, top - 0.06, -1.2, { uv: 2 });
  for (let i = 0; i < 30; i++) b.boxMinMax('wood', -4.45 + i * 0.3, 0.05, -1.2, -4.45 + i * 0.3 + 0.12, top - 0.06, -1.08, { uv: 1.5 });
  p.boxMinMax('stone', -2.2, 0.05, 2.6, 2.2, 1.05, 3.5, { uv: 1.5 });
  p.boxMinMax('stoneLight', -2.3, 1.05, 2.5, 2.3, 1.12, 3.6, { uv: 1.5 });
  p.boxMinMax('bronze', -2.2, 0.05, 3.5, 2.2, 0.12, 3.52);
  for (const sx of [-1, 1]) {
    const cx = sx * 8.6;
    p.box('rug', 5.2, 0.015, 4.2, cx, 0.06, 5.0);
    sofa(p, cx, 3.6, 0, 2.8);
    chair(p, cx - 1.8, 5.6, Math.PI * 0.75);
    chair(p, cx + 1.8, 5.6, -Math.PI * 0.75);
    p.cylinder('stoneLight', 0.6, 0.6, 0.38, cx, 0.24, 5.2, { radial: 28 });
    indoorTree(p, sx * 12.6, 8.4, 1.05);
    indoorTree(p, sx * 12.6, -7.8, 0.9);
  }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const r = 0.6 + (i % 3) * 0.55;
    const y = 4.3 + (i % 4) * 0.4;
    p.sphere('glow', 0.22 + (i % 3) * 0.06, Math.cos(a) * r, y, 5.6 + Math.sin(a) * r, { detail: 2 });
    p.cylinder('bronze', 0.006, 0.006, top - y, Math.cos(a) * r, (top + y) / 2, 5.6 + Math.sin(a) * r, { radial: 4 });
  }
  b.boxMinMax('canopy', -9.2, 4.9, HALF_D + 0.2, 9.2, 5.3, 21.2, { uv: 2 });
  b.boxMinMax('bronze', -9.25, 4.86, 21.1, 9.25, 5.34, 21.25);
  b.boxMinMax('bronze', -9.25, 4.86, HALF_D + 0.2, -9.1, 5.34, 21.25);
  b.boxMinMax('bronze', 9.1, 4.86, HALF_D + 0.2, 9.25, 5.34, 21.25);
  for (let x = -7.8; x <= 7.8; x += 2.6) for (let z = 13.6; z <= 20; z += 2.2) b.cylinder('lights', 0.09, 0.09, 0.02, x, 4.89, z, { radial: 12 });
  for (const x of [-8.2, 8.2]) b.cylinder('bronze', 0.12, 0.12, 4.9, x, 2.45, 20.4, { radial: 12 });
  return { shell: b.build(), props: p.build() };
}

function pavilion(side: 1 | -1, glass: THREE.BufferGeometry[]): PodiumPart {
  const b = new GeoBuilder();
  const p = new GeoBuilder();
  const X = (v: number) => side * v;
  const xa = PAVILION.x0;
  const xb = PAVILION.x1;
  const { z0, z1, h } = PAVILION;
  b.boxMinMax('floorStone', Math.min(X(xa), X(xb)), -0.05, z0, Math.max(X(xa), X(xb)), 0.06, z1, { uv: 2.4 });
  b.boxMinMax('slab', Math.min(X(xa), X(xb + 0.6)), h - 0.4, z0 - 0.6, Math.max(X(xa), X(xb + 0.6)), h, z1 + 0.6, { uv: 2.4 });
  b.boxMinMax('ceiling', Math.min(X(xa), X(xb)), h - 0.42, z0, Math.max(X(xa), X(xb)), h - 0.4, z1, { uv: 3 });
  b.boxMinMax('roofGrass', Math.min(X(xa + 0.4), X(xb + 0.2)), h, z0 - 0.3, Math.max(X(xa + 0.4), X(xb + 0.2)), h + 0.08, z1 + 0.3, { uv: 4 });
  b.boxMinMax('bronze', Math.min(X(xa), X(xb + 0.6)), h - 0.45, z1 + 0.55, Math.max(X(xa), X(xb + 0.6)), h + 0.12, z1 + 0.62);
  b.boxMinMax('bronze', Math.min(X(xa), X(xb + 0.6)), h - 0.45, z0 - 0.62, Math.max(X(xa), X(xb + 0.6)), h + 0.12, z0 - 0.55);
  b.boxMinMax('stone', Math.min(X(xb - 0.5), X(xb)), 0, z0, Math.max(X(xb - 0.5), X(xb)), h - 0.4, z1, { uv: 2.4 });
  for (let x = xa + 2; x <= xb - 2; x += 3.2) {
    for (let z = z0 + 2; z <= z1 - 1; z += 3) b.cylinder('lights', 0.08, 0.08, 0.02, X(x), h - 0.43, z, { radial: 10 });
  }
  const walls: Array<[number, number, number, number]> = [
    [X(xa), z1, X(xb - 0.5), z1],
    [X(xa), z0, X(xb - 0.5), z0],
  ];
  for (const [ax, az, bx, bz] of walls) {
    glassWall(glass, ax, az, bx, bz, 0.06, h - 0.42);
    mullions(b, ax, az, bx, bz, 0.06, h - 0.42, 1.6, 'bronze', 0.4);
  }
  glassWall(glass, X(xa + 0.2), -1, X(xb - 0.5), -1, 0.06, h - 0.42);
  mullions(b, X(xa + 0.2), -1, X(xb - 0.5), -1, 0.06, h - 0.42, 3.2, 'metal', 0.06);

  if (side < 0) {
    p.box('rug', 6.4, 0.015, 4.4, X(23.2), 0.07, 3.8);
    sofa(p, X(23.2), 2.0, 0, 3.0, 'fabricDark');
    chair(p, X(21.0), 4.6, Math.PI * 0.7, 'leather');
    chair(p, X(25.4), 4.6, -Math.PI * 0.7, 'leather');
    p.box('stoneLight', 1.6, 0.36, 0.9, X(23.2), 0.25, 3.8, { uv: 1 });
    p.boxMinMax('stoneDark', Math.min(X(19.4), X(27.0)), 0.06, 6.9, Math.max(X(19.4), X(27.0)), 3.4, 7.6, { uv: 1.5 });
    p.boxMinMax('fire', Math.min(X(21.8), X(24.6)), 0.5, 6.85, Math.max(X(21.8), X(24.6)), 1.0, 6.9);
    p.boxMinMax('woodDark', Math.min(X(29.6), X(36.6)), 0.06, 6.6, Math.max(X(29.6), X(36.6)), 1.05, 7.4, { uv: 1 });
    p.boxMinMax('stoneLight', Math.min(X(29.5), X(36.7)), 1.05, 6.5, Math.max(X(29.5), X(36.7)), 1.12, 7.5, { uv: 1 });
    table(p, X(32.6), 2.6, 4.4, 1.2, 0.76);
    for (let i = 0; i < 6; i++) {
      for (const sz of [-1, 1]) chair(p, X(30.8 + i * 0.72), 2.6 + sz * 0.95, sz > 0 ? Math.PI : 0, 'fabric');
    }
    for (let i = 0; i < 3; i++) {
      const cz = -8.4 + i * 2.4;
      p.box('wood', 5.6, 0.05, 1.2, X(24), 0.74, cz, { uv: 1 });
      for (const sx of [-2.6, 2.6]) p.box('metal', 0.06, 0.72, 1.1, X(24 + sx), 0.37, cz);
      for (let k = 0; k < 4; k++) for (const sz of [-1, 1]) chair(p, X(22 + k * 1.35), cz + sz * 0.75, sz > 0 ? Math.PI : 0, 'fabricDark');
      for (let k = 0; k < 4; k++) p.cylinder('glow', 0.12, 0.18, 0.2, X(22 + k * 1.35), 2.6, cz, { radial: 12 });
    }
    for (const mz of [-8.6, -4.6]) {
      glassWall(glass, X(30.2), mz, X(34.6), mz, 0.06, 2.9);
      glassWall(glass, X(30.2), mz + 3.2, X(34.6), mz + 3.2, 0.06, 2.9);
      glassWall(glass, X(30.2), mz, X(30.2), mz + 3.2, 0.06, 2.9);
      p.boxMinMax('metal', Math.min(X(30.2), X(34.6)), 2.85, mz, Math.max(X(30.2), X(34.6)), 2.95, mz + 3.2);
      table(p, X(32.4), mz + 1.6, 2.4, 1.1, 0.74, 'stoneLight', 'metal');
    }
    for (let i = 0; i < 3; i++) p.boxMinMax('woodDark', Math.min(X(35.6), X(37.3)), 0.06, -9.6 + i * 1.6, Math.max(X(35.6), X(37.3)), 2.3, -8.3 + i * 1.6, { uv: 1 });
  } else {
    for (let i = 0; i < 6; i++) {
      const x = X(19.4 + i * 1.5);
      p.box('rubber', 0.8, 0.18, 1.9, x, 0.15, 5.8);
      p.box('metal', 0.7, 1.2, 0.08, x, 0.7, 6.8);
      p.box('screen', 0.5, 0.32, 0.04, x, 1.3, 6.78);
    }
    for (let i = 0; i < 2; i++) {
      const x = X(30.5 + i * 3.4);
      p.boxMinMax('metal', x - 0.9, 0.06, 1.0, x - 0.82, 2.4, 1.08);
      p.boxMinMax('metal', x + 0.82, 0.06, 1.0, x + 0.9, 2.4, 1.08);
      p.boxMinMax('metal', x - 0.9, 2.3, 1.0, x + 0.9, 2.38, 1.08);
      p.cylinder('metal', 0.02, 0.02, 2.0, x, 1.6, 1.4, { rotZ: Math.PI / 2, radial: 8 });
      p.box('rubber', 0.5, 0.42, 1.3, x, 0.27, 2.6);
    }
    p.box('rubber', 6.6, 0.02, 4.6, X(23), 0.07, 1.6);
    for (let i = 0; i < 5; i++) p.box('fabricDark', 0.62, 0.02, 1.85, X(21 + i * 1.1), 0.09, 1.6);
    p.boxMinMax('poolTile', Math.min(X(19.4), X(25.4)), 0.06, -9.0, Math.max(X(19.4), X(25.4)), 0.5, -4.0, { uv: 0.6 });
    p.boxMinMax('wood', Math.min(X(28.4), X(32.6)), 0.06, -9.4, Math.max(X(28.4), X(32.6)), 2.7, -6.0, { uv: 0.8 });
    p.boxMinMax('glow', Math.min(X(29.6), X(31.4)), 0.4, -6.0, Math.max(X(29.6), X(31.4)), 2.2, -5.96);
    for (let i = 0; i < 3; i++) {
      const x = X(34.2);
      p.box('wood', 0.75, 0.3, 1.9, x, 0.25, -8.6 + i * 2.2, { uv: 0.8 });
      p.box('fabric', 0.7, 0.08, 1.8, x, 0.44, -8.6 + i * 2.2, { radius: 0.03 });
    }
    indoorTree(p, X(27.0), -3.0, 0.8);
  }
  return { shell: b.build(), props: p.build() };
}

export function getPodium(): PodiumGeometry {
  if (cached) return cached;
  const lobbyGlassParts: THREE.BufferGeometry[] = [];
  const westGlassParts: THREE.BufferGeometry[] = [];
  const eastGlassParts: THREE.BufferGeometry[] = [];
  const lobby = buildLobby(lobbyGlassParts);
  const west = pavilion(-1, westGlassParts);
  const east = pavilion(1, eastGlassParts);
  const merge = (parts: THREE.BufferGeometry[]) => {
    const b = new GeoBuilder();
    for (const p of parts) b.add('g', p, 0, 0, 0);
    return b.build().g;
  };
  const plunge = new THREE.PlaneGeometry(5.6, 4.6);
  plunge.rotateX(-Math.PI / 2);
  plunge.translate(22.4, 0.44, -6.5);
  cached = {
    lobby,
    west,
    east,
    lobbyGlass: merge(lobbyGlassParts),
    westGlass: merge(westGlassParts),
    eastGlass: merge(eastGlassParts),
    plunge,
  };
  return cached;
}
