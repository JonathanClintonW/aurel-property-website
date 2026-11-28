'use client';

import { Line } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  FLOOR_H,
  HALF_D,
  HALF_W,
  LEVEL_LOBBY,
  LEVEL_ROOF,
  LOBBY_H,
  RESIDENTIAL_LEVELS,
  ROOF_ELEVATION,
  SLAB_T,
  levelElevation,
  templateForLevel,
} from '@/lib/architecture/constants';
import { getFloorLayout } from '@/lib/architecture/layouts';
import { useAurelStore } from '@/store/useAurelStore';
import { damp, levelAnim, requestRender, world } from '../anim';
import { assets } from '../assets';
import { FLOORISH } from '../director';
import { filterState } from '../filterState';
import { getLevelGlass, getMassing, getShell, getStructure, getUnitFill } from '../geometry/tower';

const FloorLayoutScene = lazy(() => import('./FloorLayoutScene'));

const GOLD = new THREE.Color('#c4a47c');
const BLACK = new THREE.Color('#000000');

function boxEdges(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): THREE.Vector3[] {
  const c = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y0, z1],
    [x0, y0, z1],
    [x0, y1, z0],
    [x1, y1, z0],
    [x1, y1, z1],
    [x0, y1, z1],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const e = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7];
  return e.map((i) => c[i]);
}

const OUT = 0.45;
const FLOOR_OUTLINE = boxEdges(-HALF_W - OUT, -SLAB_T - 0.02, -HALF_D - OUT, HALF_W + OUT, FLOOR_H - SLAB_T + 0.02, HALF_D + OUT);
const SECTION_LOOP = [
  new THREE.Vector3(-HALF_W - 0.3, 0, -HALF_D - 0.3),
  new THREE.Vector3(HALF_W + 0.3, 0, -HALF_D - 0.3),
  new THREE.Vector3(HALF_W + 0.3, 0, HALF_D + 0.3),
  new THREE.Vector3(-HALF_W - 0.3, 0, HALF_D + 0.3),
  new THREE.Vector3(-HALF_W - 0.3, 0, -HALF_D - 0.3),
];
const HIT_FLOOR = new THREE.BoxGeometry(HALF_W * 2 + 1.2, FLOOR_H, HALF_D * 2 + 1.2).translate(0, FLOOR_H / 2 - SLAB_T, 0);
const HIT_LOBBY = new THREE.BoxGeometry(HALF_W * 2 + 1.2, LOBBY_H, HALF_D * 2 + 1.2).translate(0, LOBBY_H / 2, 0);
const HIT_ROOF = new THREE.BoxGeometry(HALF_W * 2 + 1.2, 5.2, HALF_D * 2 + 1.2).translate(0, 2.6, 0);
const LOBBY_OUTLINE = boxEdges(-HALF_W - OUT, 0, -HALF_D - OUT, HALF_W + OUT, LOBBY_H - SLAB_T, HALF_D + OUT);
const ROOF_OUTLINE = boxEdges(-HALF_W - OUT - 0.9, -SLAB_T, -HALF_D - OUT - 0.9, HALF_W + OUT + 0.9, 5.3, HALF_D + OUT + 0.9);
const INVISIBLE = new THREE.MeshBasicMaterial({ visible: false });

const STATUS_MATS = {
  available: new THREE.MeshStandardMaterial({ color: '#6fb08a', roughness: 0.6, emissive: '#2f6a4a', emissiveIntensity: 0.25 }),
  reserved: new THREE.MeshStandardMaterial({ color: '#e0a84e', roughness: 0.6, emissive: '#6a4a18', emissiveIntensity: 0.25 }),
  sold: new THREE.MeshStandardMaterial({ color: '#9a7f7f', roughness: 0.8 }),
};
const MASSING_MAT = new THREE.MeshStandardMaterial({ color: '#efe9de', roughness: 0.7 });

