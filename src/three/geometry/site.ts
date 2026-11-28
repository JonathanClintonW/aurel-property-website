import * as THREE from 'three';
import { SITE } from '@/lib/architecture/constants';
import { GeoBuilder } from './builder';

export interface TreeSpec {
  x: number;
  z: number;
  s: number;
  kind: 'round' | 'column' | 'palm';
  y?: number;
}

export interface Lane {
  axis: 'x' | 'z';
  line: number;
  dir: 1 | -1;
  from: number;
  to: number;
}

export interface SiteGeometry {
  parts: Record<string, THREE.BufferGeometry>;
  trees: TreeSpec[];
  lanes: Lane[];
  reflecting: THREE.BufferGeometry;
}

export const ROADS = {
  south: { z0: 58, z1: 72 },
  north: { z0: -70, z1: -56 },
  west: { x0: -80, x1: -66 },
  east: { x0: 66, x1: 80 },
};
export const PROMENADE = { z0: 72, z1: 94 };
export const SEAWALL_Z = 94;
export const CITY_ROADS_X = [-543, -449, -355, -261, -167, -73, 73, 167, 261, 355, 449, 543];
export const CITY_ROADS_Z = [-439, -345, -251, -157, -63];
const ROAD_W = 14;
const EXTENT = 620;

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

function bench(b: GeoBuilder, x: number, z: number, rot: number) {
  b.box('teak', 1.8, 0.06, 0.5, x, 0.45, z, { rotY: rot, uv: 0.8 });
  b.box('teak', 1.8, 0.4, 0.06, x - Math.sin(rot) * 0.24, 0.68, z - Math.cos(rot) * 0.24, { rotY: rot, uv: 0.8 });
  for (const s of [-0.75, 0.75]) b.box('metalDark', 0.06, 0.45, 0.46, x + Math.cos(rot) * s, 0.22, z - Math.sin(rot) * s, { rotY: rot });
}

function lamp(b: GeoBuilder, x: number, z: number, h = 4.2) {
  b.cylinder('metalDark', 0.05, 0.07, h, x, h / 2, z, { radial: 8 });
  b.box('lampHead', 0.18, 0.5, 0.18, x, h + 0.15, z);
}

function bollard(b: GeoBuilder, x: number, z: number) {
  b.cylinder('metalDark', 0.09, 0.09, 0.8, x, 0.4, z, { radial: 10 });
  b.cylinder('lampHead', 0.092, 0.092, 0.1, x, 0.7, z, { radial: 10 });
}

function hedge(b: GeoBuilder, x0: number, z0: number, x1: number, z1: number, h = 1.1) {
  b.boxMinMax('hedge', x0, 0, z0, x1, h, z1, { radius: 0.25, segments: 2 });
}

