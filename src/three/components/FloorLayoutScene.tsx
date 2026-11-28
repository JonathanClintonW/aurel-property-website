'use client';

import { Html, Line } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useShallow } from 'zustand/react/shallow';
import { CEILING_H, HALF_D, HALF_W, levelElevation, templateForLevel, type TemplateId } from '@/lib/architecture/constants';
import { getFloorLayout, roomAt, roomArea } from '@/lib/architecture/layouts';
import { AVAILABILITY_LABEL, formatPrice } from '@/lib/format';
import type { Unit } from '@/lib/inventory/types';
import { THEMES } from '@/lib/interior/themes';
import { useAurelStore } from '@/store/useAurelStore';
import { damp, levelAnim, requestRender, unitAnim, world } from '../anim';
import { filterState } from '../filterState';
import { prepareInterior, type CurtainObj, type DoorObj, type UnitInterior as UnitInteriorData } from '../geometry/interior';
import { getUnitFill, unitOutline } from '../geometry/tower';
import { registerInteractable, setLightRequests, type ClickHandler } from '../interaction';
import { getInteriorMaterials } from '../interiorMaterials';
import type { InteriorMaterials, InteriorSlot } from '../materials';

const STATUS_HEX = { available: '#6fb08a', reserved: '#e0a84e', sold: '#9a7f7f' } as const;
const projected = new THREE.Vector3();

function keepOnScreen(el: THREE.Object3D, camera: THREE.Camera, size: { width: number; height: number }): number[] {
  projected.setFromMatrixPosition(el.matrixWorld).project(camera);
  const x = (projected.x * 0.5 + 0.5) * size.width;
  const y = (-projected.y * 0.5 + 0.5) * size.height;
  const phone = size.width < 640;
  const left = phone ? 66 : 84;
  const right = phone ? 132 : 84;
  const top = phone ? 112 : 34;
  const near = x > -size.width * 0.15 && x < size.width * 1.15 && y > -size.height * 0.15 && y < size.height * 1.15;
  if (!near) return [x, y];
  return [Math.min(size.width - right, Math.max(left, x)), Math.min(size.height - 34, Math.max(top, y))];
}

const ROOM_PRIORITY: Record<string, number> = { living: 0, kitchen: 1, dining: 2, family: 3, master: 4, library: 5, lounge: 5, bedroom: 6, media: 6, study: 7 };
const GOLD = '#c4a47c';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function Slots({ parts, mats, cast = true, handlers }: { parts: Record<string, THREE.BufferGeometry>; mats: InteriorMaterials['mats']; cast?: boolean; handlers?: Partial<Record<string, ClickHandler>> }) {
  return (
    <>
      {Object.entries(parts).map(([slot, g]) => (
        <SlotMesh key={slot} geometry={g} material={mats[slot as InteriorSlot] ?? mats.wall} cast={cast && slot !== 'glass' && slot !== 'rug'} handler={handlers?.[slot]} />
      ))}
    </>
  );
}

function SlotMesh({ geometry, material, cast, handler }: { geometry: THREE.BufferGeometry; material: THREE.Material; cast: boolean; handler?: ClickHandler }) {
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => (handler ? registerInteractable(ref.current, handler) : undefined), [handler]);
  return (
    <mesh
      ref={ref}
      geometry={geometry}
      material={material}
      castShadow={cast}
      receiveShadow
      onClick={
        handler
          ? (e: ThreeEvent<MouseEvent>) => {
              if (e.delta > 6 || useAurelStore.getState().pointerLocked) return;
              e.stopPropagation();
              handler(e.point, e.object);
            }
          : undefined
      }
      onPointerOver={handler ? () => (document.body.style.cursor = 'pointer') : undefined}
      onPointerOut={handler ? () => (document.body.style.cursor = '') : undefined}
    />
  );
}

