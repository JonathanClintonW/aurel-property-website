'use client';

import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { levelElevation } from '@/lib/architecture/constants';
import { getFloorLayout, roomAt } from '@/lib/architecture/layouts';
import { sceneBus } from '@/lib/sceneBus';
import { useAurelStore } from '@/store/useAurelStore';
import { requestRender, setContinuous } from '../anim';
import { prepareInterior, type AABB } from '../geometry/interior';
import { centerClick } from '../interaction';
import { findPath } from '../navGraph';
import { rig } from '../rig';

export const player = {
  x: 0,
  z: 0,
  yaw: 0,
  room: null as string | null,
  active: false,
  version: 0,
};

export const touchInput = { x: 0, y: 0, lookX: 0, lookY: 0 };

const RADIUS = 0.26;
const EYE = 1.62;

function resolve(px: number, pz: number, boxes: AABB[]): [number, number] {
  let x = px;
  let z = pz;
  for (let iter = 0; iter < 3; iter++) {
    let moved = false;
    for (const b of boxes) {
      const cx = Math.max(b.x0, Math.min(x, b.x1));
      const cz = Math.max(b.z0, Math.min(z, b.z1));
      const dx = x - cx;
      const dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= RADIUS * RADIUS) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        x = cx + (dx / d) * RADIUS;
        z = cz + (dz / d) * RADIUS;
      } else {
        const left = x - b.x0;
        const right = b.x1 - x;
        const top = z - b.z0;
        const bottom = b.z1 - z;
        const m = Math.min(left, right, top, bottom);
        if (m === left) x = b.x0 - RADIUS;
        else if (m === right) x = b.x1 + RADIUS;
        else if (m === top) z = b.z0 - RADIUS;
        else z = b.z1 + RADIUS;
      }
      moved = true;
    }
    if (!moved) break;
  }
  return [x, z];
}

function freeSpot(x: number, z: number, boxes: AABB[]): [number, number] {
  const ok = (px: number, pz: number) => boxes.every((b) => px < b.x0 - RADIUS || px > b.x1 + RADIUS || pz < b.z0 - RADIUS || pz > b.z1 + RADIUS);
  if (ok(x, z)) return [x, z];
  for (let r = 0.3; r < 2.4; r += 0.3) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      if (ok(px, pz)) return [px, pz];
    }
  }
  return [x, z];
}

