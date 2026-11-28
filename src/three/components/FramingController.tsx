'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import { useAurelStore } from '@/store/useAurelStore';
import { damp, requestRender } from '../anim';

export function FramingController() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const cur = useRef({ x: 0, y: 0, w: 0, h: 0 });
  useFrame((_, dt) => {
    const s = useAurelStore.getState();
    const mode = s.nav.mode;
    const desktop = size.width >= 1024;
    let tx = 0;
    let ty = 0;
    if (mode !== 'WALKTHROUGH') {
      if (desktop) {
        if (s.panel === 'search' || s.panel === 'saved' || s.panel === 'settings') tx = mode === 'BUILDING' ? -0.12 : -0.1;
        else if (mode === 'BUILDING') tx = s.introPhase === 'ready' ? 0.12 : 0.06;
        else tx = 0.095;
      } else if (size.width < 768) {
        ty = mode === 'BUILDING' ? 0.2 : 0.17;
      }
    }
    const d = Math.min(dt, 0.05);
    const c = cur.current;
    const nx = damp(c.x, tx, 3.5, d);
    const ny = damp(c.y, ty, 3.5, d);
    const sizeChanged = c.w !== size.width || c.h !== size.height;
    if (!sizeChanged && Math.abs(nx - c.x) < 1e-5 && Math.abs(ny - c.y) < 1e-5) return;
    c.x = Math.abs(nx - tx) < 1e-4 ? tx : nx;
    c.y = Math.abs(ny - ty) < 1e-4 ? ty : ny;
    c.w = size.width;
    c.h = size.height;
    if (Math.abs(c.x) < 1e-5 && Math.abs(c.y) < 1e-5) camera.clearViewOffset();
    else camera.setViewOffset(size.width, size.height, -c.x * size.width, c.y * size.height, size.width, size.height);
    if (c.x !== tx || c.y !== ty) requestRender();
  });
  return null;
}
