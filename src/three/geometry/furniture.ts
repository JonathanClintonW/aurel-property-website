import * as THREE from 'three';
import { CEILING_H } from '@/lib/architecture/constants';
import type { InteriorTheme } from '@/lib/interior/themes';
import { GeoBuilder, type PlaceOpts } from './builder';

export interface Place {
  x: number;
  z: number;
  rot: number;
}

export function loc(p: Place, lx: number, lz: number): [number, number] {
  const c = Math.cos(p.rot);
  const s = Math.sin(p.rot);
  return [p.x + lx * c + lz * s, p.z - lx * s + lz * c];
}

export function facing(dx: number, dz: number): number {
  return Math.atan2(dx, dz);
}

function bx(b: GeoBuilder, slot: string, p: Place, sx: number, sy: number, sz: number, lx: number, y: number, lz: number, opts: PlaceOpts = {}) {
  const [x, z] = loc(p, lx, lz);
  b.box(slot, sx, sy, sz, x, y, z, { ...opts, rotY: p.rot + (opts.rotY ?? 0) });
}

function cy(b: GeoBuilder, slot: string, p: Place, rT: number, rB: number, h: number, lx: number, y: number, lz: number, opts: PlaceOpts & { radial?: number } = {}) {
  const [x, z] = loc(p, lx, lz);
  b.cylinder(slot, rT, rB, h, x, y, z, { radial: 18, ...opts, rotY: p.rot + (opts.rotY ?? 0) });
}

function sp(b: GeoBuilder, slot: string, p: Place, r: number, lx: number, y: number, lz: number, opts: { sx?: number; sy?: number; sz?: number; detail?: number } = {}) {
  const [x, z] = loc(p, lx, lz);
  b.sphere(slot, r, x, y, z, { ...opts, rotY: p.rot });
}

const U = 1.2;

export function sofa(b: GeoBuilder, p: Place, len: number, t: InteriorTheme) {
  const n = len > 2.5 ? 3 : 2;
  const cw = (len - 0.42) / n;
  if (t.sofaStyle === 'low') {
    bx(b, 'joinery', p, len, 0.1, 0.92, 0, 0.2, 0, { uv: U });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(b, 'joinery', p, 0.06, 0.16, 0.06, sx * (len / 2 - 0.08), 0.08, sz * 0.38);
    const avail = len - 0.14;
    for (let i = 0; i < n; i++) bx(b, 'fabric', p, avail / n - 0.02, 0.16, 0.78, -avail / 2 + (avail / n) * (i + 0.5), 0.33, 0.05, { radius: 0.05 });
    bx(b, 'fabric', p, len - 0.14, 0.34, 0.17, 0, 0.56, -0.34, { radius: 0.07, rotX: -0.1 });
    for (const sx of [-1, 1]) bx(b, 'joinery', p, 0.05, 0.28, 0.86, sx * (len / 2 - 0.03), 0.38, 0, { uv: U });
    bx(b, 'fabric2', p, 0.45, 0.42, 0.13, -len / 2 + 0.5, 0.6, -0.18, { radius: 0.06, rotX: -0.3 });
    return;
  }
  if (t.sofaStyle === 'tufted') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(b, 'joineryDark', p, 0.025, 0.02, 0.14, sx * (len / 2 - 0.12), 0.07, sz * 0.36, { radial: 10 });
    bx(b, 'fabric', p, len, 0.4, 0.95, 0, 0.34, 0, { radius: 0.06 });
    for (const sx of [-1, 1]) cy(b, 'fabric', p, 0.17, 0.17, 0.95, sx * (len / 2 - 0.12), 0.68, 0, { rotX: Math.PI / 2, radial: 20 });
    bx(b, 'fabric', p, len - 0.26, 0.5, 0.22, 0, 0.8, -0.37, { radius: 0.09 });
    for (let i = 0; i < n; i++) bx(b, 'fabric', p, (len - 0.36) / n - 0.02, 0.14, 0.72, -len / 2 + 0.18 + ((len - 0.36) / n) * (i + 0.5), 0.61, 0.07, { radius: 0.05 });
    for (const sx of [-1, 1]) bx(b, 'fabric2', p, 0.44, 0.44, 0.14, sx * (len / 2 - 0.48), 0.84, -0.17, { radius: 0.06, rotX: -0.28 });
    return;
  }
  bx(b, 'metalDark', p, len - 0.1, 0.05, 0.86, 0, 0.025, 0);
  bx(b, 'fabric', p, len, 0.34, 0.98, 0, 0.22, 0, { radius: 0.05 });
  for (let i = 0; i < n; i++) bx(b, 'fabric', p, cw - 0.02, 0.16, 0.74, -len / 2 + 0.21 + cw * (i + 0.5), 0.46, 0.08, { radius: 0.06 });
  bx(b, 'fabric', p, len, 0.4, 0.24, 0, 0.58, -0.37, { radius: 0.07 });
  for (let i = 0; i < n; i++) bx(b, 'fabric', p, cw - 0.03, 0.4, 0.2, -len / 2 + 0.21 + cw * (i + 0.5), 0.7, -0.2, { radius: 0.08, rotX: -0.14 });
  for (const sx of [-1, 1]) bx(b, 'fabric', p, 0.21, 0.56, 0.98, sx * (len / 2 - 0.105), 0.33, 0, { radius: 0.06 });
  for (const sx of [-1, 1]) bx(b, 'fabric2', p, 0.46, 0.46, 0.14, sx * (len / 2 - 0.5), 0.76, -0.1, { radius: 0.06, rotX: -0.28 });
}

