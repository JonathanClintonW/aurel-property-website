import * as THREE from 'three';
import { HALF_D, HALF_W, SLAB_T } from '@/lib/architecture/constants';
import { GeoBuilder } from './builder';
import { addFins, addPiers, FIN_STYLE } from './tower';

export const POOL = { x0: -12, x1: 12, z0: 5.2, z1: 11.4, depth: 1.4 };
export const CROWN_H = 5.2;

export interface RoofGeometry {
  parts: Record<string, THREE.BufferGeometry>;
  water: THREE.BufferGeometry;
}

let cached: RoofGeometry | null = null;

function lounger(b: GeoBuilder, x: number, z: number, rot: number) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
  const [bx, bz] = at(0, 0.2);
  b.box('teak', 0.72, 0.08, 1.5, bx, 0.32, bz, { rotY: rot, uv: 0.8 });
  b.box('cushion', 0.66, 0.08, 1.42, bx, 0.4, bz, { rotY: rot, radius: 0.03 });
  const [rx, rz] = at(0, -0.72);
  b.box('cushion', 0.66, 0.08, 0.62, rx, 0.62, rz, { rotY: rot, rotX: 0.9, radius: 0.03 });
  for (const lx of [-0.3, 0.3]) {
    for (const lz of [-0.4, 0.8]) {
      const [lx2, lz2] = at(lx, lz);
      b.box('metal', 0.04, 0.3, 0.04, lx2, 0.15, lz2);
    }
  }
}

function pergola(b: GeoBuilder, x0: number, z0: number, x1: number, z1: number, h: number) {
  for (const x of [x0, x1]) for (const z of [z0, z1]) b.box('bronze', 0.14, h, 0.14, x, h / 2, z);
  b.boxMinMax('bronze', x0, h - 0.18, z0 - 0.07, x1, h, z0 + 0.07);
  b.boxMinMax('bronze', x0, h - 0.18, z1 - 0.07, x1, h, z1 + 0.07);
  const n = Math.floor((x1 - x0) / 0.32);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i / n) * (x1 - x0);
    b.boxMinMax('teak', x - 0.04, h - 0.02, z0, x + 0.04, h + 0.12, z1, { uv: 0.8 });
  }
}

