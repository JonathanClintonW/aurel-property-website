import gsap from 'gsap';
import { ALL_LEVELS, LEVEL_LOBBY, LEVEL_ROOF, ROOF_ELEVATION, levelElevation, templateForLevel } from '@/lib/architecture/constants';
import { getFloorLayout } from '@/lib/architecture/layouts';
import type { Inventory } from '@/lib/inventory/types';
import type { ViewPreset } from '@/lib/sceneBus';
import { useAurelStore, type ExplodeLayers, type NavState } from '@/store/useAurelStore';
import { levelAnim, requestRender, unitAnim, world } from './anim';
import { peekInterior, prepareInterior } from './geometry/interior';
import { rig, shortestAngle, type Spherical } from './rig';

export const FLOORISH = new Set(['FLOOR', 'APARTMENT', 'WALKTHROUGH']);
export const BASE_FOV = 38;

let sceneTl: gsap.core.Timeline | null = null;
let camTl: gsap.core.Timeline | null = null;

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function aspect(): number {
  if (typeof window === 'undefined') return 1.6;
  return window.innerWidth / Math.max(1, window.innerHeight);
}

function fit(r: number): number {
  const a = aspect();
  return a < 1.1 ? r * Math.min(1.9, 1.15 / a) : r;
}

export const VIEW_PRESETS: Record<ViewPreset, Omit<Spherical, 'tx' | 'ty' | 'tz'> & { t: [number, number, number] }> = {
  front: { t: [0, 34, 6], r: 152, az: 0.02, pol: 1.36 },
  east: { t: [0, 34, 0], r: 150, az: Math.PI / 2, pol: 1.3 },
  west: { t: [0, 34, 0], r: 150, az: -Math.PI / 2, pol: 1.3 },
  north: { t: [0, 34, 0], r: 150, az: Math.PI, pol: 1.3 },
  aerial: { t: [0, 20, 12], r: 210, az: 0.78, pol: 0.78 },
  street: { t: [0, 22, 0], r: 74, az: 0.3, pol: 1.5 },
  top: { t: [0, 0, 6], r: 230, az: 0.0001, pol: 0.03 },
};

export function buildingPose(): Spherical {
  return { tx: 0, ty: 38, tz: 4, r: fit(188), az: 0.56, pol: 1.39 };
}

export function introStartPose(): Spherical {
  return { tx: 0, ty: 16, tz: 10, r: 52, az: -0.25, pol: 1.5 };
}

