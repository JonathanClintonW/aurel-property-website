'use client';

import { CameraControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import CameraControlsImpl from 'camera-controls';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { sceneBus } from '@/lib/sceneBus';
import { useAurelStore } from '@/store/useAurelStore';
import { requestRender, setContinuous } from '../anim';
import { cancelCamera, requestSkipIntro, resetView, skipIntro, viewPreset } from '../director';
import { rig } from '../rig';

const IDLE_MS = 7000;

export function CameraController() {
  const mode = useAurelStore((s) => s.nav.mode);
  const ref = useRef<CameraControlsImpl>(null);
  const { camera } = useThree();
  const reduced = useRef(false);

  useEffect(() => {
    rig.camera = camera as THREE.PerspectiveCamera;
    reduced.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, [camera]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    rig.controls = c;
    c.smoothTime = 0.32;
    c.draggingSmoothTime = 0.12;
    c.minDistance = 1.2;
    c.maxDistance = 620;
    c.minPolarAngle = 0.01;
    c.maxPolarAngle = Math.PI / 2 - 0.045;
    c.azimuthRotateSpeed = 0.55;
    c.polarRotateSpeed = 0.55;
    c.dollySpeed = 0.55;
    c.truckSpeed = 1.6;
    c.dollyToCursor = true;
    c.mouseButtons.left = CameraControlsImpl.ACTION.ROTATE;
    c.mouseButtons.right = CameraControlsImpl.ACTION.TRUCK;
    c.mouseButtons.middle = CameraControlsImpl.ACTION.DOLLY;
    c.mouseButtons.wheel = CameraControlsImpl.ACTION.DOLLY;
    c.touches.one = CameraControlsImpl.ACTION.TOUCH_ROTATE;
    c.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY_TRUCK;
    c.touches.three = CameraControlsImpl.ACTION.TOUCH_TRUCK;
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-200, -2, -200), new THREE.Vector3(200, 190, 240)));
    c.boundaryFriction = 0.2;
    const pos = camera.position.clone();
    void c.setLookAt(pos.x, pos.y, pos.z, rig.target.x, rig.target.y, rig.target.z, false);
    const start = () => {
      rig.interacting = true;
      rig.lastInteraction = performance.now();
      cancelCamera();
      if (!rig.introDone) skipIntro();
    };
    const end = () => {
      rig.interacting = false;
      rig.lastInteraction = performance.now();
    };
    const change = () => {
      rig.lastInteraction = performance.now();
      requestRender();
    };
    c.addEventListener('controlstart', start);
    c.addEventListener('controlend', end);
    c.addEventListener('control', change);
    return () => {
      c.removeEventListener('controlstart', start);
      c.removeEventListener('controlend', end);
      c.removeEventListener('control', change);
      c.getTarget(rig.target);
      if (rig.controls === c) rig.controls = null;
    };
  }, [camera, mode === 'WALKTHROUGH']);

  useEffect(
    () =>
      sceneBus.on((cmd) => {
        const c = rig.controls;
        rig.lastInteraction = performance.now();
        switch (cmd.type) {
          case 'rotate':
            cancelCamera();
            void c?.rotate(cmd.delta, 0, true);
            break;
          case 'zoom':
            cancelCamera();
            void c?.dolly(c.distance * (1 - 1 / cmd.factor), true);
            break;
          case 'reset':
            resetView();
            break;
          case 'view':
            if (useAurelStore.getState().nav.mode === 'BUILDING') viewPreset(cmd.preset);
            break;
          case 'skipIntro':
            requestSkipIntro();
            break;
          default:
            break;
        }
        requestRender();
      }),
    [],
  );

  useFrame((_, dt) => {
    const s = useAurelStore.getState();
    const c = rig.controls;
    if (!c) {
      setContinuous('autorotate', false);
      return;
    }
    const idleModes = s.nav.mode === 'BUILDING' || s.nav.mode === 'EXPLODED' || (s.nav.mode === 'AMENITIES' && !s.nav.amenity);
    const idle =
      idleModes &&
      s.introPhase === 'ready' &&
      !s.transitioning &&
      !rig.interacting &&
      !reduced.current &&
      s.hoveredLevel === null &&
      performance.now() - rig.lastInteraction > IDLE_MS;
    setContinuous('autorotate', idle);
    if (idle) void c.rotate(Math.min(dt, 0.05) * 0.05, 0, false);
    c.enabled = !s.transitioning || rig.introDone;
  });

  if (mode === 'WALKTHROUGH') return null;
  return <CameraControls ref={ref} makeDefault />;
}