export function InteriorWalkthrough() {
  const nav = useAurelStore((s) => s.nav);
  const inventory = useAurelStore((s) => s.inventory);
  const theme = useAurelStore((s) => s.interior.theme);
  const fov = useAurelStore((s) => s.fov);
  const { camera, gl } = useThree();
  const unit = useMemo(() => (nav.mode === 'WALKTHROUGH' ? inventory?.units.find((u) => u.unitId === nav.unit) : undefined), [nav, inventory]);
  const data = useMemo(() => {
    if (!unit) return null;
    const fi = prepareInterior(unit.layout.template, theme);
    const ui = fi.units[unit.layout.unit];
    const layout = getFloorLayout(unit.layout.template);
    const lu = layout.units.find((u) => u.id === unit.layout.unit)!;
    return { ui, colliders: [...ui.colliders, ...fi.common.colliders], layout, lu, elev: levelElevation(unit.level), template: unit.layout.template };
  }, [unit, theme]);
  const keys = useRef(new Set<string>());
  const vel = useRef(new THREE.Vector2());
  const yaw = useRef(0);
  const pitch = useRef(0);
  const pos = useRef(new THREE.Vector2());
  const bob = useRef(0);
  const glide = useRef<gsap.core.Tween | gsap.core.Timeline | null>(null);
  const initialised = useRef(false);
  const dragging = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    initialised.current = false;
    player.active = false;
    return () => {
      player.active = false;
      setContinuous('walk', false);
    };
  }, [data]);

  useEffect(() => {
    if (!data) return;
    const el = gl.domElement;
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const k = e.code;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyE'].includes(k)) {
        if (down) keys.current.add(k);
        else keys.current.delete(k);
        if (k.startsWith('Arrow')) e.preventDefault();
        if (down) {
          glide.current?.kill();
          glide.current = null;
        }
        setContinuous('walk', keys.current.size > 0);
      }
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    const blur = () => {
      keys.current.clear();
      setContinuous('walk', false);
    };
    const look = (dx: number, dy: number) => {
      yaw.current -= dx * 0.0032;
      pitch.current = Math.max(-1.2, Math.min(1.2, pitch.current - dy * 0.0032));
      requestRender();
    };
    const pd = (e: PointerEvent) => {
      if (document.pointerLockElement === el) return;
      if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45) return;
      dragging.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    const pm = (e: PointerEvent) => {
      if (document.pointerLockElement === el) {
        look(e.movementX, e.movementY);
        return;
      }
      const d = dragging.current;
      if (!d || d.id !== e.pointerId) return;
      look(e.clientX - d.x, e.clientY - d.y);
      d.x = e.clientX;
      d.y = e.clientY;
    };
    const pu = (e: PointerEvent) => {
      if (dragging.current?.id === e.pointerId) dragging.current = null;
    };
    const click = () => {
      if (document.pointerLockElement === el) centerClick(camera);
    };
    const lockChange = () => useAurelStore.getState().setPointerLocked(document.pointerLockElement === el);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('blur', blur);
    el.addEventListener('pointerdown', pd);
    window.addEventListener('pointermove', pm);
    window.addEventListener('pointerup', pu);
    window.addEventListener('pointercancel', pu);
    el.addEventListener('click', click);
    document.addEventListener('pointerlockchange', lockChange);
    const off = sceneBus.on((cmd) => {
      if (cmd.type !== 'focusRoom' || !data) return;
      goToRoom(cmd.roomId);
    });
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', blur);
      el.removeEventListener('pointerdown', pd);
      window.removeEventListener('pointermove', pm);
      window.removeEventListener('pointerup', pu);
      window.removeEventListener('pointercancel', pu);
      el.removeEventListener('click', click);
      document.removeEventListener('pointerlockchange', lockChange);
      if (document.pointerLockElement === el) document.exitPointerLock();
      off();
      keys.current.clear();
    };
  }, [data, gl, camera]);

  function doorBoxes(): AABB[] {
    if (!data) return [];
    const st = useAurelStore.getState().interior.doors;
    return data.ui.doors.filter((d) => !(st[d.id] ?? d.defaultOpen)).map((d) => d.opening);
  }

  function goToRoom(roomId: string) {
    if (!data) return;
    const target = [...data.lu.rooms, ...data.lu.balconies].find((r) => r.id === roomId);
    if (!target) return;
    const current = player.room ?? data.ui.lights[0]?.roomId;
    const path = current ? findPath(data.template, data.lu.id, current, roomId) : null;
    const s = useAurelStore.getState();
    for (const doorId of path?.doors ?? []) {
      const d = data.ui.doors.find((x) => x.id === doorId);
      if (d && !(s.interior.doors[d.id] ?? d.defaultOpen)) s.toggleDoor(d.id, false);
    }
    const cx = (target.rect.x0 + target.rect.x1) / 2;
    const cz = (target.rect.z0 + target.rect.z1) / 2;
    const [fx, fz] = freeSpot(cx, cz, data.colliders);
    const pts: Array<[number, number]> = [...(path?.points ?? []), [fx, fz]];
    glide.current?.kill();
    const tl = gsap.timeline({ onUpdate: requestRender, onComplete: () => setContinuous('glide', false) });
    setContinuous('glide', true);
    let px = pos.current.x;
    let pz = pos.current.y;
    for (const [x, z] of pts) {
      const dist = Math.hypot(x - px, z - pz);
      const targetYaw = Math.atan2(-(x - px), -(z - pz));
      let dy = targetYaw - yaw.current;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      const proxy = { x: px, z: pz };
      tl.to(proxy, {
        x,
        z,
        duration: Math.max(0.35, dist / 2.4),
        ease: 'none',
        onUpdate: () => {
          pos.current.set(proxy.x, proxy.z);
        },
      });
      tl.to(yaw, { current: yaw.current + dy, duration: 0.45, ease: 'power2.out' }, '<');
      tl.to(pitch, { current: 0, duration: 0.4 }, '<');
      px = x;
      pz = z;
    }
    glide.current = tl;
  }

  useFrame((state, dt) => {
    if (!data || !unit) return;
    if (!rig.fpActive) {
      player.active = false;
      return;
    }
    const cam = camera as THREE.PerspectiveCamera;
    if (!initialised.current) {
      const dir = new THREE.Vector3();
      cam.getWorldDirection(dir);
      yaw.current = Math.atan2(-dir.x, -dir.z);
      pitch.current = Math.asin(Math.max(-1, Math.min(1, dir.y)));
      pos.current.set(cam.position.x, cam.position.z);
      const [fx, fz] = freeSpot(pos.current.x, pos.current.y, data.colliders);
      pos.current.set(fx, fz);
      initialised.current = true;
      player.active = true;
    }
    const d = Math.min(dt, 0.05);
    const k = keys.current;
    let fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    let strafe = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
    const turn = (k.has('ArrowLeft') || k.has('KeyQ') ? 1 : 0) - (k.has('ArrowRight') || k.has('KeyE') ? 1 : 0);
    if (turn) yaw.current += turn * d * 1.7;
    fwd += -touchInput.y;
    strafe += touchInput.x;
    if (touchInput.lookX || touchInput.lookY) {
      yaw.current -= touchInput.lookX * d * 2.2;
      pitch.current = Math.max(-1.1, Math.min(1.1, pitch.current - touchInput.lookY * d * 1.6));
    }
    const len = Math.hypot(fwd, strafe);
    if (len > 1) {
      fwd /= len;
      strafe /= len;
    }
    const speed = k.has('ShiftLeft') || k.has('ShiftRight') ? 3.2 : 1.7;
    const sy = Math.sin(yaw.current);
    const cy = Math.cos(yaw.current);
    const tx = (-sy * fwd + cy * strafe) * speed;
    const tz = (-cy * fwd - sy * strafe) * speed;
    vel.current.x += (tx - vel.current.x) * (1 - Math.exp(-10 * d));
    vel.current.y += (tz - vel.current.y) * (1 - Math.exp(-10 * d));
    const moving = vel.current.lengthSq() > 0.0004;
    if (moving && !glide.current?.isActive()) {
      const boxes = data.colliders.concat(doorBoxes());
      const [nx, nz] = resolve(pos.current.x + vel.current.x * d, pos.current.y + vel.current.y * d, boxes);
      pos.current.set(nx, nz);
      bob.current += d * Math.hypot(vel.current.x, vel.current.y) * 5.2;
    }
    const active = moving || !!glide.current?.isActive() || touchInput.x !== 0 || touchInput.y !== 0 || touchInput.lookX !== 0 || touchInput.lookY !== 0;
    setContinuous('walk', active || k.size > 0);
    const bobY = Math.sin(bob.current) * 0.022 * Math.min(1, vel.current.length() / 1.7);
    cam.position.set(pos.current.x, data.elev + EYE + bobY, pos.current.y);
    cam.rotation.order = 'YXZ';
    cam.rotation.set(pitch.current, yaw.current, 0);
    if (Math.abs(cam.fov - fov) > 0.05) {
      cam.fov += (fov - cam.fov) * (1 - Math.exp(-8 * d));
      cam.updateProjectionMatrix();
      requestRender();
    }
    rig.target.set(cam.position.x - Math.sin(yaw.current) * 2, cam.position.y + Math.tan(pitch.current) * 2, cam.position.z - Math.cos(yaw.current) * 2);
    const room = roomAt(data.layout, pos.current.x, pos.current.y, data.lu.id);
    player.x = pos.current.x;
    player.z = pos.current.y;
    player.yaw = yaw.current;
    if (room?.id !== player.room) player.room = room?.id ?? player.room;
    player.version++;
    void state;
  });

  const currentRoom = useRef<string | null>(null);
  if (!data || nav.mode !== 'WALKTHROUGH') return null;
  return (
    <group position={[0, data.elev, 0]}>
      {data.ui.hotspots.map((h) => (
        <Html key={h.roomId} position={[h.x, 0.08, h.z]} center zIndexRange={[12, 0]} style={{ pointerEvents: 'auto' }}>
          <button
            type="button"
            onClick={() => goToRoom(h.roomId)}
            className="group flex flex-col items-center gap-1.5"
            aria-label={`Walk to ${h.label}`}
            data-current={currentRoom.current === h.roomId}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-champagne/80 bg-obsidian/40 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
              <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
            </span>
            <span className="whitespace-nowrap bg-obsidian/70 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory opacity-80 group-hover:opacity-100">{h.label}</span>
          </button>
        </Html>
      ))}
    </group>
  );
}
