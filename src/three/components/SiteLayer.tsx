'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { QUALITY_PRESETS } from '@/lib/quality';
import { useAurelStore } from '@/store/useAurelStore';
import { world } from '../anim';
import { assets } from '../assets';
import { SEAWALL_Z, type Lane, type TreeSpec } from '../geometry/site';
import { sampleSky } from '../timeOfDay';

const GROUND_SLOTS = new Set(['ground', 'grass', 'asphalt', 'paint', 'pavers', 'drive', 'curb']);
const CAST_SLOTS = new Set(['hedge', 'teak', 'metalDark', 'bronze', 'playColor', 'playColor2', 'stoneLight', 'stoneDark', 'concrete', 'cushionWhite']);

const swayUniforms = { uTime: { value: 0 } };

function swayMaterial(color: string, roughness = 0.9) {
  const m = new THREE.MeshStandardMaterial({ color, roughness });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = swayUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  float hgt = max(0.0, ip.y * 0.06 + position.y * 0.5);
  float ph = ip.x * 0.071 + ip.z * 0.053;
  transformed.x += sin(uTime * 1.1 + ph) * 0.035 * hgt;
  transformed.z += cos(uTime * 0.9 + ph * 1.3) * 0.028 * hgt;
#endif`,
      );
  };
  m.customProgramCacheKey = () => 'aurel-sway';
  return m;
}

function Trees({ specs, density }: { specs: TreeSpec[]; density: number }) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const columns = useRef<THREE.InstancedMesh>(null);
  const fronds = useRef<THREE.InstancedMesh>(null);
  const list = useMemo(() => specs.filter((_, i) => (i * 0.618) % 1 < density), [specs, density]);
  const counts = useMemo(() => {
    const round = list.filter((t) => t.kind === 'round').length;
    const column = list.filter((t) => t.kind === 'column').length;
    const palm = list.filter((t) => t.kind === 'palm').length;
    return { trunks: list.length, crowns: round * 4, columns: column, fronds: palm * 7 };
  }, [list]);
  const geo = useMemo(
    () => ({
      trunk: new THREE.CylinderGeometry(0.12, 0.2, 1, 7).translate(0, 0.5, 0),
      crown: new THREE.IcosahedronGeometry(1, 1),
      column: new THREE.IcosahedronGeometry(1, 2),
      frond: (() => {
        const g = new THREE.ConeGeometry(0.5, 3.2, 4, 1, true);
        g.rotateZ(Math.PI / 2.2);
        g.translate(1.5, -0.2, 0);
        g.scale(1, 0.35, 1);
        return g;
      })(),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      trunk: new THREE.MeshStandardMaterial({ color: '#5b4836', roughness: 0.95 }),
      crown: swayMaterial('#5d7a45'),
      column: swayMaterial('#4a6838'),
      frond: swayMaterial('#6b8a4a'),
    }),
    [],
  );
  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    let ti = 0;
    let ci = 0;
    let coi = 0;
    let fi = 0;
    let seed = 3;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (const t of list) {
      const base = t.y ?? 0;
      const sc = t.s;
      const trunkH = t.kind === 'palm' ? 7.5 * sc : t.kind === 'column' ? 2.2 * sc : 3.2 * sc;
      p.set(t.x, base, t.z);
      s.set(sc * (t.kind === 'palm' ? 0.8 : 1), trunkH, sc * (t.kind === 'palm' ? 0.8 : 1));
      m.compose(p, q.identity(), s);
      trunks.current?.setMatrixAt(ti++, m);
      if (t.kind === 'round') {
        for (let k = 0; k < 4; k++) {
          const a = k * 2.1 + rnd();
          const r = k === 0 ? 0 : 1.3 * sc;
          p.set(t.x + Math.cos(a) * r, base + trunkH + 1.6 * sc + (k === 0 ? 0.9 * sc : rnd() * 0.6 * sc), t.z + Math.sin(a) * r);
          const cs = (k === 0 ? 2.5 : 1.9) * sc * (0.85 + rnd() * 0.3);
          s.set(cs, cs * 0.85, cs);
          e.set(rnd(), rnd() * 3, rnd());
          m.compose(p, q.setFromEuler(e), s);
          crowns.current?.setMatrixAt(ci, m);
          crowns.current?.setColorAt(ci++, c.setHSL(0.24 + rnd() * 0.05, 0.32 + rnd() * 0.12, 0.3 + rnd() * 0.08));
        }
      } else if (t.kind === 'column') {
        p.set(t.x, base + trunkH + 3.2 * sc, t.z);
        s.set(1.25 * sc, 4.2 * sc, 1.25 * sc);
        m.compose(p, q.identity(), s);
        columns.current?.setMatrixAt(coi, m);
        columns.current?.setColorAt(coi++, c.setHSL(0.27 + rnd() * 0.04, 0.3, 0.24 + rnd() * 0.05));
      } else {
        for (let k = 0; k < 7; k++) {
          p.set(t.x, base + trunkH, t.z);
          e.set(0, (k / 7) * Math.PI * 2 + rnd() * 0.3, -0.15 - rnd() * 0.25);
          s.set(sc, sc, sc);
          m.compose(p, q.setFromEuler(e), s);
          fronds.current?.setMatrixAt(fi, m);
          fronds.current?.setColorAt(fi++, c.setHSL(0.22 + rnd() * 0.04, 0.36, 0.32 + rnd() * 0.06));
        }
      }
    }
    for (const r of [trunks, crowns, columns, fronds]) {
      if (!r.current) continue;
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      r.current.computeBoundingSphere();
    }
  }, [list]);
  useFrame((state) => {
    swayUniforms.uTime.value = state.clock.elapsedTime;
  });
  return (
    <group name="Trees">
      <instancedMesh ref={trunks} args={[geo.trunk, mats.trunk, counts.trunks]} castShadow receiveShadow />
      <instancedMesh ref={crowns} args={[geo.crown, mats.crown, Math.max(1, counts.crowns)]} castShadow receiveShadow />
      <instancedMesh ref={columns} args={[geo.column, mats.column, Math.max(1, counts.columns)]} castShadow receiveShadow />
      <instancedMesh ref={fronds} args={[geo.frond, mats.frond, Math.max(1, counts.fronds)]} castShadow />
    </group>
  );
}