function olive(b: GeoBuilder, x: number, z: number, y: number, s = 1) {
  b.cylinder('trunk', 0.06 * s, 0.1 * s, 1.4 * s, x, y + 0.7 * s, z, { radial: 8 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    b.sphere('foliage', 0.55 * s, x + Math.cos(a) * 0.45 * s, y + 1.75 * s + (i % 2) * 0.25 * s, z + Math.sin(a) * 0.45 * s, { detail: 1, sy: 0.8 });
  }
  b.sphere('foliage', 0.6 * s, x, y + 2.1 * s, z, { detail: 1, sy: 0.8 });
}

export function getRoof(): RoofGeometry {
  if (cached) return cached;
  const b = new GeoBuilder();
  b.boxMinMax('slab', -HALF_W - 0.25, -SLAB_T, -HALF_D - 0.25, HALF_W + 0.25, 0, HALF_D + 0.25, { uv: 2.4 });
  const deckY = 0.16;
  const deck = (x0: number, z0: number, x1: number, z1: number) => b.boxMinMax('teak', x0, 0, z0, x1, deckY, z1, { uv: 1.6 });
  deck(-15.6, -11.6, 15.6, POOL.z0 - 0.6);
  deck(-15.6, POOL.z0 - 0.6, POOL.x0 - 0.6, 11.6);
  deck(POOL.x1 + 0.6, POOL.z0 - 0.6, 15.6, 11.6);
  b.boxMinMax('stoneLight', POOL.x0 - 0.6, 0, POOL.z0 - 0.6, POOL.x1 + 0.6, deckY + 0.06, POOL.z0, { uv: 1.2 });
  b.boxMinMax('stoneLight', POOL.x0 - 0.6, 0, POOL.z0, POOL.x0, deckY + 0.06, HALF_D, { uv: 1.2 });
  b.boxMinMax('stoneLight', POOL.x1, 0, POOL.z0, POOL.x1 + 0.6, deckY + 0.06, HALF_D, { uv: 1.2 });
  b.boxMinMax('poolTile', POOL.x0, 0, POOL.z0, POOL.x1, 0.02, POOL.z1, { uv: 0.6 });
  b.boxMinMax('poolTile', POOL.x0, 0, POOL.z1, POOL.x1, 0.13, POOL.z1 + 0.05, { uv: 0.6 });
  b.boxMinMax('poolTile', POOL.x0, 0, POOL.z1 + 0.05, POOL.x1, 0.03, HALF_D, { uv: 0.6 });

  for (let i = 0; i < 8; i++) lounger(b, POOL.x0 + 1.4 + i * 3.0, POOL.z0 - 2.2, Math.PI);
  pergola(b, -15.2, -10.8, -6.2, -3.6, 3.0);
  b.box('cushion', 3.4, 0.42, 0.9, -12.2, deckY + 0.21, -9.6, { radius: 0.06 });
  b.box('cushion', 0.9, 0.42, 3.0, -14.4, deckY + 0.21, -7.6, { radius: 0.06 });
  b.box('cushion', 3.4, 0.4, 0.22, -12.2, deckY + 0.62, -10.0, { radius: 0.05 });
  b.box('teak', 1.6, 0.36, 0.9, -11.6, deckY + 0.18, -7.4, { uv: 0.8 });
  b.boxMinMax('stoneDark', -9.4, deckY, -10.9, -6.6, deckY + 0.92, -10.1, { uv: 1 });
  b.boxMinMax('stoneLight', -9.45, deckY + 0.92, -10.95, -6.55, deckY + 0.98, -10.05, { uv: 1 });
  for (const x of [-14.2, 14.2]) {
    pergola(b, x - 1.4, 2.6, x + 1.4, 5.8, 2.7);
    b.box('cushion', 2.0, 0.34, 2.2, x, deckY + 0.24, 4.2, { radius: 0.08 });
    b.box('canvas', 2.6, 0.02, 3.0, x, 2.86, 4.2);
  }
  b.boxMinMax('stoneDark', -4.8, 0, -HALF_D - 0.05, 4.8, 4.4, -5.0, { uv: 2.4 });
  b.boxMinMax('bronze', -4.6, 4.4, -11.8, 4.6, 4.5, -5.2);
  for (let i = 0; i < 12; i++) b.boxMinMax('bronze', -4.6 + i * 0.84, 1.2, -5.04, -4.6 + i * 0.84 + 0.06, 3.8, -4.96);
  const bed = (x0: number, z0: number, x1: number, z1: number) => {
    b.boxMinMax('stoneDark', x0, 0, z0, x1, 0.7, z1, { uv: 1.2 });
    b.boxMinMax('soil', x0 + 0.08, 0.6, z0 + 0.08, x1 - 0.08, 0.66, z1 - 0.08);
  };
  bed(12.6, -11.4, 15.4, -1.4);
  bed(-15.4, -2.6, -12.6, 1.6);
  bed(5.4, -11.4, 11.6, -9.2);
  olive(b, 14.0, -9.6, 0.66, 1.1);
  olive(b, 14.0, -5.4, 0.66, 0.95);
  olive(b, 14.0, -2.6, 0.66, 0.8);
  olive(b, -14.0, -0.4, 0.66, 0.9);
  olive(b, 8.4, -10.3, 0.66, 1.0);
  for (let i = 0; i < 26; i++) {
    const x = 12.9 + (i % 3) * 0.9;
    const z = -11 + Math.floor(i / 3) * 1.1;
    b.sphere('foliage', 0.28 + (i % 4) * 0.05, x, 0.86, z, { detail: 1, sy: 0.7 });
  }

  const pr = 0.04;
  const parapet = (x0: number, z0: number, x1: number, z1: number) => {
    b.boxMinMax('railGlass', x0, 0, z0, x1, 1.25, z1);
    b.boxMinMax('bronze', x0 - pr, 1.22, z0 - pr, x1 + pr, 1.28, z1 + pr);
  };
  parapet(-HALF_W - 0.02, -HALF_D, -HALF_W + 0.02, HALF_D);
  parapet(HALF_W - 0.02, -HALF_D, HALF_W + 0.02, HALF_D);
  parapet(-HALF_W, -HALF_D - 0.02, HALF_W, -HALF_D + 0.02);
  parapet(-HALF_W, HALF_D - 0.02, POOL.x0, HALF_D + 0.02);
  parapet(POOL.x1, HALF_D - 0.02, HALF_W, HALF_D + 0.02);
  b.boxMinMax('railGlass', POOL.x0, 0, HALF_D + 0.06, POOL.x1, 1.0, HALF_D + 0.1);

  addPiers(b, -SLAB_T, CROWN_H, 'stone');
  addFins(b, { ...FIN_STYLE.C, regular: 0.4, deep: 1.0 }, -SLAB_T, CROWN_H, 'bronze');
  const ring = (inset: number, y: number, h: number) => {
    b.boxMinMax('bronze', -HALF_W - inset, y, HALF_D + inset - 0.1, HALF_W + inset, y + h, HALF_D + inset);
    b.boxMinMax('bronze', -HALF_W - inset, y, -HALF_D - inset, HALF_W + inset, y + h, -HALF_D - inset + 0.1);
    b.boxMinMax('bronze', HALF_W + inset - 0.1, y, -HALF_D - inset, HALF_W + inset, y + h, HALF_D + inset);
    b.boxMinMax('bronze', -HALF_W - inset, y, -HALF_D - inset, -HALF_W - inset + 0.1, y + h, HALF_D + inset);
  };
  ring(0.9, CROWN_H - 0.22, 0.22);
  for (let i = 0; i < 18; i++) {
    const x = POOL.x0 + 0.6 + i * 1.3;
    b.box('poolLight', 0.16, 0.02, 0.06, x, 0.03, POOL.z0 + 0.25);
  }

  const water = new THREE.PlaneGeometry(POOL.x1 - POOL.x0, POOL.z1 - POOL.z0 + 0.05);
  water.rotateX(-Math.PI / 2);
  water.translate((POOL.x0 + POOL.x1) / 2, 0.125, (POOL.z0 + POOL.z1 + 0.05) / 2);

  cached = { parts: b.build(), water };
  return cached;
}