function useHover(level: number) {
  const setHoveredLevel = useAurelStore((s) => s.setHoveredLevel);
  const setPointer = useAurelStore((s) => s.setPointer);
  const navigate = useAurelStore((s) => s.navigate);
  return useMemo(() => {
    const canInteract = () => {
      const s = useAurelStore.getState();
      return (s.nav.mode === 'BUILDING' || s.nav.mode === 'EXPLODED') && s.introPhase === 'ready' && !s.transitioning;
    };
    const select = () => {
      if (level === LEVEL_LOBBY) navigate({ mode: 'AMENITIES', amenity: 'lobby' });
      else if (level === LEVEL_ROOF) navigate({ mode: 'AMENITIES', amenity: 'pool' });
      else navigate({ mode: 'FLOOR', level });
    };
    return {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        if (!canInteract()) return;
        e.stopPropagation();
        setHoveredLevel(level);
        setPointer(e.nativeEvent.clientX, e.nativeEvent.clientY, e.pointerType !== 'mouse');
        document.body.style.cursor = 'pointer';
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => {
        if (!canInteract()) return;
        e.stopPropagation();
        if (useAurelStore.getState().hoveredLevel !== level) setHoveredLevel(level);
        setPointer(e.nativeEvent.clientX, e.nativeEvent.clientY, e.pointerType !== 'mouse');
      },
      onPointerOut: () => {
        if (useAurelStore.getState().hoveredLevel === level && !useAurelStore.getState().pointer.touch) setHoveredLevel(null);
        document.body.style.cursor = '';
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        if (!canInteract() || e.delta > 6) return;
        e.stopPropagation();
        const s = useAurelStore.getState();
        if (s.pointer.touch && s.hoveredLevel !== level) {
          setHoveredLevel(level);
          setPointer(e.nativeEvent.clientX, e.nativeEvent.clientY, true);
          return;
        }
        document.body.style.cursor = '';
        select();
      },
    };
  }, [level, navigate, setHoveredLevel, setPointer]);
}

function OutlineLine({ points, lineRef, width = 2.4 }: { points: THREE.Vector3[]; lineRef: React.RefObject<THREE.Object3D | null>; width?: number }) {
  return (
    <Line
      ref={lineRef as React.RefObject<never>}
      points={points}
      segments
      color="#c4a47c"
      lineWidth={width}
      transparent
      opacity={0}
      depthWrite={false}
      visible={false}
      raycast={() => null}
      renderOrder={5}
    />
  );
}

function setLineOpacity(obj: THREE.Object3D | null, o: number) {
  if (!obj) return;
  const mat = (obj as THREE.Mesh).material as (THREE.Material & { opacity: number }) | undefined;
  if (mat) mat.opacity = o;
  else
    for (const child of obj.children) {
      const cm = (child as THREE.Mesh).material as (THREE.Material & { opacity: number }) | undefined;
      if (cm) cm.opacity = o;
    }
  obj.visible = o > 0.01;
}