export function armchair(b: GeoBuilder, p: Place, t: InteriorTheme) {
  if (t.sofaStyle === 'low') {
    bx(b, 'joinery', p, 0.72, 0.08, 0.75, 0, 0.22, 0, { uv: U });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(b, 'joinery', p, 0.05, 0.2, 0.05, sx * 0.32, 0.1, sz * 0.32);
    bx(b, 'fabric2', p, 0.66, 0.14, 0.66, 0, 0.33, 0.03, { radius: 0.05 });
    bx(b, 'fabric2', p, 0.64, 0.42, 0.14, 0, 0.6, -0.3, { radius: 0.06, rotX: -0.2 });
    return;
  }
  if (t.sofaStyle === 'tufted') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(b, 'joineryDark', p, 0.025, 0.02, 0.16, sx * 0.3, 0.08, sz * 0.3, { radial: 10 });
    bx(b, 'fabric2', p, 0.82, 0.4, 0.82, 0, 0.36, 0, { radius: 0.06 });
    bx(b, 'fabric2', p, 0.82, 0.75, 0.2, 0, 0.92, -0.32, { radius: 0.1 });
    for (const sx of [-1, 1]) bx(b, 'fabric2', p, 0.16, 0.86, 0.34, sx * 0.36, 0.95, -0.22, { radius: 0.07 });
    for (const sx of [-1, 1]) bx(b, 'fabric2', p, 0.12, 0.26, 0.72, sx * 0.36, 0.66, 0.02, { radius: 0.05 });
    return;
  }
  bx(b, 'fabric2', p, 0.86, 0.4, 0.86, 0, 0.22, 0, { radius: 0.12, segments: 3 });
  bx(b, 'fabric2', p, 0.86, 0.5, 0.26, 0, 0.6, -0.3, { radius: 0.12, segments: 3 });
  cy(b, 'metal', p, 0.02, 0.02, 0.06, 0, 0.0, 0);
}

export function coffeeTable(b: GeoBuilder, p: Place, w: number, d: number, t: InteriorTheme) {
  if (t.sofaStyle === 'tufted') {
    cy(b, 'stone', p, Math.min(w, d) / 2, Math.min(w, d) / 2, 0.05, 0, 0.42, 0, { radial: 40, uv: U });
    cy(b, 'metal', p, 0.08, 0.2, 0.38, 0, 0.2, 0, { radial: 20 });
    return;
  }
  if (t.sofaStyle === 'low') {
    bx(b, 'joinery', p, w, 0.06, d, 0, 0.3, 0, { radius: 0.02, uv: U });
    for (const sx of [-1, 1]) bx(b, 'joinery', p, 0.07, 0.27, d - 0.12, sx * (w / 2 - 0.12), 0.135, 0, { uv: U });
    bx(b, 'ceramic', p, 0.24, 0.1, 0.24, w * 0.2, 0.38, 0, { radius: 0.04 });
    return;
  }
  bx(b, 'stone', p, w, 0.05, d, 0, 0.38, 0, { uv: U });
  bx(b, 'metal', p, w - 0.2, 0.33, 0.04, 0, 0.18, d / 2 - 0.12);
  bx(b, 'metal', p, w - 0.2, 0.33, 0.04, 0, 0.18, -d / 2 + 0.12);
  bx(b, 'joineryDark', p, 0.3, 0.06, 0.22, -w * 0.2, 0.43, 0.05, { uv: U });
}

export function sideTable(b: GeoBuilder, p: Place) {
  cy(b, 'stone', p, 0.24, 0.24, 0.04, 0, 0.56, 0, { radial: 28, uv: U });
  cy(b, 'metal', p, 0.015, 0.015, 0.54, 0, 0.27, 0, { radial: 8 });
  cy(b, 'metal', p, 0.16, 0.16, 0.02, 0, 0.01, 0, { radial: 20 });
}

export function rugRect(b: GeoBuilder, x: number, z: number, w: number, d: number, rot = 0) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  b.add('rug', g, x, 0.012, z, { rotY: rot });
}

export function rugRound(b: GeoBuilder, x: number, z: number, r: number) {
  const g = new THREE.CircleGeometry(r, 48);
  g.rotateX(-Math.PI / 2);
  b.add('rug', g, x, 0.012, z);
}

export function floorLamp(b: GeoBuilder, p: Place, t: InteriorTheme) {
  cy(b, 'metalDark', p, 0.15, 0.16, 0.03, 0, 0.015, 0, { radial: 20 });
  cy(b, 'metal', p, 0.012, 0.012, 1.45, 0, 0.74, 0, { radial: 8 });
  if (t.lampStyle === 'globe') sp(b, 'shade', p, 0.17, 0, 1.6, 0, { detail: 3 });
  else if (t.lampStyle === 'lantern') cy(b, 'shade', p, 0.2, 0.2, 0.46, 0, 1.4, 0, { radial: 24 });
  else cy(b, 'shade', p, 0.17, 0.23, 0.3, 0, 1.48, 0, { radial: 24 });
}

