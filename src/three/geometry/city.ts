import { CITY_ROADS_X, CITY_ROADS_Z, ROADS } from './site';

export interface CityBox {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  tone: number;
}

export interface CityData {
  near: CityBox[];
  far: CityBox[];
  hills: Array<{ x: number; z: number; rx: number; ry: number; rz: number }>;
}

export const CITY_TONES = ['#9c978d', '#7c7974', '#aaa49a', '#5f6366', '#8d8578', '#54595c', '#b3ada2', '#6c675f'];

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

export function buildCity(density = 1, seed = 99): CityData {
  const rand = seeded(seed);
  const near: CityBox[] = [];
  const xs = [-620, ...CITY_ROADS_X, 620];
  const zs = [-620, ...CITY_ROADS_Z, ROADS.south.z0 - 2];
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const bx0 = xs[i] + 11;
      const bx1 = xs[i + 1] - 11;
      const bz0 = zs[j] + 11;
      const bz1 = zs[j + 1] - 11;
      if (bx1 - bx0 < 20 || bz1 - bz0 < 20) continue;
      const cx = (bx0 + bx1) / 2;
      const cz = (bz0 + bz1) / 2;
      if (Math.abs(cx) < 80 && cz > -70) continue;
      const dist = Math.hypot(cx, cz);
      const nx = Math.max(1, Math.round((bx1 - bx0) / 34));
      const nz = Math.max(1, Math.round((bz1 - bz0) / 34));
      for (let a = 0; a < nx; a++) {
        for (let c = 0; c < nz; c++) {
          if (rand() > density * (dist < 260 ? 0.92 : 0.8)) continue;
          const lw = (bx1 - bx0) / nx;
          const ld = (bz1 - bz0) / nz;
          const w = lw * (0.62 + rand() * 0.3);
          const d = ld * (0.62 + rand() * 0.3);
          const x = bx0 + lw * (a + 0.5) + (rand() - 0.5) * (lw - w) * 0.6;
          const z = bz0 + ld * (c + 0.5) + (rand() - 0.5) * (ld - d) * 0.6;
          let h = dist < 200 ? 7 + rand() * 15 : dist < 380 ? 10 + rand() * 30 : 14 + rand() * 44;
          if (dist > 320 && rand() < 0.07) h = 60 + rand() * 50;
          near.push({ x, z, w, d, h: Math.round(h / 3.2) * 3.2, tone: Math.floor(rand() * CITY_TONES.length) });
        }
      }
    }
  }
  const far: CityBox[] = [];
  const farCount = Math.round(150 * density);
  for (let i = 0; i < farCount; i++) {
    const x = -1500 + rand() * 3000;
    const z = 920 + rand() * 260;
    const central = Math.exp(-Math.pow(x / 700, 2));
    const h = 14 + rand() * 40 + central * rand() * 120;
    far.push({ x, z, w: 18 + rand() * 40, d: 18 + rand() * 30, h, tone: Math.floor(rand() * CITY_TONES.length) });
  }
  const hills = [
    { x: -900, z: -1300, rx: 700, ry: 190, rz: 380 },
    { x: -150, z: -1500, rx: 800, ry: 260, rz: 420 },
    { x: 700, z: -1250, rx: 650, ry: 170, rz: 360 },
    { x: 1500, z: -700, rx: 520, ry: 140, rz: 460 },
    { x: -1600, z: -500, rx: 520, ry: 120, rz: 420 },
  ];
  return { near, far, hills };
}