function FloorMesh({ level }: { level: number }) {
  const template = templateForLevel(level);
  const shell = getShell(template);
  const glass = getLevelGlass(level);
  const lm = assets.levels[level];
  const group = useRef<THREE.Group>(null);
  const facade = useRef<THREE.Group>(null);
  const structure = useRef<THREE.Mesh>(null);
  const massing = useRef<THREE.Group>(null);
  const outline = useRef<THREE.Object3D>(null);
  const section = useRef<THREE.Object3D>(null);
  const handlers = useHover(level);
  const selected = useAurelStore((s) => s.nav.level === level && FLOORISH.has(s.nav.mode));
  const units = useAurelStore((s) => s.inventory?.units);
  const [showInterior, setShowInterior] = useState(false);
  useEffect(() => {
    if (selected) setShowInterior(true);
  }, [selected]);
  const fills = useMemo(() => {
    const layout = getFloorLayout(template);
    return layout.units.map((u) => {
      const inv = units?.find((x) => x.level === level && x.layout.unit === u.id);
      return { id: u.id, geometry: getUnitFill(template, u.id, 0.05), status: inv?.availability ?? 'available' };
    });
  }, [template, units, level]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const a = levelAnim[level];
    g.position.y = levelElevation(level) + a.lift;
    g.visible = !a.hidden;
    if (!g.visible) return;
    const s = useAurelStore.getState();
    const mode = s.nav.mode;
    const hoverT = s.hoveredLevel === level && (mode === 'BUILDING' || mode === 'EXPLODED') ? 1 : 0;
    let dimT = 0;
    if (mode === 'BUILDING') {
      if (s.hoveredLevel !== null && s.hoveredLevel !== level) dimT = 0.5;
      else if (filterState.active && !filterState.levels.has(level)) dimT = 0.62;
    } else if (FLOORISH.has(mode) && s.nav.level !== null && level < s.nav.level) dimT = 0.55;
    else if (mode === 'EXPLODED' && s.hoveredLevel !== null && s.hoveredLevel !== level) dimT = 0.35;
    const matchT = mode === 'BUILDING' && filterState.active && filterState.levels.has(level) ? 1 : 0;
    const d = Math.min(dt, 0.05);
    const ph = a.hover;
    const pd = a.dim;
    const pm = a.match;
    a.hover = damp(a.hover, hoverT, 12, d);
    a.dim = damp(a.dim, dimT, 8, d);
    a.match = damp(a.match, matchT, 8, d);
    const moving = Math.abs(a.hover - hoverT) > 0.002 || Math.abs(a.dim - dimT) > 0.002 || Math.abs(a.match - matchT) > 0.002;
    if (moving || ph !== a.hover || pd !== a.dim || pm !== a.match) {
      const k = 1 - a.dim * 0.72 + a.hover * 0.2;
      for (const m of Object.values(lm.mats)) {
        m.color.copy(m.userData.baseColor as THREE.Color).multiplyScalar(k);
        m.emissive.copy(m.userData.baseEmissive as THREE.Color).lerp(GOLD, a.hover * 0.24 + a.match * 0.06);
        m.envMapIntensity = (m.userData.baseEnv as number) * (1 - a.dim * 0.5 + a.hover * 0.3);
      }
      if (moving) requestRender();
    }
    const cut = a.cut;
    lm.plane.constant = cut > 0.0005 ? g.position.y + (FLOOR_H - SLAB_T) - cut * (FLOOR_H - SLAB_T - 0.05) : 1e6;
    if (facade.current) facade.current.visible = cut < 0.999;
    if (section.current) {
      const o = cut > 0.001 && cut < 0.999 ? Math.sin(cut * Math.PI) : 0;
      setLineOpacity(section.current, o);
      section.current.position.y = FLOOR_H - SLAB_T - cut * (FLOOR_H - SLAB_T - 0.05);
    }
    if (structure.current) structure.current.visible = world.structure > 0.02;
    if (massing.current) {
      massing.current.visible = world.layouts > 0.02;
      massing.current.scale.y = Math.max(0.001, world.layouts);
    }
    setLineOpacity(outline.current, Math.max(a.hover, a.match * 0.5));
  });

  return (
    <group ref={group} name={`Level_${String(level).padStart(2, '0')}`} userData={{ level }}>
      <mesh geometry={shell.slab} material={lm.mats.slab} castShadow receiveShadow raycast={() => null} />
      <group ref={facade} name="Facade">
        <mesh geometry={shell.stone} material={lm.mats.stone} castShadow receiveShadow raycast={() => null} />
        <mesh geometry={shell.fins} material={lm.mats.fins} castShadow raycast={() => null} />
        <mesh geometry={shell.frames} material={lm.mats.frames} raycast={() => null} />
        <mesh geometry={glass} material={lm.mats.glass} raycast={() => null} renderOrder={1} />
        {shell.decks && <mesh geometry={shell.decks} material={lm.mats.decks} receiveShadow castShadow raycast={() => null} />}
        {shell.railGlass && <mesh geometry={shell.railGlass} material={lm.mats.railGlass} raycast={() => null} renderOrder={2} />}
        {shell.rails && <mesh geometry={shell.rails} material={lm.mats.rails} raycast={() => null} />}
        {shell.planters && <mesh geometry={shell.planters} material={lm.mats.planters} castShadow raycast={() => null} />}
        {shell.green && <mesh geometry={shell.green} material={lm.mats.green} castShadow raycast={() => null} />}
        {shell.soffit && <mesh geometry={shell.soffit} material={lm.mats.soffit} raycast={() => null} />}
      </group>
      <mesh ref={structure} geometry={getStructure()} material={assets.exterior.concrete} visible={false} castShadow raycast={() => null} />
      <group ref={massing} visible={false}>
        <mesh geometry={getMassing(template)} material={MASSING_MAT} raycast={() => null} />
        {fills.map((f) => (
          <mesh key={f.id} geometry={f.geometry} material={STATUS_MATS[f.status]} raycast={() => null} />
        ))}
      </group>
      <mesh geometry={HIT_FLOOR} material={INVISIBLE} {...handlers} />
      <OutlineLine points={FLOOR_OUTLINE} lineRef={outline} />
      <group ref={section as React.RefObject<THREE.Group | null>}>
        <Line points={SECTION_LOOP} color="#e8cfa4" lineWidth={2.2} transparent opacity={0} depthWrite={false} raycast={() => null} />
      </group>
      {showInterior && (
        <Suspense fallback={null}>
          <FloorLayoutScene level={level} onHidden={() => setShowInterior(false)} />
        </Suspense>
      )}
    </group>
  );
}