export function tableLamp(b: GeoBuilder, x: number, y: number, z: number, t: InteriorTheme) {
  if (t.lampStyle === 'lantern') {
    b.cylinder('joinery', 0.05, 0.07, 0.06, x, y + 0.03, z, { radial: 12 });
    b.cylinder('shade', 0.13, 0.13, 0.32, x, y + 0.22, z, { radial: 20 });
    return;
  }
  b.lathe('ceramic', [[0, 0], [0.09, 0.0], [0.11, 0.1], [0.08, 0.22], [0.03, 0.3], [0, 0.3]], x, y, z, { segments: 20 });
  if (t.lampStyle === 'globe') b.sphere('shade', 0.12, x, y + 0.42, z, { detail: 2 });
  else b.cylinder('shade', 0.12, 0.17, 0.2, x, y + 0.42, z, { radial: 20 });
}

export function pendant(b: GeoBuilder, x: number, z: number, t: InteriorTheme, drop = 0.95, scale = 1) {
  const y = CEILING_H - drop;
  b.cylinder('metalDark', 0.004, 0.004, drop, x, CEILING_H - drop / 2, z, { radial: 4 });
  if (t.lampStyle === 'globe') {
    b.sphere('shade', 0.17 * scale, x, y - 0.12 * scale, z, { detail: 3 });
    b.cylinder('metal', 0.05, 0.05, 0.05, x, y + 0.03, z, { radial: 12 });
  } else if (t.lampStyle === 'lantern') {
    b.sphere('shade', 0.26 * scale, x, y - 0.2 * scale, z, { detail: 3, sy: 0.82 });
  } else {
    b.cylinder('metal', 0.012, 0.012, 0.5 * scale, x, y - 0.1, z, { radial: 8 });
    b.torus('metal', 0.32 * scale, 0.012, x, y - 0.32 * scale, z, { rotX: Math.PI / 2 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.cylinder('shade', 0.035, 0.035, 0.12, x + Math.cos(a) * 0.32 * scale, y - 0.24 * scale, z + Math.sin(a) * 0.32 * scale, { radial: 10 });
    }
    b.sphere('shade', 0.07, x, y - 0.38 * scale, z, { detail: 2 });
  }
}

export function sideboard(b: GeoBuilder, p: Place, len: number, t: InteriorTheme, h = 0.76) {
  for (const sx of [-1, 1]) bx(b, 'metal', p, 0.04, 0.14, 0.04, sx * (len / 2 - 0.08), 0.07, 0.12);
  bx(b, 'joinery', p, len, h - 0.14, 0.46, 0, 0.14 + (h - 0.14) / 2, 0, { uv: U });
  if (t.id !== 'japandi') bx(b, 'stone', p, len + 0.02, 0.03, 0.48, 0, h + 0.015, 0, { uv: U });
  const doors = Math.max(2, Math.round(len / 0.55));
  for (let i = 1; i < doors; i++) bx(b, 'joineryDark', p, 0.006, h - 0.2, 0.005, -len / 2 + (len / doors) * i, 0.14 + (h - 0.14) / 2, 0.232);
  bx(b, 'ceramic', p, 0.16, 0.32, 0.16, -len * 0.3, h + 0.19, 0, { radius: 0.06 });
  bx(b, 'joineryDark', p, 0.34, 0.05, 0.24, len * 0.22, h + 0.055, 0, { uv: U });
}

export function tvUnit(b: GeoBuilder, p: Place, len: number, t: InteriorTheme) {
  sideboard(b, p, len, t, 0.5);
  bx(b, 'screen', p, Math.min(1.9, len * 0.75), 1.08, 0.04, 0, 1.25, -0.18);
}

export function bed(b: GeoBuilder, p: Place, width: number, t: InteriorTheme, master: boolean) {
  const L = 2.12;
  let top = 0.5;
  if (t.bedStyle === 'platform') {
    bx(b, 'joinery', p, width + 0.34, 0.16, L + 0.2, 0, 0.08, 0.05, { uv: U });
    top = 0.16 + 0.22;
    bx(b, 'bedding', p, width, 0.22, 2.0, 0, 0.16 + 0.11, 0.08, { radius: 0.05 });
    bx(b, 'joinery', p, width + 0.7, 0.78, 0.05, 0, 0.39, -L / 2 - 0.02, { uv: U });
    bx(b, 'joinery', p, width + 0.7, 0.03, 0.18, 0, 0.8, -L / 2 + 0.06, { uv: U });
  } else if (t.bedStyle === 'wingback') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(b, 'joineryDark', p, 0.03, 0.025, 0.14, sx * (width / 2), 0.07, sz * (L / 2 - 0.08), { radial: 10 });
    bx(b, 'fabric', p, width + 0.1, 0.36, L, 0, 0.14 + 0.18, 0, { radius: 0.04 });
    top = 0.5 + 0.22;
    bx(b, 'bedding', p, width, 0.24, 2.0, 0, 0.5 + 0.12, 0.06, { radius: 0.05 });
    bx(b, 'fabric', p, width + 0.26, 1.55, 0.18, 0, 0.78, -L / 2 - 0.05, { radius: 0.09 });
    for (const sx of [-1, 1]) bx(b, 'fabric', p, 0.16, 1.25, 0.34, sx * (width / 2 + 0.2), 0.63, -L / 2 + 0.06, { radius: 0.07 });
  } else {
    bx(b, 'fabric2', p, width + 0.12, 0.34, L, 0, 0.2, 0, { radius: 0.04 });
    bx(b, 'metalDark', p, width - 0.1, 0.03, L - 0.2, 0, 0.015, 0);
    top = 0.37 + 0.22;
    bx(b, 'bedding', p, width, 0.24, 2.0, 0, 0.37 + 0.12, 0.06, { radius: 0.05 });
    bx(b, 'fabric2', p, width + 0.42, 1.22, 0.14, 0, 0.62, -L / 2 - 0.04, { radius: 0.05 });
    const ch = Math.round((width + 0.4) / 0.24);
    for (let i = 1; i < ch; i++) bx(b, 'fabric2', p, 0.012, 1.0, 0.012, -(width + 0.42) / 2 + ((width + 0.42) / ch) * i, 0.66, -L / 2 + 0.035);
  }
  bx(b, 'bedding', p, width + 0.06, 0.07, 1.45, 0, top + 0.025, 0.33, { radius: 0.03 });
  bx(b, 'fabric', p, width + 0.1, 0.05, 0.48, 0, top + 0.07, 0.78, { radius: 0.02 });
  const pillows = width > 1.7 ? 3 : 2;
  for (let i = 0; i < pillows; i++) {
    const lx = -width / 2 + (width / pillows) * (i + 0.5);
    bx(b, 'bedding', p, width / pillows - 0.06, 0.17, 0.42, lx, top + 0.1, -0.74, { radius: 0.07, rotX: -0.35 });
  }
  if (master) bx(b, 'fabric2', p, 0.5, 0.36, 0.16, 0, top + 0.12, -0.52, { radius: 0.06, rotX: -0.2 });
}

