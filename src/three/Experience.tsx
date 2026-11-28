'use client';

import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import * as THREE from 'three';
import { QUALITY_PRESETS } from '@/lib/quality';
import { useAurelStore } from '@/store/useAurelStore';
import { assets } from './assets';
import { AmenityHotspots, ExplodedAnnotations, UnitVolumes } from './components/Annotations';
import { BuildingModel } from './components/BuildingModel';
import { CameraController } from './components/CameraController';
import { CityLayer } from './components/CityLayer';
import { Effects } from './components/Effects';
import { EnvironmentController } from './components/EnvironmentController';
import { FramingController } from './components/FramingController';
import { InteriorWalkthrough } from './components/InteriorWalkthrough';
import { LightingController } from './components/LightingController';
import { PerfManager, Precompile, RenderDriver, SceneReady, TransitionManager, UrlSync } from './components/SceneSystems';
import { SiteLayer } from './components/SiteLayer';
import { Tower } from './components/Tower';
import { BASE_FOV, introStartPose } from './director';

function World() {
  return (
    <>
      <SiteLayer />
      <CityLayer />
      {assets.model ? <BuildingModel gltf={assets.model} /> : <Tower />}
      <UnitVolumes />
      <ExplodedAnnotations />
      <AmenityHotspots />
      <InteriorWalkthrough />
      <Precompile />
    </>
  );
}

function initialCamera(): [number, number, number] {
  const p = introStartPose();
  const s = Math.sin(p.pol);
  return [p.tx + p.r * s * Math.sin(p.az), p.ty + p.r * Math.cos(p.pol), p.tz + p.r * s * Math.cos(p.az)];
}

export default function Experience() {
  const quality = useAurelStore((s) => s.resolvedQuality);
  const preset = QUALITY_PRESETS[quality];
  const setHoveredLevel = useAurelStore((s) => s.setHoveredLevel);
  return (
    <Canvas
      key={preset.postprocessing ? 'pp' : 'plain'}
      frameloop="demand"
      shadows={preset.shadowMap > 0 ? 'percentage' : false}
      dpr={preset.dpr}
      gl={{ antialias: !preset.postprocessing, powerPreference: 'high-performance', stencil: false, alpha: false }}
      camera={{ fov: BASE_FOV, near: 0.6, far: 6000, position: initialCamera() }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
      }}
      onPointerMissed={() => {
        const s = useAurelStore.getState();
        if (s.pointer.touch && s.hoveredLevel !== null) setHoveredLevel(null);
      }}
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
      aria-label="Interactive 3D model of the AUREL residential tower"
      role="img"
    >
      <RenderDriver />
      <PerfManager />
      <TransitionManager />
      <UrlSync />
      <EnvironmentController />
      <LightingController />
      <CameraController />
      <FramingController />
      <Suspense fallback={null}>
        <World />
      </Suspense>
      <Effects />
      <SceneReady />
    </Canvas>
  );
}