export function buildSite(seed = 7): SiteGeometry {
  const b = new GeoBuilder();
  const rand = seeded(seed);
  const trees: TreeSpec[] = [];

  b.plane('ground', EXTENT * 4, SEAWALL_Z + 1400, 0, -0.08, (SEAWALL_Z - 1400) / 2, { uv: 8 });
  b.plane('grass', SITE.x1 - SITE.x0, SITE.z1 - SITE.z0, (SITE.x0 + SITE.x1) / 2, 0.0, (SITE.z0 + SITE.z1) / 2, { uv: 6 });

  const road = (x0: number, z0: number, x1: number, z1: number) => b.boxMinMax('asphalt', x0, -0.06, z0, x1, 0.0, z1, { uv: 10 });
  road(-EXTENT, ROADS.south.z0, EXTENT, ROADS.south.z1);
  road(-EXTENT, ROADS.north.z0, EXTENT, ROADS.north.z1);
  for (const x of CITY_ROADS_X) road(x - ROAD_W / 2, -EXTENT, x + ROAD_W / 2, ROADS.south.z0);
  for (const z of CITY_ROADS_Z) if (z !== -63) road(-EXTENT, z - ROAD_W / 2, EXTENT, z + ROAD_W / 2);
  const dash = (axis: 'x' | 'z', line: number, from: number, to: number) => {
    for (let p = from; p < to; p += 9) {
      if (axis === 'x') b.boxMinMax('paint', p, 0.0, line - 0.08, p + 4.5, 0.012, line + 0.08);
      else b.boxMinMax('paint', line - 0.08, 0.0, p, line + 0.08, 0.012, p + 4.5);
    }
  };
  dash('x', 65, -EXTENT, EXTENT);
  dash('x', -63, -EXTENT, EXTENT);
  for (const x of CITY_ROADS_X) dash('z', x, -EXTENT, 56);
  for (let i = 0; i < 8; i++) {
    b.boxMinMax('paint', -6 + i * 1.6, 0.0, ROADS.south.z0 + 1, -5.2 + i * 1.6, 0.012, ROADS.south.z1 - 1);
  }

  const walk = (x0: number, z0: number, x1: number, z1: number, y = 0.12) => b.boxMinMax('pavers', x0, 0, z0, x1, y, z1, { uv: 3.2 });
  walk(SITE.x0, SITE.z1 - 4, SITE.x1, SITE.z1);
  walk(SITE.x0, SITE.z0, SITE.x1, SITE.z0 + 4);
  walk(SITE.x0, SITE.z0, SITE.x0 + 2, SITE.z1);
  walk(SITE.x1 - 2, SITE.z0, SITE.x1, SITE.z1);
  b.boxMinMax('curb', SITE.x0 - 0.3, 0, SITE.z1 - 0.15, SITE.x1 + 0.3, 0.16, SITE.z1 + 0.15);
  b.boxMinMax('curb', SITE.x0 - 0.3, 0, SITE.z0 - 0.15, SITE.x1 + 0.3, 0.16, SITE.z0 + 0.15);

  b.boxMinMax('pavers', -EXTENT, 0, PROMENADE.z0, EXTENT, 0.14, PROMENADE.z1, { uv: 3.2 });
  b.boxMinMax('curb', -EXTENT, 0, PROMENADE.z0 - 0.15, EXTENT, 0.18, PROMENADE.z0 + 0.15);
  b.boxMinMax('stoneDark', -EXTENT, -2.2, PROMENADE.z1 - 0.4, EXTENT, 0.18, PROMENADE.z1, { uv: 3 });
  b.boxMinMax('metalDark', -EXTENT, 0.9, PROMENADE.z1 - 0.3, EXTENT, 0.96, PROMENADE.z1 - 0.24);
  for (let x = -300; x <= 300; x += 22) {
    lamp(b, x, PROMENADE.z1 - 3, 5);
    trees.push({ x: x + 11, z: PROMENADE.z0 + 6, s: 0.9 + rand() * 0.3, kind: 'palm' });
    if (Math.abs(x) < 200) bench(b, x + 5, PROMENADE.z1 - 5, 0);
  }

  const drive = (x0: number, z0: number, x1: number, z1: number) => b.boxMinMax('drive', x0, 0, z0, x1, 0.13, z1, { uv: 2.4 });
  drive(-25, 13.4, 25, 21.6);
  drive(17.4, 21.6, 25, SITE.z1);
  drive(-25, 21.6, -17.4, SITE.z1);
  walk(-17.4, 12.0, 17.4, 13.4, 0.1);
  b.boxMinMax('curb', -17.4, 0, 21.6, -16.9, 0.16, SITE.z1 - 4);
  b.boxMinMax('curb', 16.9, 0, 21.6, 17.4, 0.16, SITE.z1 - 4);
  b.boxMinMax('curb', -16.9, 0, 21.6, 16.9, 0.16, 22.1);

  b.boxMinMax('stoneLight', -7.2, 0, 25.2, 7.2, 0.36, 45.6, { uv: 1.6 });
  b.boxMinMax('poolTile', -6.4, 0.2, 26, 6.4, 0.3, 44.8, { uv: 0.8 });
  const reflecting = new THREE.PlaneGeometry(12.8, 18.8);
  reflecting.rotateX(-Math.PI / 2);
  reflecting.translate(0, 0.33, 35.4);
  b.boxMinMax('bronze', -0.5, 0.36, 47.2, 0.5, 2.6, 47.6);
  b.add('bronze', new THREE.TorusGeometry(1.6, 0.14, 12, 48), 0, 3.8, 47.4);
  b.boxMinMax('stoneLight', -1.4, 0, 46.6, 1.4, 0.5, 48.2, { uv: 1 });
  for (const sx of [-1, 1]) {
    hedge(b, sx * 8.4, 24.2, sx * 9.4, 46.6, 0.9);
    hedge(b, sx * 15.6, 23, sx * 16.4, 52, 1.2);
    bench(b, sx * 11.6, 31, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    bench(b, sx * 11.6, 39, sx > 0 ? -Math.PI / 2 : Math.PI / 2);
    for (let z = 26; z <= 50; z += 6) trees.push({ x: sx * 13.2, z, s: 0.8 + rand() * 0.15, kind: 'column' });
    for (let z = 24; z <= 52; z += 7) bollard(b, sx * 17.9, z);
    lamp(b, sx * 26, 18, 4.6);
    lamp(b, sx * 26, 36, 4.6);
    walk(sx > 0 ? 25 : -38, 8.2, sx > 0 ? 38 : -25, 12.0, 0.1);
    walk(sx > 0 ? 16 : -17.4, 8.2, sx > 0 ? 17.4 : -16, 13.4, 0.1);
  }
  walk(-2, 45.6, 2, SITE.z1 - 4, 0.1);

  const play = { x: -46, z: 38 };
  b.cylinder('playSurface', 10, 10, 0.08, play.x, 0.04, play.z, { radial: 48 });
  b.cylinder('sand', 2.6, 2.6, 0.12, play.x + 5.4, 0.07, play.z + 3.6, { radial: 28 });
  b.boxMinMax('teak', play.x - 2.6, 0, play.z - 2.6, play.x + 0.2, 1.6, play.z - 2.4, { uv: 1 });
  for (const [dx, dz] of [[-2.6, -2.6], [0.2, -2.6], [-2.6, 0.2], [0.2, 0.2]]) b.box('playColor', 0.16, 3.4, 0.16, play.x + dx, 1.7, play.z + dz);
  b.boxMinMax('teak', play.x - 2.7, 1.5, play.z - 2.7, play.x + 0.3, 1.62, play.z + 0.3, { uv: 1 });
  b.add('playColor2', new THREE.ConeGeometry(2.3, 1.4, 4), play.x - 1.2, 4.1, play.z - 1.2, { rotY: Math.PI / 4 });
  b.box('playColor2', 0.9, 0.06, 3.6, play.x + 1.6, 0.85, play.z - 1.2, { rotX: 0.42 });
  b.boxMinMax('playColor', play.x - 1.6, 0, play.z + 0.2, play.x - 1.0, 1.5, play.z + 1.8);
  const sw = { x: play.x - 1, z: play.z + 6 };
  for (const dx of [-2.6, 2.6]) {
    b.box('metalDark', 0.1, 2.9, 0.1, sw.x + dx, 1.4, sw.z - 0.7, { rotX: 0.24 });
    b.box('metalDark', 0.1, 2.9, 0.1, sw.x + dx, 1.4, sw.z + 0.7, { rotX: -0.24 });
  }
  b.box('metalDark', 5.4, 0.1, 0.1, sw.x, 2.8, sw.z);
  for (const dx of [-1.2, 1.2]) {
    b.box('rope', 0.03, 2.2, 0.03, sw.x + dx - 0.25, 1.7, sw.z);
    b.box('rope', 0.03, 2.2, 0.03, sw.x + dx + 0.25, 1.7, sw.z);
    b.box('playColor', 0.6, 0.05, 0.25, sw.x + dx, 0.58, sw.z);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    bench(b, play.x + Math.cos(a) * 11.4, play.z + Math.sin(a) * 11.4, -a + Math.PI / 2);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    trees.push({ x: play.x + Math.cos(a) * 14.5, z: play.z + Math.sin(a) * 14.5, s: 0.9 + rand() * 0.35, kind: 'round' });
  }
  walk(-38, 12, -36, 30, 0.08);

  const perg = { x: 44, z: 30 };
  b.boxMinMax('pavers', perg.x - 8, 0, perg.z - 5, perg.x + 8, 0.1, perg.z + 5, { uv: 3.2 });
  for (const dx of [-7, 0, 7]) for (const dz of [-4, 4]) b.box('bronze', 0.16, 3.0, 0.16, perg.x + dx, 1.6, perg.z + dz);
  b.boxMinMax('bronze', perg.x - 7.2, 3.0, perg.z - 4.1, perg.x + 7.2, 3.16, perg.z - 3.9);
  b.boxMinMax('bronze', perg.x - 7.2, 3.0, perg.z + 3.9, perg.x + 7.2, 3.16, perg.z + 4.1);
  for (let i = 0; i <= 36; i++) b.boxMinMax('teak', perg.x - 7 + i * 0.4 - 0.05, 3.16, perg.z - 4.4, perg.x - 7 + i * 0.4 + 0.05, 3.3, perg.z + 4.4, { uv: 0.8 });
  for (const dx of [-4.5, 0, 4.5]) {
    b.cylinder('stoneLight', 0.6, 0.6, 0.05, perg.x + dx, 0.75, perg.z, { radial: 24 });
    b.cylinder('metalDark', 0.05, 0.08, 0.7, perg.x + dx, 0.45, perg.z, { radial: 8 });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      b.box('teak', 0.46, 0.45, 0.46, perg.x + dx + Math.cos(a) * 1.0, 0.33, perg.z + Math.sin(a) * 1.0, { uv: 0.8, rotY: a });
    }
  }
  walk(36, 12, 38, 25, 0.08);
  for (let i = 0; i < 14; i++) trees.push({ x: 30 + rand() * 30, z: 40 + rand() * 12, s: 0.8 + rand() * 0.5, kind: 'round' });
  for (let i = 0; i < 4; i++) {
    const x = 32 + i * 6.5;
    b.box('teak', 0.7, 0.3, 1.9, x, 0.25, 50.5, { rotY: 0.2, uv: 0.8 });
    b.box('cushionWhite', 0.64, 0.08, 1.8, x, 0.44, 50.5, { rotY: 0.2, radius: 0.03 });
  }

  for (let i = 0; i < 30; i++) {
    const x = SITE.x0 + 6 + rand() * (SITE.x1 - SITE.x0 - 12);
    const z = SITE.z0 + 7 + rand() * 34;
    if (Math.abs(x) < 42 && z > -16) continue;
    if (x > 40 && z > -38 && z < -22) continue;
    trees.push({ x, z, s: 0.85 + rand() * 0.55, kind: rand() > 0.3 ? 'round' : 'column' });
  }
  walk(-60, -30, 40, -27.6, 0.08);
  for (let x = -54; x <= 30; x += 12) {
    bench(b, x, -26.4, Math.PI);
    bollard(b, x + 6, -26.0);
  }
  for (let x = -56; x <= 56; x += 9) {
    trees.push({ x, z: SITE.z1 - 2, s: 0.95 + rand() * 0.25, kind: 'round' });
    trees.push({ x: x + 4, z: SITE.z0 + 2, s: 0.95 + rand() * 0.25, kind: 'round' });
  }
  for (let z = -48; z <= 50; z += 10) {
    trees.push({ x: SITE.x0 + 1, z, s: 0.95 + rand() * 0.25, kind: 'round' });
    trees.push({ x: SITE.x1 - 1, z: z + 5, s: 0.95 + rand() * 0.25, kind: 'round' });
  }

  const ramp = { x0: 44, x1: 66, z0: -34, z1: -26 };
  b.boxMinMax('concrete', ramp.x0 - 0.6, -4.5, ramp.z0 - 0.6, ramp.x1, 0.06, ramp.z0, { uv: 3 });
  b.boxMinMax('concrete', ramp.x0 - 0.6, -4.5, ramp.z1, ramp.x1, 0.06, ramp.z1 + 0.6, { uv: 3 });
  const rampLen = ramp.x1 - ramp.x0;
  const slope = Math.atan2(4, rampLen);
  b.box('asphalt', Math.hypot(rampLen, 4), 0.2, ramp.z1 - ramp.z0, (ramp.x0 + ramp.x1) / 2, -2.1, (ramp.z0 + ramp.z1) / 2, { rotZ: slope, uv: 6 });
  b.boxMinMax('concrete', ramp.x0 - 0.6, -4.5, ramp.z0 - 0.6, ramp.x0, 0.9, ramp.z1 + 0.6, { uv: 3 });
  b.boxMinMax('stoneDark', ramp.x0 - 1.4, 0, ramp.z0 - 1.4, ramp.x0 + 3.2, 0.9, ramp.z1 + 1.4, { uv: 2 });
  b.boxMinMax('void', ramp.x0 + 0.02, -4.2, ramp.z0 + 0.1, ramp.x0 + 0.06, -0.3, ramp.z1 - 0.1);
  b.boxMinMax('bronze', ramp.x0 + 3.2, 0.88, ramp.z0 - 1.4, ramp.x0 + 3.3, 0.96, ramp.z1 + 1.4);
  b.box('metalDark', 0.3, 1.1, 0.3, ramp.x1 - 1, 0.55, ramp.z0 + 0.6);
  b.box('paint', 0.08, 0.08, 6.6, ramp.x1 - 1, 1.05, ramp.z0 + 3.9);
  drive(ramp.x1, ramp.z0, ROADS.east.x0, ramp.z1);
  for (let x = ramp.x0 + 2; x < ramp.x1; x += 4) lamp(b, x, ramp.z0 - 1.6, 3.4);

  for (const z of [ROADS.south.z0 - 2, ROADS.north.z1 + 2]) {
    for (let x = -96; x >= -EXTENT; x -= 24) lamp(b, x, z, 5.6);
    for (let x = 96; x <= EXTENT; x += 24) lamp(b, x, z, 5.6);
  }

  const lanes: Lane[] = [
    { axis: 'x', line: 61.5, dir: 1, from: -EXTENT, to: EXTENT },
    { axis: 'x', line: 68.5, dir: -1, from: -EXTENT, to: EXTENT },
    { axis: 'x', line: -66.5, dir: -1, from: -EXTENT, to: EXTENT },
    { axis: 'x', line: -59.5, dir: 1, from: -EXTENT, to: EXTENT },
  ];
  for (const x of CITY_ROADS_X) {
    lanes.push({ axis: 'z', line: x - 3.5, dir: 1, from: -EXTENT, to: 56 });
    lanes.push({ axis: 'z', line: x + 3.5, dir: -1, from: -EXTENT, to: 56 });
  }

  return { parts: b.build(), trees, lanes, reflecting };
}