export function nightstand(b: GeoBuilder, p: Place, t: InteriorTheme) {
  if (t.bedStyle === 'platform') {
    bx(b, 'joinery', p, 0.46, 0.34, 0.4, 0, 0.17, 0, { uv: U });
    const [lx, lz] = loc(p, 0, 0);
    tableLamp(b, lx, 0.34, lz, t);
    return;
  }
  bx(b, 'joinery', p, 0.52, 0.48, 0.42, 0, 0.32, 0, { uv: U });
  bx(b, 'metal', p, 0.03, 0.08, 0.03, -0.2, 0.04, 0.16);
  bx(b, 'metal', p, 0.03, 0.08, 0.03, 0.2, 0.04, 0.16);
  bx(b, 'joineryDark', p, 0.44, 0.005, 0.005, 0, 0.36, 0.212);
  const [x, z] = loc(p, 0, -0.02);
  tableLamp(b, x, 0.56, z, t);
}

export function wardrobe(b: GeoBuilder, p: Place, len: number, t: InteriorTheme, h = 2.4, depth = 0.6) {
  bx(b, 'joinery', p, len, h, depth, 0, h / 2, 0, { uv: U });
  const doors = Math.max(2, Math.round(len / 0.6));
  for (let i = 1; i < doors; i++) bx(b, 'joineryDark', p, 0.008, h - 0.06, 0.006, -len / 2 + (len / doors) * i, h / 2, depth / 2 + 0.002);
  for (let i = 0; i < doors; i++) {
    const lx = -len / 2 + (len / doors) * (i + 0.5) + (i % 2 === 0 ? 0.22 : -0.22) * (len / doors / 0.6);
    bx(b, 'metal', p, 0.018, t.id === 'contemporary-classic' ? 0.14 : 0.5, 0.025, lx, 1.05, depth / 2 + 0.015);
  }
}

export function desk(b: GeoBuilder, p: Place, len: number, t: InteriorTheme) {
  bx(b, 'joinery', p, len, 0.04, 0.62, 0, 0.74, 0, { uv: U });
  if (t.id === 'japandi') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(b, 'joinery', p, 0.05, 0.72, 0.05, sx * (len / 2 - 0.06), 0.36, sz * 0.26);
  } else {
    for (const sx of [-1, 1]) bx(b, 'metal', p, 0.04, 0.72, 0.56, sx * (len / 2 - 0.05), 0.36, 0);
  }
  bx(b, 'screen', p, 0.36, 0.24, 0.015, 0.1, 0.89, -0.12, { rotX: -0.25 });
  const [x, z] = loc(p, -len / 2 + 0.25, -0.12);
  tableLamp(b, x, 0.76, z, t);
  deskChair(b, { x: loc(p, 0, 0.62)[0], z: loc(p, 0, 0.62)[1], rot: p.rot + Math.PI }, t);
}