function Traffic({ lanes, count }: { lanes: Lane[]; count: number }) {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const tails = useRef<THREE.InstancedMesh>(null);
  const cars = useMemo(() => {
    let seed = 11;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const palette = ['#e8e6e1', '#1d1f21', '#5c6166', '#8d9397', '#2f3d4a', '#6a2e2e', '#bfb7a5'];
    return Array.from({ length: count }, (_, i) => ({
      lane: lanes[i % lanes.length],
      offset: rnd(),
      speed: 9 + rnd() * 6,
      color: palette[Math.floor(rnd() * palette.length)],
      len: 4.4 + rnd() * 0.6,
    }));
  }, [lanes, count]);
  const geo = useMemo(() => {
    const body = new THREE.BoxGeometry(1, 0.7, 1).translate(0, 0.55, 0);
    const cabin = new THREE.BoxGeometry(0.86, 0.55, 0.55).translate(0, 1.15, -0.04);
    const merged = new THREE.BufferGeometry();
    const pos = [...body.toNonIndexed().getAttribute('position').array, ...cabin.toNonIndexed().getAttribute('position').array];
    const nor = [...body.toNonIndexed().getAttribute('normal').array, ...cabin.toNonIndexed().getAttribute('normal').array];
    merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    return { body: merged, light: new THREE.BoxGeometry(1.6, 0.12, 0.05) };
  }, []);
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.6 }),
      head: new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#fff1d0', emissiveIntensity: 0 }),
      tail: new THREE.MeshStandardMaterial({ color: '#6a0f0f', emissive: '#ff2a1a', emissiveIntensity: 0 }),
    }),
    [],
  );
  useEffect(() => {
    const c = new THREE.Color();
    cars.forEach((car, i) => bodies.current?.setColorAt(i, c.set(car.color)));
    if (bodies.current?.instanceColor) bodies.current.instanceColor.needsUpdate = true;
  }, [cars]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const night = sampleSky(useAurelStore.getState().time).night;
    mats.head.emissiveIntensity = night * 3;
    mats.tail.emissiveIntensity = night * 2.4;
    cars.forEach((car, i) => {
      const L = car.lane;
      const span = L.to - L.from;
      const d = (((car.offset * span + t * car.speed) % span) + span) % span;
      const along = L.dir > 0 ? L.from + d : L.to - d;
      const angle = L.axis === 'x' ? (L.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : L.dir > 0 ? 0 : Math.PI;
      q.setFromAxisAngle(up, angle);
      const x = L.axis === 'x' ? along : L.line;
      const z = L.axis === 'x' ? L.line : along;
      p.set(x, 0, z);
      s.set(1.9, 1, car.len);
      m.compose(p, q, s);
      bodies.current?.setMatrixAt(i, m);
      const fx = Math.sin(angle);
      const fz = Math.cos(angle);
      p.set(x + fx * (car.len / 2), 0.62, z + fz * (car.len / 2));
      s.set(1, 1, 1);
      m.compose(p, q, s);
      heads.current?.setMatrixAt(i, m);
      p.set(x - fx * (car.len / 2), 0.7, z - fz * (car.len / 2));
      m.compose(p, q, s);
      tails.current?.setMatrixAt(i, m);
    });
    for (const r of [bodies, heads, tails]) if (r.current) r.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group name="Traffic">
      <instancedMesh ref={bodies} args={[geo.body, mats.body, count]} castShadow frustumCulled={false} />
      <instancedMesh ref={heads} args={[geo.light, mats.head, count]} frustumCulled={false} />
      <instancedMesh ref={tails} args={[geo.light, mats.tail, count]} frustumCulled={false} />
    </group>
  );
}

