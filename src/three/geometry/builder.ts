import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();

export interface PlaceOpts {
  rotY?: number;
  rotX?: number;
  rotZ?: number;
  uv?: number;
  radius?: number;
  segments?: number;
}

export function worldUV(geom: THREE.BufferGeometry, scale: number): void {
  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const nor = geom.getAttribute('normal') as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ny >= nx && ny >= nz) {
      uv[i * 2] = x / scale;
      uv[i * 2 + 1] = z / scale;
    } else if (nx >= nz) {
      uv[i * 2] = z / scale;
      uv[i * 2 + 1] = y / scale;
    } else {
      uv[i * 2] = x / scale;
      uv[i * 2 + 1] = y / scale;
    }
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function normalise(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geom.index ? geom.toNonIndexed() : geom;
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
  }
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
  }
  if (g !== geom) geom.dispose();
  g.clearGroups();
  return g;
}

export class GeoBuilder {
  private slots = new Map<string, THREE.BufferGeometry[]>();

  add(slot: string, geom: THREE.BufferGeometry, x: number, y: number, z: number, opts: PlaceOpts = {}): void {
    tmpE.set(opts.rotX ?? 0, opts.rotY ?? 0, opts.rotZ ?? 0);
    tmpQ.setFromEuler(tmpE);
    tmpP.set(x, y, z);
    tmpS.set(1, 1, 1);
    tmpM.compose(tmpP, tmpQ, tmpS);
    geom.applyMatrix4(tmpM);
    const g = normalise(geom);
    if (opts.uv) worldUV(g, opts.uv);
    const list = this.slots.get(slot) ?? [];
    list.push(g);
    this.slots.set(slot, list);
  }

  box(slot: string, sx: number, sy: number, sz: number, x: number, y: number, z: number, opts: PlaceOpts = {}): void {
    if (sx <= 0 || sy <= 0 || sz <= 0) return;
    const geom = opts.radius
      ? new RoundedBoxGeometry(sx, sy, sz, opts.segments ?? 2, Math.min(opts.radius, sx / 2 - 0.001, sy / 2 - 0.001, sz / 2 - 0.001))
      : new THREE.BoxGeometry(sx, sy, sz);
    this.add(slot, geom, x, y, z, opts);
  }

  boxMinMax(slot: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, opts: PlaceOpts = {}): void {
    this.box(slot, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, opts);
  }

  cylinder(slot: string, rTop: number, rBottom: number, h: number, x: number, y: number, z: number, opts: PlaceOpts & { radial?: number } = {}): void {
    this.add(slot, new THREE.CylinderGeometry(rTop, rBottom, h, opts.radial ?? 20, 1), x, y, z, opts);
  }

  sphere(slot: string, r: number, x: number, y: number, z: number, opts: PlaceOpts & { sx?: number; sy?: number; sz?: number; detail?: number } = {}): void {
    const g = new THREE.IcosahedronGeometry(r, opts.detail ?? 2);
    g.scale(opts.sx ?? 1, opts.sy ?? 1, opts.sz ?? 1);
    this.add(slot, g, x, y, z, opts);
  }

  torus(slot: string, r: number, tube: number, x: number, y: number, z: number, opts: PlaceOpts = {}): void {
    this.add(slot, new THREE.TorusGeometry(r, tube, 8, 32), x, y, z, opts);
  }

  lathe(slot: string, points: Array<[number, number]>, x: number, y: number, z: number, opts: PlaceOpts & { segments?: number } = {}): void {
    const g = new THREE.LatheGeometry(
      points.map(([px, py]) => new THREE.Vector2(px, py)),
      opts.segments ?? 24,
    );
    this.add(slot, g, x, y, z, opts);
  }

  plane(slot: string, w: number, d: number, x: number, y: number, z: number, opts: PlaceOpts & { facing?: 'up' | 'down' } = {}): void {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(opts.facing === 'down' ? Math.PI / 2 : -Math.PI / 2);
    this.add(slot, g, x, y, z, opts);
  }

  merge(other: GeoBuilder): void {
    for (const [slot, list] of other.slots) {
      const mine = this.slots.get(slot) ?? [];
      mine.push(...list);
      this.slots.set(slot, mine);
    }
    other.slots.clear();
  }

  has(slot: string): boolean {
    return (this.slots.get(slot)?.length ?? 0) > 0;
  }

  build(): Record<string, THREE.BufferGeometry> {
    const out: Record<string, THREE.BufferGeometry> = {};
    for (const [slot, list] of this.slots) {
      if (!list.length) continue;
      const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (!merged) continue;
      if (list.length > 1) for (const g of list) g.dispose();
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      out[slot] = merged;
    }
    this.slots.clear();
    return out;
  }
}

export function emptyGeometry(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  return g;
}