export function deskChair(b: GeoBuilder, p: Place, t: InteriorTheme) {
  cy(b, 'metalDark', p, 0.26, 0.26, 0.03, 0, 0.04, 0, { radial: 5 });
  cy(b, 'metal', p, 0.025, 0.025, 0.4, 0, 0.24, 0, { radial: 8 });
  bx(b, t.id === 'modern-luxury' ? 'leather' : 'fabric2', p, 0.5, 0.08, 0.48, 0, 0.47, 0, { radius: 0.03 });
  bx(b, t.id === 'modern-luxury' ? 'leather' : 'fabric2', p, 0.48, 0.42, 0.06, 0, 0.76, -0.22, { radius: 0.03, rotX: -0.1 });
}

export function diningChair(b: GeoBuilder, p: Place, t: InteriorTheme) {
  const seat = t.id === 'modern-luxury' ? 'leather' : t.id === 'japandi' ? 'fabric2' : 'fabric';
  const frame = t.id === 'modern-luxury' ? 'metal' : 'joinery';
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(b, frame, p, 0.03, 0.45, 0.03, sx * 0.2, 0.225, sz * 0.2);
  bx(b, seat, p, 0.46, 0.06, 0.46, 0, 0.47, 0, { radius: 0.02 });
  if (t.id === 'japandi') {
    bx(b, 'joinery', p, 0.42, 0.06, 0.03, 0, 0.82, -0.21, { uv: U });
    for (const sx of [-1, 1]) bx(b, 'joinery', p, 0.03, 0.36, 0.03, sx * 0.2, 0.66, -0.21);
  } else if (t.id === 'contemporary-classic') {
    bx(b, seat, p, 0.44, 0.52, 0.06, 0, 0.78, -0.21, { radius: 0.05 });
  } else {
    bx(b, seat, p, 0.46, 0.4, 0.06, 0, 0.72, -0.22, { radius: 0.03, rotX: -0.08 });
  }
}

export function diningTable(b: GeoBuilder, p: Place, len: number, wid: number, t: InteriorTheme) {
  if (t.id === 'modern-luxury') {
    bx(b, 'stone', p, len, 0.05, wid, 0, 0.745, 0, { uv: U });
    for (const sx of [-1, 1]) bx(b, 'metal', p, 0.12, 0.72, wid * 0.55, sx * (len / 2 - 0.35), 0.36, 0);
  } else if (t.id === 'japandi') {
    bx(b, 'joinery', p, len, 0.05, wid, 0, 0.745, 0, { radius: 0.015, uv: U });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(b, 'joinery', p, 0.07, 0.72, 0.07, sx * (len / 2 - 0.12), 0.36, sz * (wid / 2 - 0.12), { uv: U });
  } else {
    bx(b, 'joinery', p, len, 0.05, wid, 0, 0.745, 0, { radius: 0.02, uv: U });
    for (const sx of [-1, 1]) {
      cy(b, 'joineryDark', p, 0.07, 0.1, 0.68, sx * (len / 2 - 0.4), 0.38, 0, { radial: 16 });
      bx(b, 'joineryDark', p, 0.14, 0.05, wid * 0.6, sx * (len / 2 - 0.4), 0.03, 0);
    }
  }
  const side = Math.max(1, Math.floor((len - 0.2) / 0.62));
  for (let i = 0; i < side; i++) {
    const lx = -len / 2 + ((len) / side) * (i + 0.5);
    for (const sz of [-1, 1]) {
      const [x, z] = loc(p, lx, sz * (wid / 2 + 0.28));
      diningChair(b, { x, z, rot: p.rot + (sz > 0 ? Math.PI : 0) }, t);
    }
  }
  if (len >= 1.6) {
    for (const sx of [-1, 1]) {
      const [x, z] = loc(p, sx * (len / 2 + 0.3), 0);
      diningChair(b, { x, z, rot: p.rot + (sx > 0 ? -Math.PI / 2 : Math.PI / 2) }, t);
    }
  }
  const [vx, vz] = loc(p, 0, 0);
  b.lathe('ceramic', [[0, 0], [0.08, 0], [0.1, 0.12], [0.05, 0.26], [0.04, 0.32], [0, 0.32]], vx, 0.77, vz, { segments: 18 });
  b.sphere('plant', 0.12, vx, 1.12, vz, { detail: 1 });
}

