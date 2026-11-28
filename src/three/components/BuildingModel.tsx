'use client';

import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FLOOR_H, LEVEL_LOBBY, LEVEL_ROOF, levelElevation } from '@/lib/architecture/constants';
import { useAurelStore } from '@/store/useAurelStore';
import { levelAnim } from '../anim';
import { FLOORISH } from '../director';

const FloorLayoutScene = lazy(() => import('./FloorLayoutScene'));

export const LEVEL_NODE = /^(?:level|floor|lvl)[_\s-]?(\d{1,2}|g|r|roof|lobby)$/i;

export function parseLevelName(name: string): number | null {
  const m = LEVEL_NODE.exec(name.trim());
  if (!m) return null;
  const k = m[1].toLowerCase();
  if (k === 'g' || k === 'lobby') return LEVEL_LOBBY;
  if (k === 'r' || k === 'roof') return LEVEL_ROOF;
  const n = Number(k);
  return n >= 1 && n <= 20 ? n : null;
}

interface ModelLevel {
  level: number;
  node: THREE.Object3D;
  baseY: number;
  plane: THREE.Plane;
  hit: THREE.Box3;
}

function ModelInterior({ level }: { level: number }) {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <group position={[0, levelElevation(level), 0]}>
      <Suspense fallback={null}>
        <FloorLayoutScene level={level} onHidden={() => setShown(false)} />
      </Suspense>
    </group>
  );
}

export function BuildingModel({ gltf }: { gltf: GLTF }) {
  const navigate = useAurelStore((s) => s.navigate);
  const setHoveredLevel = useAurelStore((s) => s.setHoveredLevel);
  const setPointer = useAurelStore((s) => s.setPointer);
  const selected = useAurelStore((s) => (FLOORISH.has(s.nav.mode) ? s.nav.level : null));
  const { root, levels } = useMemo(() => {
    const root = gltf.scene.clone(true);
    const levels: ModelLevel[] = [];
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
      const level = parseLevelName(o.name);
      if (level === null || levels.some((l) => l.level === level)) return;
      const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6);
      o.traverse((c) => {
        const m = c as THREE.Mesh;
        if (!m.isMesh) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const cloned = mats.map((mat) => {
          const cm = mat.clone();
          cm.clippingPlanes = [plane];
          cm.clipShadows = true;
          return cm;
        });
        m.material = Array.isArray(m.material) ? cloned : cloned[0];
      });
      levels.push({ level, node: o, baseY: o.position.y, plane, hit: new THREE.Box3().setFromObject(o) });
    });
    return { root, levels };
  }, [gltf]);

  useEffect(() => {
    if (!levels.length) console.warn('[aurel] The building model has no nodes named Level_01 … Level_20; floor interactions are disabled.');
  }, [levels]);

  useFrame(() => {
    for (const l of levels) {
      const a = levelAnim[l.level];
      l.node.position.y = l.baseY + a.lift;
      l.node.visible = !a.hidden;
      const top = levelElevation(l.level) + a.lift + FLOOR_H;
      l.plane.constant = a.cut > 0.0005 ? top - a.cut * (FLOOR_H - 0.05) : 1e6;
    }
  });

  return (
    <group name="AUREL_Model">
      <primitive object={root} />
      {levels.map((l) => {
        const size = l.hit.getSize(new THREE.Vector3());
        const center = l.hit.getCenter(new THREE.Vector3());
        return (
          <mesh
            key={l.level}
            position={center}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              const s = useAurelStore.getState();
              if (s.nav.mode !== 'BUILDING' && s.nav.mode !== 'EXPLODED') return;
              e.stopPropagation();
              setHoveredLevel(l.level);
              setPointer(e.nativeEvent.clientX, e.nativeEvent.clientY, e.pointerType !== 'mouse');
            }}
            onPointerOut={() => setHoveredLevel(null)}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              if (e.delta > 6) return;
              e.stopPropagation();
              if (l.level === LEVEL_LOBBY) navigate({ mode: 'AMENITIES', amenity: 'lobby' });
              else if (l.level === LEVEL_ROOF) navigate({ mode: 'AMENITIES', amenity: 'pool' });
              else navigate({ mode: 'FLOOR', level: l.level });
            }}
          >
            <boxGeometry args={[size.x + 0.5, size.y, size.z + 0.5]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        );
      })}
      {selected !== null && <ModelInterior key={selected} level={selected} />}
    </group>
  );
}