function DoorLeaf({ door, material, metal, interactive }: { door: DoorObj; material: THREE.Material; metal: THREE.Material; interactive: boolean }) {
  const pivot = useRef<THREE.Group>(null);
  const leaf = useRef<THREE.Mesh>(null);
  const open = useAurelStore((s) => s.interior.doors[door.id] ?? door.defaultOpen);
  const toggleDoor = useAurelStore((s) => s.toggleDoor);
  const anim = useRef(open ? 1 : 0);
  const w = door.width - 0.03;
  useEffect(() => {
    if (!interactive) return;
    return registerInteractable(leaf.current, () => {
      const s = useAurelStore.getState();
      const current = s.interior.doors[door.id] ?? door.defaultOpen;
      toggleDoor(door.id, current);
    });
  }, [interactive, door, toggleDoor]);
  useFrame((_, dt) => {
    const target = open ? 1 : 0;
    if (Math.abs(anim.current - target) < 0.001) return;
    anim.current = damp(anim.current, target, 6, Math.min(dt, 0.05));
    if (pivot.current) pivot.current.rotation.y = door.closedRot + (door.openRot - door.closedRot) * anim.current;
    requestRender();
  });
  return (
    <group ref={pivot} position={[door.hinge[0], 0, door.hinge[1]]} rotation={[0, door.closedRot + (door.openRot - door.closedRot) * (open ? 1 : 0), 0]}>
      <mesh
        ref={leaf}
        position={[w / 2 + 0.015, 1.06, 0]}
        material={material}
        castShadow
        onClick={
          interactive
            ? (e: ThreeEvent<MouseEvent>) => {
                if (e.delta > 6 || useAurelStore.getState().pointerLocked) return;
                e.stopPropagation();
                toggleDoor(door.id, open);
              }
            : undefined
        }
        onPointerOver={interactive ? () => (document.body.style.cursor = 'pointer') : undefined}
        onPointerOut={interactive ? () => (document.body.style.cursor = '') : undefined}
      >
        <boxGeometry args={[w, 2.1, door.kind === 'entry' ? 0.055 : 0.04]} />
      </mesh>
      <mesh position={[w - 0.06, 1.02, 0]} material={metal}>
        <boxGeometry args={[0.025, 0.025, door.kind === 'entry' ? 0.16 : 0.13]} />
      </mesh>
      {door.kind === 'entry' && (
        <mesh position={[w - 0.08, 1.02, 0]} material={metal}>
          <boxGeometry args={[0.02, 0.6, 0.08]} />
        </mesh>
      )}
    </group>
  );
}