export function kitchenRun(b: GeoBuilder, p: Place, len: number, t: InteriorTheme, hood: boolean) {
  const d = 0.64;
  bx(b, 'metalDark', p, len, 0.1, d - 0.06, 0, 0.05, -0.03);
  bx(b, 'joinery', p, len, 0.78, d, 0, 0.1 + 0.39, 0, { uv: U });
  const doors = Math.max(2, Math.round(len / 0.6));
  for (let i = 1; i < doors; i++) bx(b, 'joineryDark', p, 0.006, 0.74, 0.005, -len / 2 + (len / doors) * i, 0.49, d / 2 + 0.002);
  bx(b, 'joineryDark', p, len, 0.005, 0.005, 0, 0.72, d / 2 + 0.002);
  bx(b, 'stone', p, len + 0.02, 0.04, d + 0.02, 0, 0.9, 0.01, { uv: U });
  bx(b, 'stone', p, len, 0.62, 0.02, 0, 1.23, -d / 2 + 0.01, { uv: U });
  const sinkX = -len * 0.22;
  bx(b, 'metal', p, 0.62, 0.012, 0.42, sinkX, 0.925, 0.02);
  bx(b, 'metalDark', p, 0.56, 0.01, 0.36, sinkX, 0.93, 0.02);
  cy(b, 'metal', p, 0.018, 0.018, 0.34, sinkX, 1.09, -0.22, { radial: 10 });
  bx(b, 'metal', p, 0.03, 0.03, 0.24, sinkX, 1.25, -0.11);
  const cookX = len * 0.24;
  bx(b, 'appliance', p, 0.78, 0.012, 0.5, cookX, 0.925, 0.02);
  for (const [ox, oz] of [[-0.2, -0.1], [0.2, -0.1], [-0.2, 0.12], [0.2, 0.12]]) cy(b, 'metalDark', p, 0.09, 0.09, 0.004, cookX + ox, 0.934, 0.02 + oz, { radial: 18 });
  if (hood) {
    bx(b, 'metal', p, 0.9, 0.08, 0.52, cookX, 1.72, -0.05);
    bx(b, 'metal', p, 0.34, CEILING_H - 1.76, 0.28, cookX, (CEILING_H + 1.76) / 2, -0.17);
  }
  const upper = t.id === 'japandi' ? 'shelf' : 'cabinet';
  const segs: Array<[number, number]> = hood
    ? [
        [-len / 2, cookX - 0.55],
        [cookX + 0.55, len / 2],
      ]
    : [[-len / 2, len / 2]];
  for (const [a, c] of segs) {
    const w = c - a;
    if (w < 0.4) continue;
    if (upper === 'shelf') {
      bx(b, 'joinery', p, w, 0.04, 0.28, (a + c) / 2, 1.62, -d / 2 + 0.14, { uv: U });
      bx(b, 'joinery', p, w, 0.04, 0.28, (a + c) / 2, 2.0, -d / 2 + 0.14, { uv: U });
      for (let i = 0; i < Math.floor(w / 0.3); i++) bx(b, i % 3 === 0 ? 'ceramic' : 'pot', p, 0.12, 0.16 + (i % 2) * 0.08, 0.12, a + 0.2 + i * 0.3, 1.72 + (i % 2) * 0.04, -d / 2 + 0.14, { radius: 0.03 });
    } else {
      bx(b, 'joinery', p, w, 0.78, 0.36, (a + c) / 2, 1.95, -d / 2 + 0.18, { uv: U });
      const n = Math.max(1, Math.round(w / 0.6));
      for (let i = 1; i < n; i++) bx(b, 'joineryDark', p, 0.006, 0.74, 0.005, a + (w / n) * i, 1.95, -d / 2 + 0.362);
      bx(b, 'shade', p, w, 0.015, 0.04, (a + c) / 2, 1.555, -d / 2 + 0.3);
    }
  }
}

export function tallUnits(b: GeoBuilder, p: Place, n: number) {
  const w = 0.62;
  for (let i = 0; i < n; i++) {
    const lx = -((n - 1) * w) / 2 + i * w;
    bx(b, i === 0 ? 'appliance' : 'joinery', p, w - 0.01, 2.3, 0.64, lx, 1.15, 0, { uv: U });
    bx(b, 'metal', p, 0.02, 0.9, 0.03, lx + w / 2 - 0.08, 1.15, 0.33);
    if (i === 1) bx(b, 'appliance', p, 0.56, 0.58, 0.02, lx, 1.05, 0.32);
  }
}

export function island(b: GeoBuilder, p: Place, len: number, t: InteriorTheme, stools: boolean) {
  bx(b, 'joinery', p, len, 0.84, 0.92, 0, 0.42, 0, { uv: U });
  bx(b, 'stone', p, len + 0.08, 0.05, 1.04, 0, 0.865, 0.04, { uv: U });
  if (t.id === 'modern-luxury') for (const sx of [-1, 1]) bx(b, 'stone', p, 0.05, 0.86, 1.04, sx * (len / 2 + 0.065), 0.43, 0.04, { uv: U });
  if (!stools) return;
  const n = Math.max(1, Math.floor(len / 0.62));
  for (let i = 0; i < n; i++) {
    const lx = -len / 2 + (len / n) * (i + 0.5);
    const [x, z] = loc(p, lx, 0.82);
    stool(b, { x, z, rot: p.rot }, t);
  }
}