function LevelShell({
  level,
  children,
  hit,
  outlinePoints,
}: {
  level: number;
  children: React.ReactNode;
  hit: THREE.BufferGeometry;
  outlinePoints: THREE.Vector3[];
}) {
  const group = useRef<THREE.Group>(null);
  const outline = useRef<THREE.Object3D>(null);
  const handlers = useHover(level);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const a = levelAnim[level];
    g.position.y = levelElevation(level) + a.lift;
    g.visible = !a.hidden;
    const s = useAurelStore.getState();
    const hoverT = s.hoveredLevel === level && (s.nav.mode === 'BUILDING' || s.nav.mode === 'EXPLODED') ? 1 : 0;
    const prev = a.hover;
    a.hover = damp(a.hover, hoverT, 12, Math.min(dt, 0.05));
    if (Math.abs(a.hover - hoverT) > 0.002) requestRender();
    if (prev !== a.hover) setLineOpacity(outline.current, a.hover);
  });
  return (
    <group ref={group} name={level === LEVEL_ROOF ? 'Level_R' : 'Level_G'}>
      {children}
      <mesh geometry={hit} material={INVISIBLE} {...handlers} />
      <OutlineLine points={outlinePoints} lineRef={outline} />
    </group>
  );
}

const LOD_CENTER = new THREE.Vector3(0, 3, 0);
const LOD_DISTANCE = 210;

const PAVILION_CAST = new Set(['slab', 'stone', 'bronze', 'woodDark', 'stoneDark', 'fabric', 'fabricDark', 'leather', 'wood', 'metal', 'rubber', 'trunk', 'foliage', 'canopy', 'roofGrass']);

function Parts({ parts, override }: { parts: Record<string, THREE.BufferGeometry>; override?: Record<string, THREE.Material> }) {
  const lib = assets.exterior;
  return (
    <>
      {Object.entries(parts).map(([slot, g]) => (
        <mesh
          key={slot}
          geometry={g}
          material={override?.[slot] ?? lib[slot] ?? lib.stone}
          castShadow={PAVILION_CAST.has(slot)}
          receiveShadow
          raycast={() => null}
        />
      ))}
    </>
  );
}