function nearestOf(current: number, options: number[]): number {
  let best = options[0];
  let bd = Infinity;
  for (const o of options) {
    const d = Math.abs(shortestAngle(current, o) - current);
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  return shortestAngle(current, best);
}

function floorPose(level: number, cur: Spherical, top: boolean): Spherical {
  const y = levelElevation(level) + 0.6;
  if (top) return { tx: 0, ty: y, tz: 0, r: fit(108), az: shortestAngle(cur.az, 0), pol: 0.015 };
  const az = nearestOf(cur.az, [Math.PI / 4, -Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4]);
  return { tx: 0, ty: y, tz: 0.5, r: fit(52), az, pol: 0.86 };
}

function apartmentPose(level: number, unitId: string, inv: Inventory | null, cur: Spherical, top: boolean): Spherical {
  const unit = inv?.units.find((u) => u.unitId === unitId);
  const layout = getFloorLayout(templateForLevel(level)).units.find((u) => u.id === unit?.layout.unit);
  const y = levelElevation(level) + 0.6;
  if (!layout) return floorPose(level, cur, top);
  const b = layout.bounds;
  const size = Math.max(b.x1 - b.x0, b.z1 - b.z0);
  const cx = (b.x0 + b.x1) / 2;
  const cz = (b.z0 + b.z1) / 2;
  if (top) return { tx: cx, ty: y, tz: cz, r: fit(size * 2.6 + 18), az: shortestAngle(cur.az, 0), pol: 0.015 };
  const south = cz > 0;
  const base = south ? 0 : Math.PI;
  const az = nearestOf(cur.az, [base + Math.PI / 5, base - Math.PI / 5]);
  return { tx: cx, ty: y, tz: cz, r: fit(size * 1.25 + 10), az, pol: 0.8 };
}

function explodedPose(distance: number, cur: Spherical): Spherical {
  const top = ROOF_ELEVATION + 5 + LEVEL_ROOF * distance;
  return { tx: 0, ty: top * 0.53, tz: 2, r: fit(120 + top * 1.35), az: cur.az, pol: 1.32 };
}

function amenityPose(nav: NavState, inv: Inventory | null): Spherical {
  const a = inv?.amenities.find((x) => x.id === nav.amenity);
  if (!a) return { tx: 0, ty: 18, tz: 14, r: fit(240), az: 0.7, pol: 0.98 };
  const [px, py, pz] = a.camera.position;
  const [tx, ty, tz] = a.camera.target;
  const dx = px - tx;
  const dy = py - ty;
  const dz = pz - tz;
  const r = Math.hypot(dx, dy, dz);
  return { tx, ty, tz, r: fit(r), az: Math.atan2(dx, dz), pol: Math.acos(dy / r) };
}

export function poseFor(nav: NavState): Spherical | null {
  const s = useAurelStore.getState();
  const cur = rig.getSpherical();
  const top = s.floorView.projection === 'top';
  switch (nav.mode) {
    case 'BUILDING':
      return buildingPose();
    case 'FLOOR':
      return floorPose(nav.level ?? 1, cur, top);
    case 'APARTMENT':
      return apartmentPose(nav.level ?? 1, nav.unit ?? '', s.inventory, cur, top);
    case 'EXPLODED':
      return explodedPose(s.explode.distance, cur);
    case 'AMENITIES':
      return amenityPose(nav, s.inventory);
    default:
      return null;
  }
}

interface LevelTarget {
  lift: number;
  cut: number;
  hidden: boolean;
  interior: number;
}

function levelTargets(nav: NavState, distance: number, layers: ExplodeLayers): Record<number, LevelTarget> {
  const out: Record<number, LevelTarget> = {};
  for (const l of ALL_LEVELS) {
    const t: LevelTarget = { lift: 0, cut: 0, hidden: false, interior: 0 };
    if (nav.mode === 'FLOOR' || nav.mode === 'APARTMENT') {
      const sel = nav.level ?? 1;
      if (l > sel) {
        t.lift = 40 + (l - sel) * 2.4;
        t.hidden = true;
      } else if (l === sel) {
        t.cut = 1;
        t.interior = 1;
      }
    } else if (nav.mode === 'WALKTHROUGH') {
      if (l === nav.level) {
        t.cut = 1;
        t.interior = 1;
      }
    } else if (nav.mode === 'EXPLODED') {
      t.lift = l === LEVEL_LOBBY ? 0 : l * distance;
      t.cut = layers.facade || l === LEVEL_LOBBY || l === LEVEL_ROOF ? 0 : 1;
    }
    out[l] = t;
  }
  return out;
}

function inventoryUnitsOn(level: number): string[] {
  const inv = useAurelStore.getState().inventory;
  return inv?.units.filter((u) => u.level === level).map((u) => u.unitId) ?? [];
}

function sphericalTween(tl: gsap.core.Timeline, to: Spherical, at: number, duration: number, opts: { phased?: boolean; fov?: number } = {}) {
  const from = rig.getSpherical();
  const proxy = { ...from, fov: rig.camera?.fov ?? BASE_FOV };
  const az = shortestAngle(from.az, to.az);
  const apply = () => {
    rig.setSpherical(proxy);
    rig.setFov(proxy.fov);
  };
  if (opts.phased) {
    const midR = Math.max(to.r * 1.55, Math.min(from.r, to.r * 2.4));
    tl.to(proxy, { az, tx: to.tx, ty: to.ty, tz: to.tz, duration: duration * 0.6, ease: 'power2.inOut', onUpdate: apply }, at);
    tl.to(proxy, { r: midR, pol: Math.min(from.pol, 1.32), duration: duration * 0.5, ease: 'power1.inOut', onUpdate: apply }, at);
    tl.to(proxy, { r: to.r, pol: to.pol, duration: duration * 0.55, ease: 'power3.inOut', onUpdate: apply }, at + duration * 0.45);
  } else {
    tl.to(proxy, { az, tx: to.tx, ty: to.ty, tz: to.tz, r: to.r, pol: to.pol, duration, ease: 'power3.inOut', onUpdate: apply }, at);
  }
  if (opts.fov !== undefined) tl.to(proxy, { fov: opts.fov, duration: duration * 0.8, ease: 'power2.inOut', onUpdate: apply }, at + duration * 0.1);
}

export function cancelCamera() {
  if (camTl) {
    camTl.kill();
    camTl = null;
  }
}

function setNearForMode(mode: NavState['mode']) {
  if (mode === 'WALKTHROUGH') rig.setNear(0.05, 2600);
  else if (mode === 'APARTMENT' || mode === 'FLOOR') rig.setNear(0.2, 4200);
  else rig.setNear(0.6, 6000);
}

function walkthroughTarget(nav: NavState) {
  const s = useAurelStore.getState();
  const unit = s.inventory?.units.find((u) => u.unitId === nav.unit);
  if (!unit) return null;
  const fi = peekInterior(unit.layout.template, s.interior.theme) ?? prepareInterior(unit.layout.template, s.interior.theme);
  const ui = fi.units[unit.layout.unit];
  const y = levelElevation(unit.level);
  return { start: ui.start, y };
}

export function runTransition(prev: NavState, next: NavState) {
  const s = useAurelStore.getState();
  const reduced = reducedMotion();
  const D = reduced ? 0.0001 : 1;
  sceneTl?.kill();
  cancelCamera();
  rig.fpActive = false;
  s.setTransitioning(true);
  const tl = gsap.timeline({
    onUpdate: requestRender,
    onComplete: () => {
      useAurelStore.getState().setTransitioning(false);
      if (next.mode === 'WALKTHROUGH') rig.fpActive = true;
      requestRender();
    },
  });
  sceneTl = tl;
  const targets = levelTargets(next, s.explode.distance, s.explode.layers);
  const floorish = FLOORISH.has(next.mode);
  const fromBuilding = !FLOORISH.has(prev.mode);
  let outEnd = 0;
  for (const l of ALL_LEVELS) {
    const a = levelAnim[l];
    const t = targets[l];
    if (t.interior < a.interior - 0.001) {
      tl.to(a, { interior: t.interior, duration: 0.5 * D, ease: 'power2.in' }, 0);
      outEnd = Math.max(outEnd, 0.4 * D);
    }
    if (t.cut < a.cut - 0.001) {
      tl.to(a, { cut: t.cut, duration: 0.65 * D, ease: 'power2.inOut' }, 0.25 * D);
      outEnd = Math.max(outEnd, 0.6 * D);
    }
  }
  const liftStart = outEnd > 0 ? outEnd : 0.3 * D;
  const rising = ALL_LEVELS.filter((l) => targets[l].lift > levelAnim[l].lift + 0.01);
  const falling = ALL_LEVELS.filter((l) => targets[l].lift < levelAnim[l].lift - 0.01).reverse();
  const stagger = next.mode === 'EXPLODED' || prev.mode === 'EXPLODED' ? 0.045 : 0.03;
  rising.forEach((l, i) => {
    const a = levelAnim[l];
    const t = targets[l];
    tl.to(
      a,
      {
        lift: t.lift,
        duration: 1.1 * D,
        ease: 'power3.inOut',
        onStart: () => {
          a.hidden = false;
        },
        onComplete: () => {
          a.hidden = t.hidden;
        },
      },
      liftStart + i * stagger * D,
    );
  });
  falling.forEach((l, i) => {
    const a = levelAnim[l];
    a.hidden = false;
    tl.to(a, { lift: targets[l].lift, duration: 1.1 * D, ease: 'power3.inOut', onComplete: () => (a.hidden = targets[l].hidden) }, liftStart + i * stagger * D);
  });
  for (const l of ALL_LEVELS) {
    if (!rising.includes(l) && !falling.includes(l)) levelAnim[l].hidden = targets[l].hidden;
  }
  const moveEnd = liftStart + 1.1 * D + Math.max(rising.length, falling.length) * stagger * D;
  const inStart = floorish && fromBuilding ? Math.max(1.0 * D, liftStart + 0.6 * D) : liftStart + 0.35 * D;
  for (const l of ALL_LEVELS) {
    const a = levelAnim[l];
    const t = targets[l];
    if (t.cut > a.cut + 0.001) tl.to(a, { cut: t.cut, duration: 0.8 * D, ease: 'power2.inOut' }, inStart);
    if (t.interior > a.interior + 0.001) tl.to(a, { interior: t.interior, duration: 1.0 * D, ease: 'power3.out' }, inStart + 0.5 * D);
  }

  const level = next.level ?? prev.level;
  if (level !== null && level !== undefined) {
    for (const code of inventoryUnitsOn(level)) {
      const ua = unitAnim(code);
      const focus = (next.mode === 'APARTMENT' || next.mode === 'WALKTHROUGH') && next.unit === code ? 1 : 0;
      const fade = (next.mode === 'APARTMENT' || next.mode === 'WALKTHROUGH') && next.unit !== code ? 1 : 0;
      tl.to(ua, { focus, fade, duration: 0.9 * D, ease: 'power2.inOut' }, next.mode === 'APARTMENT' ? 0.2 * D : 0);
    }
  }
  if (prev.level !== null && prev.level !== next.level) {
    for (const code of inventoryUnitsOn(prev.level)) tl.to(unitAnim(code), { focus: 0, fade: 0, duration: 0.5 * D }, 0);
  }

  const explode = next.mode === 'EXPLODED';
  if (explode) lastExplodeDistance = s.explode.distance;
  tl.to(
    world,
    {
      explodeLabels: explode ? 1 : 0,
      structure: explode && s.explode.layers.structure ? 1 : 0,
      layouts: explode && s.explode.layers.layouts ? 1 : 0,
      landscape: explode && !s.explode.layers.landscape ? 0 : 1,
      duration: 0.8 * D,
      ease: 'power2.inOut',
    },
    explode ? moveEnd * 0.5 : 0,
  );
  world.amenityFocus = next.mode === 'AMENITIES' ? next.amenity : null;
  tl.to(world, { amenityGlow: next.mode === 'AMENITIES' && next.amenity ? 1 : 0, duration: 0.8 * D }, 0.2 * D);

  const cam = gsap.timeline({ onUpdate: requestRender });
  camTl = cam;
  setNearForMode(next.mode === 'WALKTHROUGH' ? 'APARTMENT' : next.mode);
  if (next.mode === 'WALKTHROUGH') {
    const w = walkthroughTarget(next);
    if (w && rig.camera) {
      const startPos = rig.camera.position.clone();
      const startTarget = rig.target.clone();
      const eye = { x: w.start.x, y: w.y + 1.62, z: w.start.z };
      const look = { x: w.start.lookX, y: w.y + 1.5, z: w.start.lookZ };
      const p = { t: 0 };
      const ctrl = { x: (startPos.x + eye.x) / 2, y: Math.max(startPos.y, eye.y + 9), z: (startPos.z + eye.z) / 2 };
      cam.to(
        p,
        {
          t: 1,
          duration: 2.4 * D,
          ease: 'power2.inOut',
          onUpdate: () => {
            const t = p.t;
            const u = 1 - t;
            const px = u * u * startPos.x + 2 * u * t * ctrl.x + t * t * eye.x;
            const py = u * u * startPos.y + 2 * u * t * ctrl.y + t * t * eye.y;
            const pz = u * u * startPos.z + 2 * u * t * ctrl.z + t * t * eye.z;
            const lt = Math.min(1, t * 1.25);
            rig.setLookAt(
              px,
              py,
              pz,
              startTarget.x + (look.x - startTarget.x) * lt,
              startTarget.y + (look.y - startTarget.y) * lt,
              startTarget.z + (look.z - startTarget.z) * lt,
            );
            rig.setFov(BASE_FOV + (useAurelStore.getState().fov - BASE_FOV) * t);
          },
          onComplete: () => setNearForMode('WALKTHROUGH'),
        },
        0.15 * D,
      );
      tl.to(world, { ceilings: 1, duration: 0.6 * D }, 1.7 * D);
    }
  } else {
    tl.to(world, { ceilings: 0, duration: 0.3 * D }, 0);
    const pose = poseFor(next);
    if (pose) {
      const phased = FLOORISH.has(next.mode) && fromBuilding;
      const dur = (phased ? 2.6 : next.mode === 'BUILDING' && FLOORISH.has(prev.mode) ? 2.2 : 1.9) * D;
      const top = useAurelStore.getState().floorView.projection === 'top' && (next.mode === 'FLOOR' || next.mode === 'APARTMENT');
      sphericalTween(cam, pose, prev.mode === 'WALKTHROUGH' ? 0 : phased ? 0.05 : 0.15 * D, dur, { phased, fov: top ? 24 : BASE_FOV });
    }
  }
  if (reduced) {
    tl.progress(1);
    cam.progress(1);
  }
}

export function flyToPose(pose: Spherical, duration = 1.4, fov?: number) {
  cancelCamera();
  const cam = gsap.timeline({ onUpdate: requestRender });
  camTl = cam;
  sphericalTween(cam, pose, 0, reducedMotion() ? 0.0001 : duration, { fov });
  if (reducedMotion()) cam.progress(1);
}

export function resetView() {
  const s = useAurelStore.getState();
  if (s.nav.mode === 'WALKTHROUGH') return;
  const pose = poseFor(s.nav);
  if (pose) flyToPose(pose, 1.4, s.floorView.projection === 'top' && FLOORISH.has(s.nav.mode) ? 24 : BASE_FOV);
}

export function viewPreset(preset: ViewPreset) {
  const p = VIEW_PRESETS[preset];
  flyToPose({ tx: p.t[0], ty: p.t[1], tz: p.t[2], r: fit(p.r), az: p.az, pol: p.pol }, 1.6, BASE_FOV);
}

let lastExplodeDistance = -1;

export function applyExplode() {
  const s = useAurelStore.getState();
  if (s.nav.mode !== 'EXPLODED') return;
  if (lastExplodeDistance !== s.explode.distance) {
    if (lastExplodeDistance >= 0) flyToPose(explodedPose(s.explode.distance, rig.getSpherical()), 0.9);
    lastExplodeDistance = s.explode.distance;
  }
  const targets = levelTargets(s.nav, s.explode.distance, s.explode.layers);
  const D = reducedMotion() ? 0.0001 : 1;
  const tl = gsap.timeline({ onUpdate: requestRender });
  ALL_LEVELS.forEach((l, i) => {
    tl.to(levelAnim[l], { lift: targets[l].lift, cut: targets[l].cut, duration: 0.55 * D, ease: 'power2.out', overwrite: 'auto' }, i * 0.012 * D);
  });
  tl.to(
    world,
    {
      structure: s.explode.layers.structure ? 1 : 0,
      layouts: s.explode.layers.layouts ? 1 : 0,
      landscape: s.explode.layers.landscape ? 1 : 0,
      duration: 0.5 * D,
      overwrite: 'auto',
    },
    0,
  );
}

let skipPending = false;

export function requestSkipIntro() {
  skipPending = true;
  skipIntro();
}

export function runIntro(onDone: () => void) {
  const reduced = reducedMotion() || skipPending;
  const pose = buildingPose();
  const start = introStartPose();
  rig.setSpherical(start);
  world.intro = 0;
  const tl = gsap.timeline({
    onUpdate: requestRender,
    onComplete: () => {
      rig.introDone = true;
      onDone();
    },
  });
  sceneTl = tl;
  if (reduced) {
    world.intro = 1;
    rig.setSpherical(pose);
    tl.progress(1);
    rig.introDone = true;
    onDone();
    return tl;
  }
  tl.to(world, { intro: 1, duration: 4.2, ease: 'power2.inOut' }, 0.1);
  const cam = gsap.timeline({ onUpdate: requestRender });
  camTl = cam;
  sphericalTween(cam, pose, 0.0, 5.2, { phased: false });
  tl.add(cam, 0);
  return tl;
}

export function skipIntro() {
  if (sceneTl && !rig.introDone) sceneTl.progress(1);
}