export function stool(b: GeoBuilder, p: Place, t: InteriorTheme) {
  cy(b, t.id === 'japandi' ? 'joinery' : 'leather', p, 0.19, 0.19, 0.06, 0, 0.72, 0, { radial: 20 });
  for (const [ox, oz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) cy(b, t.id === 'japandi' ? 'joinery' : 'metal', p, 0.014, 0.018, 0.7, ox, 0.35, oz, { radial: 6 });
  const [sx, sz] = loc(p, 0, 0);
  b.torus('metal', 0.16, 0.008, sx, 0.26, sz, { rotX: Math.PI / 2 });
}

export function vanity(b: GeoBuilder, p: Place, len: number, basins: number) {
  bx(b, 'joinery', p, len, 0.42, 0.5, 0, 0.6, 0.0, { uv: U });
  bx(b, 'bathStone', p, len + 0.02, 0.04, 0.52, 0, 0.83, 0.01, { uv: U });
  for (let i = 0; i < basins; i++) {
    const lx = -len / 2 + (len / basins) * (i + 0.5);
    const [x, z] = loc(p, lx, 0.04);
    b.lathe('ceramic', [[0, 0], [0.18, 0], [0.21, 0.1], [0.21, 0.12], [0.19, 0.12], [0.16, 0.03], [0, 0.03]], x, 0.85, z, { segments: 24 });
    cy(b, 'metal', p, 0.014, 0.014, 0.26, lx, 0.98, -0.2, { radial: 8 });
    bx(b, 'metal', p, 0.025, 0.025, 0.16, lx, 1.1, -0.13);
  }
  bx(b, 'mirror', p, len * 0.92, 0.95, 0.02, 0, 1.55, -0.24);
  bx(b, 'shade', p, len * 0.92, 0.02, 0.03, 0, 2.05, -0.23);
}

export function toilet(b: GeoBuilder, p: Place) {
  bx(b, 'ceramic', p, 0.38, 0.34, 0.54, 0, 0.36, 0.06, { radius: 0.12, segments: 3 });
  bx(b, 'ceramic', p, 0.4, 0.04, 0.5, 0, 0.55, 0.06, { radius: 0.02 });
  bx(b, 'bathStone', p, 0.5, 1.05, 0.14, 0, 0.53, -0.26, { uv: U });
  bx(b, 'metal', p, 0.2, 0.12, 0.01, 0, 0.98, -0.185);
}

export function shower(b: GeoBuilder, x0: number, z0: number, x1: number, z1: number, glassSides: Array<'N' | 'S' | 'E' | 'W'>) {
  b.boxMinMax('ceramic', x0, 0, z0, x1, 0.04, z1, { uv: 0.6 });
  b.boxMinMax('metalDark', (x0 + x1) / 2 - 0.3, 0.04, (z0 + z1) / 2 - 0.02, (x0 + x1) / 2 + 0.3, 0.045, (z0 + z1) / 2 + 0.02);
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  for (const s of glassSides) {
    if (s === 'N') b.boxMinMax('glass', x0, 0.04, z0 - 0.005, x1, 2.05, z0 + 0.005);
    if (s === 'S') b.boxMinMax('glass', x0, 0.04, z1 - 0.005, x1, 2.05, z1 + 0.005);
    if (s === 'W') b.boxMinMax('glass', x0 - 0.005, 0.04, z0, x0 + 0.005, 2.05, z1);
    if (s === 'E') b.boxMinMax('glass', x1 - 0.005, 0.04, z0, x1 + 0.005, 2.05, z1);
  }
  b.cylinder('metal', 0.15, 0.15, 0.015, cx, 2.25, cz, { radial: 24 });
  b.cylinder('metal', 0.012, 0.012, CEILING_H - 2.25, cx, (CEILING_H + 2.25) / 2, cz, { radial: 6 });
}

export function bathtub(b: GeoBuilder, p: Place, len = 1.7) {
  bx(b, 'ceramic', p, len, 0.56, 0.8, 0, 0.28, 0, { radius: 0.2, segments: 4 });
  bx(b, 'ceramic', p, len - 0.16, 0.02, 0.62, 0, 0.555, 0, { radius: 0.01 });
  bx(b, 'glass', p, len - 0.22, 0.01, 0.56, 0, 0.5, 0);
  cy(b, 'metal', p, 0.02, 0.02, 0.95, len / 2 + 0.2, 0.47, 0, { radial: 8 });
  bx(b, 'metal', p, 0.2, 0.025, 0.025, len / 2 + 0.11, 0.93, 0);
}

export function washerStack(b: GeoBuilder, p: Place) {
  for (const y of [0.43, 1.28]) {
    bx(b, 'ceramic', p, 0.6, 0.84, 0.62, 0, y, 0, { radius: 0.02 });
    const [x, z] = loc(p, 0, 0.315);
    b.torus('metal', 0.17, 0.025, x, y - 0.03, z, { rotY: p.rot });
    b.add('appliance', new THREE.CircleGeometry(0.16, 24), x, y - 0.03, z + 0.001 * Math.cos(p.rot), { rotY: p.rot });
  }
}

export function shelving(b: GeoBuilder, p: Place, len: number, h: number, depth: number, rows: number, seed = 1) {
  let s = seed * 9301 + 49297;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const cols = Math.max(1, Math.round(len / 0.9));
  for (let i = 0; i <= cols; i++) bx(b, 'joinery', p, 0.03, h, depth, -len / 2 + (len / cols) * i, h / 2, 0, { uv: U });
  for (let r = 0; r <= rows; r++) bx(b, 'joinery', p, len, 0.03, depth, 0, 0.02 + (h / rows) * r - (r === rows ? 0.04 : 0), 0, { uv: U });
  bx(b, 'joineryDark', p, len, h, 0.02, 0, h / 2, -depth / 2 + 0.01, { uv: U });
  const slots = ['fabric', 'fabric2', 'leather', 'joineryDark', 'bedding', 'metalDark'];
  for (let r = 0; r < rows; r++) {
    const y0 = 0.035 + (h / rows) * r;
    const shelfH = h / rows - 0.06;
    let x = -len / 2 + 0.05;
    while (x < len / 2 - 0.1) {
      if (rnd() < 0.16) {
        const vh = Math.min(shelfH * 0.8, 0.12 + rnd() * 0.16);
        const [vx, vz] = loc(p, x + 0.08, 0);
        b.lathe('ceramic', [[0, 0], [0.05, 0], [0.07, vh * 0.5], [0.03, vh], [0, vh]], vx, y0, vz, { segments: 14 });
        x += 0.22;
        continue;
      }
      const bw = 0.025 + rnd() * 0.035;
      const bh = Math.min(shelfH, 0.17 + rnd() * 0.14);
      bx(b, slots[Math.floor(rnd() * slots.length)], p, bw, bh, depth * 0.75, x + bw / 2, y0 + bh / 2, 0.01);
      x += bw + 0.003;
      if (rnd() < 0.05) x += 0.1;
    }
  }
}

export function plant(b: GeoBuilder, x: number, z: number, s: number, kind: 'bush' | 'tall' | 'olive' = 'bush') {
  b.lathe('pot', [[0, 0], [0.16 * s, 0], [0.22 * s, 0.38 * s], [0.2 * s, 0.4 * s], [0, 0.4 * s]], x, 0, z, { segments: 20 });
  b.cylinder('metalDark', 0.19 * s, 0.19 * s, 0.01, x, 0.38 * s, z, { radial: 16 });
  if (kind === 'tall') {
    b.cylinder('joineryDark', 0.012, 0.016, 1.3 * s, x, 0.4 * s + 0.65 * s, z, { radial: 6 });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const y = 0.9 * s + (i / 9) * 0.9 * s;
      b.box('plant', 0.22 * s, 0.01, 0.3 * s, x + Math.cos(a) * 0.12 * s, y, z + Math.sin(a) * 0.12 * s, { rotY: a, rotX: 0.5 });
    }
  } else if (kind === 'olive') {
    b.cylinder('joineryDark', 0.025 * s, 0.04 * s, 1.0 * s, x, 0.9 * s, z, { radial: 6 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.sphere('plant', 0.2 * s, x + Math.cos(a) * 0.2 * s, 1.5 * s + (i % 2) * 0.12 * s, z + Math.sin(a) * 0.2 * s, { detail: 1 });
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      b.sphere('plant', 0.17 * s, x + Math.cos(a) * 0.1 * s, 0.55 * s + (i % 2) * 0.1 * s, z + Math.sin(a) * 0.1 * s, { detail: 1 });
    }
    b.sphere('plant', 0.2 * s, x, 0.7 * s, z, { detail: 1 });
  }
}

let artSeed = 0;

export function artFrame(b: GeoBuilder, p: Place, w: number, h: number, y: number) {
  bx(b, 'joineryDark', p, w + 0.06, h + 0.06, 0.03, 0, y, 0.015);
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const ox = ((artSeed * 0.37) % 0.5) + 0.02;
  const oy = ((artSeed * 0.61) % 0.5) + 0.02;
  artSeed++;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ox + uv.getX(i) * 0.46, oy + uv.getY(i) * 0.46);
  const [x, z] = loc(p, 0, 0.032);
  b.add('art', g, x, y, z, { rotY: p.rot });
}