function useGlassMaterial(base: THREE.MeshStandardMaterial, focusIds: string[]) {
  const mat = useMemo(() => {
    const m = base.clone();
    m.userData = { ...base.userData };
    return m;
  }, [base]);
  useFrame(() => {
    const focused = world.amenityFocus !== null && focusIds.includes(world.amenityFocus);
    const target = focused ? 0.08 + (1 - world.amenityGlow) * 0.22 : 0.3;
    if (Math.abs(mat.opacity - target) > 0.002) {
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, target, 0.15);
      requestRender();
    }
  });
  return mat;
}

function Lobby() {
  const podium = assets.podium;
  const lobbyGlass = useGlassMaterial(assets.exterior.lobbyGlass, ['lobby']);
  const westGlass = useGlassMaterial(assets.exterior.lobbyGlass, ['lounge', 'cowork']);
  const eastGlass = useGlassMaterial(assets.exterior.lobbyGlass, ['fitness', 'spa']);
  const plunge = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#5aa7b5',
        roughness: 0.05,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85,
        normalMap: assets.textures.water,
        normalScale: new THREE.Vector2(0.15, 0.15),
      }),
    [],
  );
  const pavilions = useRef<THREE.Group>(null);
  const props = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    if (pavilions.current) pavilions.current.visible = world.landscape > 0.5;
    if (props.current) {
      const near = camera.position.distanceTo(LOD_CENTER) < LOD_DISTANCE;
      if (props.current.visible !== near) {
        props.current.visible = near;
        requestRender();
      }
    }
  });
  return (
    <LevelShell level={LEVEL_LOBBY} hit={HIT_LOBBY} outlinePoints={LOBBY_OUTLINE}>
      <Parts parts={podium.lobby.shell} />
      <group ref={props} name="InteriorProps_LOD">
        <Parts parts={podium.lobby.props} />
        <Parts parts={podium.west.props} />
        <Parts parts={podium.east.props} />
      </group>
      <mesh geometry={podium.lobbyGlass} material={lobbyGlass} raycast={() => null} renderOrder={2} />
      <group ref={pavilions} name="Pavilions">
        <Parts parts={podium.west.shell} />
        <Parts parts={podium.east.shell} />
        <mesh geometry={podium.westGlass} material={westGlass} raycast={() => null} renderOrder={2} />
        <mesh geometry={podium.eastGlass} material={eastGlass} raycast={() => null} renderOrder={2} />
        <mesh geometry={podium.plunge} material={plunge} raycast={() => null} />
      </group>
    </LevelShell>
  );
}

function Roof() {
  const roof = assets.roof;
  const water = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#3fa3b8',
        roughness: 0.04,
        metalness: 0.05,
        envMapIntensity: 1.6,
        transparent: true,
        opacity: 0.9,
        normalMap: assets.textures.water,
        normalScale: new THREE.Vector2(0.22, 0.22),
        emissive: '#0d4c5c',
        emissiveIntensity: 0.25,
      }),
    [],
  );
  useEffect(() => {
    water.normalMap!.repeat.set(4, 1.2);
  }, [water]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (water.normalMap) water.normalMap.offset.set(t * 0.012, t * 0.008);
  });
  return (
    <LevelShell level={LEVEL_ROOF} hit={HIT_ROOF} outlinePoints={ROOF_OUTLINE}>
      <Parts parts={roof.parts} />
      <mesh geometry={roof.water} material={water} raycast={() => null} receiveShadow />
    </LevelShell>
  );
}

export function Tower() {
  return (
    <group name="AUREL_Tower">
      <Lobby />
      {RESIDENTIAL_LEVELS.map((l) => (
        <FloorMesh key={l} level={l} />
      ))}
      <Roof />
    </group>
  );
}

export const TOWER_TOP = ROOF_ELEVATION;
export { BLACK };