function Curtain({ c, material, interactive }: { c: CurtainObj; material: THREE.Material; interactive: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const open = useAurelStore((s) => s.interior.curtains[c.room] ?? true);
  const toggle = useAurelStore((s) => s.toggleCurtain);
  const anim = useRef(open ? 1 : 0);
  useEffect(() => (interactive ? registerInteractable(mesh.current, () => toggle(c.room)) : undefined), [interactive, toggle, c.room]);
  useFrame((_, dt) => {
    const target = open ? 1 : 0;
    if (Math.abs(anim.current - target) < 0.001) return;
    anim.current = damp(anim.current, target, 5, Math.min(dt, 0.05));
    if (mesh.current) mesh.current.scale.x = 1 - anim.current * 0.86;
    requestRender();
  });
  return (
    <group position={[c.anchor[0], 0, c.anchor[1]]} rotation={[0, c.rot, 0]}>
      <mesh
        ref={mesh}
        geometry={c.geometry}
        material={material}
        scale={[1 - (open ? 1 : 0) * 0.86, 1, 1]}
        onClick={
          interactive
            ? (e: ThreeEvent<MouseEvent>) => {
                if (e.delta > 6 || useAurelStore.getState().pointerLocked) return;
                e.stopPropagation();
                toggle(c.room);
              }
            : undefined
        }
      />
    </group>
  );
}

function Downlights({ ui, mats, focused }: { ui: UnitInteriorData; mats: InteriorMaterials['mats']; focused: boolean }) {
  const lights = useAurelStore((s) => s.interior.lights);
  const toggleLight = useAurelStore((s) => s.toggleLight);
  const materials = useMemo(() => ui.lights.map(() => mats.downlight.clone()), [ui, mats]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  return (
    <>
      {ui.lights.map((l, i) =>
        l.downlights ? (
          <mesh
            key={l.roomId}
            geometry={l.downlights}
            material={materials[i]}
            material-emissiveIntensity={(lights[l.roomId] ?? true) ? 1.6 : 0.0}
            onClick={
              focused
                ? (e: ThreeEvent<MouseEvent>) => {
                    if (e.delta > 6 || useAurelStore.getState().pointerLocked) return;
                    e.stopPropagation();
                    toggleLight(l.roomId);
                  }
                : undefined
            }
          />
        ) : null,
      )}
    </>
  );
}

const UnitInterior = memo(function UnitInterior({
  unit,
  ui,
  mats,
  template,
  level,
  index,
  count,
}: {
  unit: Unit;
  ui: UnitInteriorData;
  mats: InteriorMaterials['mats'];
  template: TemplateId;
  level: number;
  index: number;
  count: number;
}) {
  const code = unit.unitId;
  const walls = useRef<THREE.Group>(null);
  const furn = useRef<THREE.Group>(null);
  const floor = useRef<THREE.Group>(null);
  const ceiling = useRef<THREE.Group>(null);
  const overlay = useRef<THREE.Mesh>(null);
  const furnishedAnim = useRef(1);
  const { mode, focused, hovered, dims, settled } = useAurelStore(
    useShallow((s) => ({
      mode: s.nav.mode,
      focused: s.nav.unit === code,
      hovered: s.hoveredUnit === code,
      dims: s.floorView.dimensions,
      settled: !s.transitioning,
    })),
  );
  const navigate = useAurelStore((s) => s.navigate);
  const setHoveredUnit = useAurelStore((s) => s.setHoveredUnit);
  const cycle = useAurelStore((s) => s.cycleMaterial);
  const toggleLight = useAurelStore((s) => s.toggleLight);
  const showToast = useAurelStore((s) => s.showToast);
  const interactive = mode === 'WALKTHROUGH' && focused;
  const hit = useMemo(() => getUnitFill(template, unit.layout.unit, 2.6), [template, unit.layout.unit]);
  const fill = useMemo(() => getUnitFill(template, unit.layout.unit, 0.02), [template, unit.layout.unit]);
  const outline = useMemo(() => unitOutline(template, unit.layout.unit).flatMap(([x0, z0, x1, z1]) => [new THREE.Vector3(x0, 0.08, z0), new THREE.Vector3(x1, 0.08, z1)]), [template, unit.layout.unit]);
  const overlayMat = useMemo(() => new THREE.MeshBasicMaterial({ color: STATUS_HEX[unit.availability], transparent: true, opacity: 0.12, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), [unit.availability]);
  useEffect(() => () => overlayMat.dispose(), [overlayMat]);
  const layoutUnit = useMemo(() => getFloorLayout(template).units.find((u) => u.id === unit.layout.unit)!, [template, unit.layout.unit]);
  const center = layoutUnit.center;

  const handlers = useMemo<Partial<Record<string, ClickHandler>>>(() => {
    if (!interactive) return {};
    const theme = THEMES[useAurelStore.getState().interior.theme];
    const say = (slot: 'fabric' | 'joinery' | 'stone') => {
      cycle(slot);
      const i = useAurelStore.getState().interior;
      const list = slot === 'fabric' ? theme.fabric : slot === 'joinery' ? theme.joinery : theme.stone;
      const label = slot === 'fabric' ? 'Upholstery' : slot === 'joinery' ? 'Joinery' : 'Stone';
      showToast(`${label}: ${list[i[slot] % list.length].name}`);
    };
    const light: ClickHandler = (p) => {
      const elev = levelElevation(level);
      const room = roomAt(getFloorLayout(template), p.x, p.z, unit.layout.unit) ?? undefined;
      if (room && p.y > elev - 1) {
        toggleLight(room.id);
        const on = useAurelStore.getState().interior.lights[room.id] ?? true;
        showToast(`${room.label || 'Room'} lights ${on ? 'on' : 'off'}`);
      }
    };
    return { fabric: () => say('fabric'), fabric2: () => say('fabric'), stone: () => say('stone'), joinery: () => say('joinery'), shade: light };
  }, [interactive, cycle, showToast, toggleLight, level, template, unit.layout.unit]);

  useFrame((_, dt) => {
    const la = levelAnim[level];
    const ua = unitAnim(code);
    const span = Math.max(0.0001, 1 - (count - 1) * 0.08);
    const local = clamp01((la.interior - index * 0.08) / span);
    const e = easeOut(local);
    const s = useAurelStore.getState();
    const m = s.nav.mode;
    const keep = 1 - ua.fade;
    const top = s.floorView.projection === 'top';
    const height = m === 'FLOOR' && !top ? 0.86 : 1;
    const fTarget = s.floorView.furnished ? 1 : 0;
    const prevF = furnishedAnim.current;
    furnishedAnim.current = damp(furnishedAnim.current, fTarget, 7, Math.min(dt, 0.05));
    if (Math.abs(furnishedAnim.current - fTarget) > 0.002) requestRender();
    const w = walls.current;
    if (w) {
      w.visible = e > 0.002;
      w.scale.y = Math.max(0.002, e * (height * keep + 0.07 * (1 - keep)));
    }
    if (floor.current) floor.current.visible = e > 0.002 && (m !== 'WALKTHROUGH' || keep > 0.5);
    const f = furn.current;
    if (f) {
      const fe = clamp01((e - 0.3) / 0.7) * furnishedAnim.current * clamp01(keep * 1.6 - 0.3);
      f.visible = fe > 0.002;
      f.scale.y = Math.max(0.002, fe);
      if (prevF !== furnishedAnim.current) requestRender();
    }
    if (ceiling.current) ceiling.current.visible = world.ceilings > 0.5 && ua.focus > 0.5;
    if (overlay.current) {
      const matchDim = filterState.active && !filterState.units.has(code);
      const target = m === 'FLOOR' ? (s.hoveredUnit === code ? 0.2 : matchDim ? 0.015 : 0.05) : 0;
      const mat = overlay.current.material as THREE.MeshBasicMaterial;
      const next = damp(mat.opacity, target * e, 10, Math.min(dt, 0.05));
      if (Math.abs(next - mat.opacity) > 0.001) requestRender();
      mat.opacity = next;
      overlay.current.visible = next > 0.005;
    }
  });

  const matchDim = filterState.active && !filterState.units.has(code);
  const lineColor = focused || hovered ? GOLD : matchDim ? '#4b4f4c' : STATUS_HEX[unit.availability];
  const showUnitLabel = mode === 'FLOOR' && settled;
  const showRooms = mode === 'APARTMENT' && focused && settled;
  const rooms = layoutUnit.rooms;

  return (
    <group name={`Unit_${code}`}>
      <group ref={floor}>
        <Slots parts={ui.floor} mats={mats} cast={false} />
      </group>
      <group ref={walls}>
        <Slots parts={ui.walls} mats={mats} />
        {ui.doors.map((d) => (
          <DoorLeaf key={d.id} door={d} material={mats.door} metal={mats.metal} interactive={interactive} />
        ))}
        {ui.curtains.map((c) => (
          <Curtain key={c.id} c={c} material={mats.curtain} interactive={interactive} />
        ))}
      </group>
      <group ref={furn}>
        <Slots parts={ui.furniture} mats={mats} handlers={handlers} />
      </group>
      <group ref={ceiling} visible={false}>
        {ui.ceiling && <mesh geometry={ui.ceiling} material={mats.ceiling} />}
        <Downlights ui={ui} mats={mats} focused={interactive} />
      </group>
      <mesh ref={overlay} geometry={fill} material={overlayMat} renderOrder={3} />
      {(mode === 'FLOOR' || (mode === 'APARTMENT' && focused)) && (
        <Line points={outline} segments color={lineColor} lineWidth={focused || hovered ? 3 : 2} transparent opacity={0.95} depthTest={false} renderOrder={6} />
      )}
      {(mode === 'FLOOR' || mode === 'APARTMENT') && (
        <mesh
          geometry={hit}
          visible={false}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredUnit(code);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            if (useAurelStore.getState().hoveredUnit === code) setHoveredUnit(null);
            document.body.style.cursor = '';
          }}
          onClick={(e) => {
            if (e.delta > 6 || useAurelStore.getState().transitioning) return;
            e.stopPropagation();
            if (!focused) navigate({ mode: 'APARTMENT', unit: code });
          }}
        >
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
      {showUnitLabel && (
        <Html position={[center.x, CEILING_H + 0.6, center.z]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'auto' }} calculatePosition={keepOnScreen}>
          <button
            type="button"
            onClick={() => navigate({ mode: 'APARTMENT', unit: code })}
            onPointerEnter={() => setHoveredUnit(code)}
            onPointerLeave={() => setHoveredUnit(null)}
            className={`glass-strong flex flex-col items-start gap-1 px-2 py-1.5 sm:min-w-[148px] sm:px-3 sm:py-2 text-left transition-colors ${hovered ? 'border-champagne' : ''} ${matchDim ? 'opacity-40' : ''}`}
            aria-label={`Residence ${code}, ${unit.typeLabel}, ${AVAILABILITY_LABEL[unit.availability]}, ${formatPrice(unit.price)}`}
          >
            <span className="flex w-full items-center justify-between gap-3">
              <span className="font-serif text-[19px] leading-none text-ivory">{code}</span>
              <span className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.18em]" style={{ color: STATUS_HEX[unit.availability] }}>
                <span className={`inline-block h-1.5 w-1.5 ${unit.availability === 'available' ? 'rounded-full' : unit.availability === 'sold' ? 'rotate-45' : ''}`} style={{ background: STATUS_HEX[unit.availability] }} />
                {AVAILABILITY_LABEL[unit.availability]}
              </span>
            </span>
            <span className="hidden text-[10px] uppercase tracking-[0.16em] text-ivory/60 sm:block">
              {unit.bedrooms} bed &middot; {unit.totalArea} m&sup2;
            </span>
            {dims ? (
              <span className="hidden text-[10px] tabular text-champagne-soft sm:block">
                {(layoutUnit.bounds.x1 - layoutUnit.bounds.x0).toFixed(1)} &times; {(layoutUnit.bounds.z1 - layoutUnit.bounds.z0).toFixed(1)} m
              </span>
            ) : (
              <span className="hidden text-[11px] tabular text-champagne-soft sm:block">{unit.availability === 'sold' ? 'Sold' : formatPrice(unit.price, 'USD', true)}</span>
            )}
          </button>
        </Html>
      )}
      {showRooms &&
        rooms
          .filter((r) => r.label && roomArea(r) >= 3.5)
          .map((r) => (
            <Html key={r.id} position={[(r.rect.x0 + r.rect.x1) / 2, 0.25, (r.rect.z0 + r.rect.z1) / 2]} center zIndexRange={[15, 0]} className="html-label">
              <span className="block text-center">
                <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{r.label}</span>
                <span className="block text-[9px] tabular text-champagne-soft drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  {dims ? `${(r.rect.x1 - r.rect.x0).toFixed(1)} × ${(r.rect.z1 - r.rect.z0).toFixed(1)} m` : `${roomArea(r).toFixed(1)} m²`}
                </span>
              </span>
            </Html>
          ))}
    </group>
  );
});

function CommonInterior({ common, mats, level }: { common: ReturnType<typeof prepareInterior>['common']; mats: InteriorMaterials['mats']; level: number }) {
  const walls = useRef<THREE.Group>(null);
  useFrame(() => {
    const e = easeOut(levelAnim[level].interior);
    if (walls.current) {
      walls.current.visible = e > 0.002;
      walls.current.scale.y = Math.max(0.002, e);
    }
  });
  return (
    <group name="Common">
      <Slots parts={common.floor} mats={mats} cast={false} />
      <group ref={walls}>
        <Slots parts={common.walls} mats={mats} />
      </group>
    </group>
  );
}

function PlateDimensions() {
  const pts = useMemo(
    () => ({
      south: [new THREE.Vector3(-HALF_W, 0.1, HALF_D + 3.6), new THREE.Vector3(HALF_W, 0.1, HALF_D + 3.6)],
      east: [new THREE.Vector3(HALF_W + 3.0, 0.1, -HALF_D), new THREE.Vector3(HALF_W + 3.0, 0.1, HALF_D)],
      ticks: [
        new THREE.Vector3(-HALF_W, 0.1, HALF_D + 3.0),
        new THREE.Vector3(-HALF_W, 0.1, HALF_D + 4.2),
        new THREE.Vector3(HALF_W, 0.1, HALF_D + 3.0),
        new THREE.Vector3(HALF_W, 0.1, HALF_D + 4.2),
        new THREE.Vector3(HALF_W + 2.4, 0.1, -HALF_D),
        new THREE.Vector3(HALF_W + 3.6, 0.1, -HALF_D),
        new THREE.Vector3(HALF_W + 2.4, 0.1, HALF_D),
        new THREE.Vector3(HALF_W + 3.6, 0.1, HALF_D),
      ],
    }),
    [],
  );
  return (
    <group>
      <Line points={pts.south} color={GOLD} lineWidth={1.2} depthTest={false} renderOrder={6} />
      <Line points={pts.east} color={GOLD} lineWidth={1.2} depthTest={false} renderOrder={6} />
      <Line points={pts.ticks} segments color={GOLD} lineWidth={1.2} depthTest={false} renderOrder={6} />
      <Html position={[0, 0.1, HALF_D + 3.6]} center className="html-label" calculatePosition={keepOnScreen}>
        <span className="bg-obsidian/80 px-2 py-0.5 text-[10px] font-semibold tabular tracking-[0.14em] text-champagne-soft">32.0 m</span>
      </Html>
      <Html position={[HALF_W + 3.0, 0.1, 0]} center className="html-label" calculatePosition={keepOnScreen}>
        <span className="bg-obsidian/80 px-2 py-0.5 text-[10px] font-semibold tabular tracking-[0.14em] text-champagne-soft">24.0 m</span>
      </Html>
    </group>
  );
}

export default function FloorLayoutScene({ level, onHidden }: { level: number; onHidden: () => void }) {
  const template = templateForLevel(level);
  const theme = useAurelStore((s) => s.interior.theme);
  const variants = useAurelStore(useShallow((s) => ({ fabric: s.interior.fabric, joinery: s.interior.joinery, stone: s.interior.stone })));
  const inventory = useAurelStore((s) => s.inventory);
  const { mode, dims, selectedHere, focusUnit, roomLights } = useAurelStore(
    useShallow((s) => ({
      mode: s.nav.mode,
      dims: s.floorView.dimensions,
      selectedHere: s.nav.level === level,
      focusUnit: s.nav.unit,
      roomLights: s.interior.lights,
    })),
  );
  const fi = useMemo(() => prepareInterior(template, theme), [template, theme]);
  const im = getInteriorMaterials(theme);
  const units = useMemo(() => inventory?.units.filter((u) => u.level === level) ?? [], [inventory, level]);
  const root = useRef<THREE.Group>(null);
  const hiddenSent = useRef(false);

  useEffect(() => {
    im.setVariants(variants);
    requestRender();
  }, [im, variants]);

  useEffect(() => {
    requestRender();
  }, [fi]);

  useEffect(() => {
    if (!selectedHere || mode !== 'WALKTHROUGH') return;
    const unit = units.find((u) => u.unitId === focusUnit);
    const ui = unit ? fi.units[unit.layout.unit] : undefined;
    if (!ui) return;
    const y = levelElevation(level) + 2.35;
    const color = new THREE.Color(THEMES[theme].lightColor);
    setLightRequests(
      ui.lights
        .filter((l) => l.area >= 3 && (roomLights[l.roomId] ?? true))
        .sort((a, b) => (ROOM_PRIORITY[a.type] ?? 9) - (ROOM_PRIORITY[b.type] ?? 9) || b.area - a.area)
        .map((l) => ({ x: l.x, y, z: l.z, intensity: 5 + l.area * 0.38, distance: Math.sqrt(l.area) * 1.9 + 2.5, color, nightScaled: false })),
    );
    return () => setLightRequests([]);
  }, [selectedHere, mode, units, focusUnit, fi, roomLights, level, theme]);

  useEffect(() => {
    if (!selectedHere || mode === 'WALKTHROUGH') return;
    const y = levelElevation(level) + 2.3;
    setLightRequests(
      units.map((u) => {
        const c = getFloorLayout(template).units.find((x) => x.id === u.layout.unit)!.center;
        return { x: c.x, y, z: c.z, intensity: 18, distance: 14, color: new THREE.Color(THEMES[theme].lightColor), nightScaled: true };
      }),
    );
    return () => setLightRequests([]);
  }, [selectedHere, mode, units, template, level, theme]);

  useFrame(() => {
    const a = levelAnim[level];
    const g = root.current;
    if (!g) return;
    g.visible = a.interior > 0.001;
    const s = useAurelStore.getState();
    const stillSelected = s.nav.level === level && (s.nav.mode === 'FLOOR' || s.nav.mode === 'APARTMENT' || s.nav.mode === 'WALKTHROUGH');
    if (!stillSelected && a.interior <= 0.001 && !hiddenSent.current) {
      hiddenSent.current = true;
      onHidden();
    }
    if (stillSelected) hiddenSent.current = false;
  });

  return (
    <group ref={root} name={`Layout_${level}`}>
      <CommonInterior common={fi.common} mats={im.mats} level={level} />
      {units.map((u, i) => (
        <UnitInterior key={u.unitId} unit={u} ui={fi.units[u.layout.unit]} mats={im.mats} template={template} level={level} index={i} count={units.length} />
      ))}
      {dims && mode === 'FLOOR' && <PlateDimensions />}
    </group>
  );
}