export function mirrorPanel(b: GeoBuilder, p: Place, w: number, h: number, y: number) {
  bx(b, 'metal', p, w + 0.04, h + 0.04, 0.02, 0, y, 0.01);
  bx(b, 'mirror', p, w, h, 0.01, 0, y, 0.025);
}

export function consoleTable(b: GeoBuilder, p: Place, len: number, t: InteriorTheme) {
  bx(b, t.id === 'japandi' ? 'joinery' : 'stone', p, len, 0.04, 0.36, 0, 0.8, 0, { uv: U });
  for (const sx of [-1, 1]) bx(b, 'metal', p, 0.03, 0.78, 0.3, sx * (len / 2 - 0.05), 0.39, 0);
}

export function outdoorLounge(b: GeoBuilder, p: Place) {
  bx(b, 'deck', p, 0.72, 0.32, 0.76, 0, 0.16, 0, { uv: 0.8 });
  bx(b, 'outdoor', p, 0.68, 0.12, 0.7, 0, 0.38, 0.02, { radius: 0.04 });
  bx(b, 'outdoor', p, 0.68, 0.38, 0.14, 0, 0.6, -0.3, { radius: 0.05, rotX: -0.25 });
}

export function outdoorTable(b: GeoBuilder, x: number, z: number, r: number, h = 0.45) {
  b.cylinder('deck', r, r, 0.04, x, h, z, { radial: 24 });
  b.cylinder('metalDark', 0.03, 0.05, h, x, h / 2, z, { radial: 8 });
}

export function planterBox(b: GeoBuilder, x: number, z: number, w: number, d: number) {
  b.boxMinMax('pot', x - w / 2, 0, z - d / 2, x + w / 2, 0.5, z + d / 2, { uv: 1 });
  const n = Math.max(2, Math.round(Math.max(w, d) / 0.35));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = w > d ? x - w / 2 + t * w : x;
    const pz = w > d ? z : z - d / 2 + t * d;
    b.sphere('plant', 0.2 + (i % 3) * 0.04, px, 0.62 + (i % 2) * 0.08, pz, { detail: 1 });
  }
}
