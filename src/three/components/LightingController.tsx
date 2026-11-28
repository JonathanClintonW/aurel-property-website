'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { levelElevation } from '@/lib/architecture/constants';
import { QUALITY_PRESETS } from '@/lib/quality';
import { useAurelStore } from '@/store/useAurelStore';
import { requestRender, world } from '../anim';
import { FLOORISH } from '../director';
import { lightPool } from '../interaction';
import { glassUniforms, nightEmissive } from '../materials';
import { moonDirection, sampleSky, sunDirection } from '../timeOfDay';

const WARM = new THREE.Color('#ffc98a');

export function LightingController() {
  const quality = useAurelStore((s) => s.resolvedQuality);
  const preset = QUALITY_PRESETS[quality];
  const sun = useRef<THREE.DirectionalLight>(null);
  const moon = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const pool = useMemo(
    () =>
      Array.from({ length: preset.interiorLights }, () => {
        const l = new THREE.PointLight('#ffd6a3', 0, 10, 2);
        l.castShadow = false;
        return l;
      }),
    [preset.interiorLights],
  );
  const poolGroup = useRef<THREE.Group>(null);
  const last = useRef({ key: '' });

  useEffect(() => {
    const g = poolGroup.current;
    if (!g) return;
    for (const l of pool) g.add(l);
    return () => {
      for (const l of pool) {
        g.remove(l);
        l.dispose();
      }
    };
  }, [pool]);

  useEffect(() => {
    const l = sun.current;
    if (!l) return;
    l.castShadow = preset.shadowMap > 0;
    if (preset.shadowMap > 0) {
      l.shadow.mapSize.set(preset.shadowMap, preset.shadowMap);
      l.shadow.map?.dispose();
      l.shadow.map = null;
    }
    l.shadow.bias = -0.00025;
    l.shadow.normalBias = 0.035;
    l.shadow.radius = 3;
    last.current.key = '';
    requestRender();
  }, [preset.shadowMap]);

  useFrame(() => {
    const s = useAurelStore.getState();
    const time = s.time;
    const intro = world.intro;
    const mode = s.nav.mode;
    const lvl = s.nav.level;
    const key = `${time.toFixed(4)}|${intro.toFixed(4)}|${mode}|${lvl}|${lightPool.version}|${quality}`;
    if (key === last.current.key) return;
    last.current.key = key;
    const sky = sampleSky(time);
    const dir = sunDirection(time);
    const focus = FLOORISH.has(mode) && lvl !== null;
    const cy = focus ? levelElevation(lvl!) : 22;
    target.position.set(0, cy, focus ? 0 : 8);
    target.updateMatrixWorld();
    const l = sun.current;
    if (l) {
      const sunUp = Math.max(0, Math.min(1, dir.y * 5));
      l.position.copy(dir).multiplyScalar(focus ? 90 : 260).add(target.position);
      l.color.copy(sky.sun);
      l.intensity = sky.sunIntensity * sunUp * intro;
      l.visible = l.intensity > 0.01;
      const half = focus ? (mode === 'WALKTHROUGH' ? 22 : 30) : 100;
      const cam = l.shadow.camera;
      if (cam.right !== half) {
        cam.left = -half;
        cam.right = half;
        cam.top = half;
        cam.bottom = -half;
        cam.near = 1;
        cam.far = focus ? 220 : 620;
        cam.updateProjectionMatrix();
      }
      l.shadow.normalBias = focus ? 0.02 : 0.035;
    }
    const m = moon.current;
    if (m) {
      m.position.copy(moonDirection()).multiplyScalar(200).add(target.position);
      m.intensity = sky.moon * 0.42 * intro;
      m.visible = m.intensity > 0.01;
    }
    const h = hemi.current;
    if (h) {
      h.color.copy(sky.hemiSky);
      h.groundColor.copy(sky.hemiGround);
      h.intensity = sky.hemiIntensity * (0.12 + 0.88 * intro);
    }
    glassUniforms.uLit.value = sky.lit;
    glassUniforms.uGlow.value.copy(WARM).multiplyScalar(sky.night * sky.night * 2.6 * intro);
    for (const e of nightEmissive) e.mat.emissiveIntensity = (e.day + (e.night - e.day) * sky.night) * intro;
    const reqs = lightPool.requests;
    for (let i = 0; i < pool.length; i++) {
      const pl = pool[i];
      const r = reqs[i];
      if (!r) {
        pl.intensity = 0;
        pl.visible = true;
        continue;
      }
      pl.position.set(r.x, r.y, r.z);
      pl.color.copy(r.color);
      pl.distance = r.distance;
      pl.intensity = r.intensity * (r.nightScaled ? sky.night : 0.35 + 0.65 * sky.night) * intro;
    }
    requestRender();
  });

  return (
    <>
      <primitive object={target} />
      <directionalLight ref={sun} target={target} castShadow={preset.shadowMap > 0} />
      <directionalLight ref={moon} target={target} color="#9fb4ff" />
      <hemisphereLight ref={hemi} />
      <group ref={poolGroup} />
    </>
  );
}
