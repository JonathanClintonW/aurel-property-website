'use client';

import { PerformanceMonitor } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { templateForLevel, type TemplateId } from '@/lib/architecture/constants';
import { demote } from '@/lib/quality';
import { searchToNav, useAurelStore } from '@/store/useAurelStore';
import { bindInvalidate, isContinuous, requestRender } from '../anim';
import { PRELOAD_SHARE, useLoading } from '../assets';
import { applyExplode, buildingPose, poseFor, resetView, runIntro, runTransition } from '../director';
import { updateFilterState } from '../filterState';
import { prepareInterior } from '../geometry/interior';
import { getInteriorMaterials } from '../interiorMaterials';
import { rig } from '../rig';

export function RenderDriver() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    bindInvalidate(invalidate);
    return () => bindInvalidate(null);
  }, [invalidate]);
  useFrame(() => {
    if (isContinuous()) invalidate();
  });
  return null;
}

export function PerfManager() {
  const quality = useAurelStore((s) => s.quality);
  const resolved = useAurelStore((s) => s.resolvedQuality);
  const demoteQuality = useAurelStore((s) => s.demoteQuality);
  const declines = useRef(0);
  return (
    <PerformanceMonitor
      ms={400}
      iterations={6}
      threshold={0.75}
      bounds={() => [38, 58]}
      onDecline={() => {
        if (quality !== 'auto') return;
        declines.current += 1;
        if (declines.current >= 2 && resolved !== 'low') {
          declines.current = 0;
          demoteQuality(demote(resolved));
        }
      }}
    />
  );
}

function idle(fn: () => void) {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 2500 });
  else window.setTimeout(fn, 200);
}

export function TransitionManager() {
  useEffect(() => {
    const store = useAurelStore;
    const offNav = store.subscribe(
      (s) => s.navSeq,
      () => {
        const s = store.getState();
        runTransition(s.prevNav ?? { mode: 'BUILDING', level: null, unit: null, amenity: null }, s.nav);
      },
    );
    const offExplode = store.subscribe(
      (s) => s.explode,
      () => applyExplode(),
    );
    const offProjection = store.subscribe(
      (s) => s.floorView.projection,
      () => resetView(),
    );
    const offFilters = store.subscribe(
      (s) => [s.filters, s.inventory] as const,
      ([filters, inventory]) => updateFilterState(inventory, filters),
      { equalityFn: (a, b) => a[0] === b[0] && a[1] === b[1] },
    );
    updateFilterState(store.getState().inventory, store.getState().filters);
    const warm = (template: TemplateId) => {
      const theme = store.getState().interior.theme;
      idle(() => {
        prepareInterior(template, theme);
        getInteriorMaterials(theme);
      });
    };
    const offHover = store.subscribe(
      (s) => s.hoveredLevel,
      (level) => {
        if (level !== null && level >= 1 && level <= 20) warm(templateForLevel(level));
      },
    );
    const offTheme = store.subscribe(
      (s) => s.interior.theme,
      () => requestRender(),
    );
    return () => {
      offNav();
      offExplode();
      offProjection();
      offFilters();
      offHover();
      offTheme();
    };
  }, []);
  return null;
}

export function UrlSync() {
  const phase = useAurelStore((s) => s.introPhase);
  const applied = useRef(false);
  useEffect(() => {
    if (phase !== 'ready' || applied.current) return;
    applied.current = true;
    const input = searchToNav(window.location.search);
    const s = useAurelStore.getState();
    if (input.mode !== 'BUILDING') s.navigate(input, { replace: true });
    const theme = s.interior.theme;
    idle(() => prepareInterior('B', theme));
    idle(() => prepareInterior('C', theme));
  }, [phase]);
  useEffect(() => {
    const onPop = () => useAurelStore.getState().navigate(searchToNav(window.location.search), { fromHistory: true });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  return null;
}

export function Precompile() {
  const theme = useAurelStore((s) => s.interior.theme);
  const mats = useMemo(() => Object.values(getInteriorMaterials(theme).mats), [theme]);
  const geo = useMemo(() => new THREE.PlaneGeometry(0.01, 0.01), []);
  return (
    <group visible={false} position={[0, -50, 0]}>
      {mats.map((m, i) => (
        <mesh key={i} geometry={geo} material={m} />
      ))}
    </group>
  );
}

const frames = (n: number) =>
  new Promise<void>((resolve) => {
    let i = 0;
    const tick = () => {
      i++;
      if (i >= n) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

let readySequenceStarted = false;

export function SceneReady() {
  const { gl, scene, camera, invalidate } = useThree();
  useEffect(() => {
    if (readySequenceStarted && !rig.introDone) return;
    readySequenceStarted = true;
    const set = useLoading.getState().set;
    (async () => {
      if (rig.introDone) {
        const pose = poseFor(useAurelStore.getState().nav) ?? buildingPose();
        rig.setSpherical(pose);
        invalidate();
        set({ progress: 1, done: true, label: 'Ready' });
        return;
      }
      set({ label: 'Calibrating daylight', progress: PRELOAD_SHARE + 0.04 });
      invalidate();
      await frames(3);
      set({ label: 'Compiling materials', progress: PRELOAD_SHARE + 0.1 });
      try {
        await gl.compileAsync(scene, camera);
      } catch (err) {
        console.warn('[aurel] shader precompile skipped', err);
      }
      invalidate();
      await frames(3);
      set({ label: 'Welcome to AUREL', progress: 1, done: true });
      const store = useAurelStore.getState();
      store.setIntroPhase('intro');
      runIntro(() => {
        useAurelStore.getState().setIntroPhase('ready');
        requestRender();
      });
    })();
  }, [gl, scene, camera, invalidate]);
  return null;
}
