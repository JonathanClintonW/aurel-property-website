'use client';

import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ToneMappingMode } from 'postprocessing';
import { Suspense, useEffect, useRef, useState, type ReactElement } from 'react';
import * as THREE from 'three';
import { ALL_LEVELS } from '@/lib/architecture/constants';
import { QUALITY_PRESETS } from '@/lib/quality';
import { useAurelStore } from '@/store/useAurelStore';
import { levelAnim, requestRender, setContinuous, world } from '@/three/anim';
import { assets, preloadAssets, PRELOAD_SHARE, useLoading } from '@/three/assets';
import { BuildingModel } from '@/three/components/BuildingModel';
import { CityLayer } from '@/three/components/CityLayer';
import { EnvironmentController } from '@/three/components/EnvironmentController';
import { LightingController } from '@/three/components/LightingController';
import { RenderDriver } from '@/three/components/SceneSystems';
import { SiteLayer } from '@/three/components/SiteLayer';
import { Tower } from '@/three/components/Tower';
import { updateFilterState } from '@/three/filterState';
import { POSE_KEYS, storyCamera } from './storyCamera';

function prepareWorld() {
  world.intro = 1;
  world.ceilings = 0;
  world.furnished = 1;
  world.explodeLabels = 0;
  world.structure = 0;
  world.facade = 1;
  world.layouts = 0;
  world.landscape = 1;
  world.amenityFocus = null;
  world.amenityGlow = 0;
  for (const l of ALL_LEVELS) Object.assign(levelAnim[l], { lift: 0, cut: 0, hidden: false, interior: 0, hover: 0, dim: 0, match: 0 });
  const s = useAurelStore.getState();
  if (s.nav.mode !== 'BUILDING') useAurelStore.setState({ nav: { mode: 'BUILDING', level: null, unit: null, amenity: null }, prevNav: null });
  useAurelStore.setState({ hoveredLevel: null, hoveredUnit: null, transitioning: false, cycle: false });
}

function StoryRig({ drift }: { drift: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const look = useRef(new THREE.Vector3());
  useEffect(() => {
    const l = () => requestRender();
    storyCamera.listeners.add(l);
    setContinuous('story-drift', drift);
    return () => {
      storyCamera.listeners.delete(l);
      setContinuous('story-drift', false);
    };
  }, [drift]);
  useFrame((state, dt) => {
    const { target, current, reduced } = storyCamera;
    const k = reduced ? 1 : 1 - Math.exp(-2.4 * Math.min(dt, 0.05));
    let moving = false;
    for (const key of POSE_KEYS) {
      const d = target[key] - current[key];
      if (Math.abs(d) > (key === 'time' ? 0.0004 : 0.002)) {
        current[key] += d * k;
        moving = true;
      } else current[key] = target[key];
    }
    const t = state.clock.elapsedTime;
    const dx = current.px - current.tx;
    const dz = current.pz - current.tz;
    const dist = Math.hypot(dx, dz) || 1;
    const sway = drift && !reduced ? Math.sin(t * 0.11) * dist * 0.018 : 0;
    camera.position.set(current.px + (-dz / dist) * sway, current.py + (drift && !reduced ? Math.sin(t * 0.07) * dist * 0.004 : 0), current.pz + (dx / dist) * sway);
    look.current.set(current.tx, current.ty, current.tz);
    camera.lookAt(look.current);
    if (Math.abs(camera.fov - current.fov) > 0.01) {
      camera.fov = current.fov;
      camera.updateProjectionMatrix();
    }
    const store = useAurelStore.getState();
    if (Math.abs(store.time - current.time) > 0.0004) store.setTime(current.time);
    if (moving) requestRender();
  });
  return null;
}

function StoryEffects() {
  const quality = useAurelStore((s) => s.resolvedQuality);
  const preset = QUALITY_PRESETS[quality];
  if (!preset.postprocessing) return null;
  const effects: ReactElement[] = [];
  if (preset.ao) effects.push(<N8AO key="ao" aoRadius={3} distanceFalloff={1.2} intensity={1.8} quality="medium" halfRes depthAwareUpsampling />);
  if (preset.bloom) effects.push(<Bloom key="bloom" mipmapBlur intensity={0.55} luminanceThreshold={0.95} luminanceSmoothing={0.18} radius={0.72} />);
  effects.push(<ToneMapping key="tm" mode={ToneMappingMode.ACES_FILMIC} />);
  if (!preset.multisampling) effects.push(<SMAA key="smaa" />);
  effects.push(<Vignette key="vig" offset={0.3} darkness={0.55} />);
  return (
    <EffectComposer multisampling={preset.multisampling} enableNormalPass={false}>
      {effects}
    </EffectComposer>
  );
}

export default function StoryCanvas({ onReady, onError }: { onReady?: () => void; onError?: () => void }) {
  const quality = useAurelStore((s) => s.resolvedQuality);
  const preset = QUALITY_PRESETS[quality];
  const progress = useLoading((s) => s.progress);
  const label = useLoading((s) => s.label);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const reduced = useRef(false);
  const callbacks = useRef({ onReady, onError });
  callbacks.current = { onReady, onError };

  useEffect(() => {
    reduced.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const originalTime = useAurelStore.getState().time;
    let alive = true;
    preloadAssets(useAurelStore.getState().resolvedQuality)
      .then(() => {
        if (!alive) return;
        prepareWorld();
        setReady(true);
      })
      .catch((err) => {
        console.error('[aurel] story scene failed to load', err);
        if (alive) callbacks.current.onError?.();
      });
    return () => {
      alive = false;
      const s = useAurelStore.getState();
      s.setTime(originalTime);
      updateFilterState(s.inventory, s.filters);
    };
  }, []);

  return (
    <div className="absolute inset-0">
      {ready && (
        <div className={`absolute inset-0 transition-opacity duration-1600 ease-architect ${shown ? 'opacity-100' : 'opacity-0'}`}>
          <Canvas
            key={preset.postprocessing ? 'pp' : 'plain'}
            frameloop="demand"
            shadows={preset.shadowMap > 0 ? 'percentage' : false}
            dpr={preset.dpr}
            gl={{ antialias: !preset.postprocessing, powerPreference: 'high-performance', stencil: false, alpha: false }}
            camera={{ fov: storyCamera.current.fov, near: 0.6, far: 6000, position: [storyCamera.current.px, storyCamera.current.py, storyCamera.current.pz] }}
            onCreated={({ gl }) => {
              gl.localClippingEnabled = true;
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                  setShown(true);
                  callbacks.current.onReady?.();
                }),
              );
            }}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            aria-hidden
          >
            <RenderDriver />
            <EnvironmentController />
            <LightingController />
            <StoryRig drift={!reduced.current && (quality === 'high' || quality === 'ultra')} />
            <Suspense fallback={null}>
              <SiteLayer />
              <CityLayer />
              {assets.model ? <BuildingModel gltf={assets.model} /> : <Tower />}
            </Suspense>
            <StoryEffects />
          </Canvas>
        </div>
      )}
      {!shown && (
        <div className="absolute inset-x-0 bottom-8 flex justify-center px-4" aria-live="polite">
          <p className="flex items-center gap-4 text-[10px] font-semibold uppercase tracking-[0.28em] text-ivory/55">
            <span className="relative block h-px w-24 overflow-hidden bg-ivory/15">
              <span className="absolute inset-y-0 left-0 bg-champagne transition-[width] duration-500" style={{ width: `${Math.round(Math.min(1, progress / PRELOAD_SHARE) * 100)}%` }} />
            </span>
            {ready ? 'Raising the tower' : label}
          </p>
        </div>
      )}
    </div>
  );
}