function Bay() {
  const mat = useMemo(() => {
    const n = assets.textures.water.clone();
    n.needsUpdate = true;
    n.repeat.set(160, 70);
    return new THREE.MeshStandardMaterial({
      color: '#29444e',
      roughness: 0.12,
      metalness: 0.1,
      envMapIntensity: 1.25,
      normalMap: n,
      normalScale: new THREE.Vector2(0.42, 0.42),
    });
  }, []);
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(6000, 3200);
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.9, SEAWALL_Z + 1600);
    return g;
  }, []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (mat.normalMap) mat.normalMap.offset.set(t * 0.004, t * 0.0065);
  });
  return <mesh geometry={geom} material={mat} receiveShadow />;
}

function Reflecting() {
  const mat = useMemo(() => {
    const n = assets.textures.water.clone();
    n.needsUpdate = true;
    n.repeat.set(3, 4);
    return new THREE.MeshStandardMaterial({ color: '#1f343b', roughness: 0.04, metalness: 0.2, envMapIntensity: 1.5, normalMap: n, normalScale: new THREE.Vector2(0.08, 0.08) });
  }, []);
  useFrame((state) => {
    if (mat.normalMap) mat.normalMap.offset.set(state.clock.elapsedTime * 0.01, 0);
  });
  return <mesh geometry={assets.site.reflecting} material={mat} receiveShadow />;
}

export function SiteLayer() {
  const quality = useAurelStore((s) => s.resolvedQuality);
  const preset = QUALITY_PRESETS[quality];
  const site = assets.site;
  const lib = assets.exterior;
  const details = useRef<THREE.Group>(null);
  useFrame(() => {
    if (details.current) details.current.visible = world.landscape > 0.5;
  });
  const entries = Object.entries(site.parts);
  return (
    <group name="Site">
      {entries
        .filter(([slot]) => GROUND_SLOTS.has(slot))
        .map(([slot, g]) => (
          <mesh key={slot} geometry={g} material={lib[slot] ?? lib.ground} receiveShadow />
        ))}
      <Bay />
      <group ref={details} name="Landscape">
        {entries
          .filter(([slot]) => !GROUND_SLOTS.has(slot))
          .map(([slot, g]) => (
            <mesh key={slot} geometry={g} material={lib[slot] ?? lib.stone} castShadow={CAST_SLOTS.has(slot)} receiveShadow />
          ))}
        <Reflecting />
        <Trees specs={site.trees} density={preset.treeDensity} />
        <Traffic lanes={site.lanes} count={preset.cars} />
      </group>
    </group>
  );
}
