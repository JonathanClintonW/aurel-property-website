'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { QUALITY_PRESETS } from '@/lib/quality';
import { useAurelStore } from '@/store/useAurelStore';
import { requestRender, setContinuous, world } from '../anim';
import { sampleSky, sunDirection } from '../timeOfDay';

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const SKY_FRAG = `
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSun;
uniform float uIntro;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.5));
  col = mix(col, uGround, smoothstep(0.0, -0.18, h));
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSunColor * (pow(s, 10.0) * 0.22 + pow(s, 160.0) * 0.7 + smoothstep(0.99935, 0.99965, s) * 7.0) * uSun;
  col = mix(col, uHorizon * 1.05, exp(-abs(h) * 22.0) * 0.3);
  col *= uIntro;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const skyUniforms = {
  uZenith: { value: new THREE.Color() },
  uHorizon: { value: new THREE.Color() },
  uGround: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunColor: { value: new THREE.Color() },
  uSun: { value: 1 },
  uIntro: { value: 1 },
};

function makeDome(radius: number, bakeTarget = false) {
  const mat = new THREE.ShaderMaterial({
    uniforms: bakeTarget ? { ...skyUniforms, uIntro: { value: 1 } } : skyUniforms,
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

function makeStars(count: number) {
  const pos = new Float32Array(count * 3);
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < count; i++) {
    const u = rnd();
    const v = rnd() * 0.92 + 0.08;
    const theta = u * Math.PI * 2;
    const phi = Math.acos(v);
    pos[i * 3] = Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = Math.cos(phi);
    pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.scale(2200, 2200, 2200);
  const m = new THREE.PointsMaterial({ color: '#dfe6ff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  pts.renderOrder = -9;
  return pts;
}

export function EnvironmentController() {
  const { gl, scene, camera } = useThree();
  const quality = useAurelStore((s) => s.resolvedQuality);
  const res = QUALITY_PRESETS[quality].envResolution;
  const dome = useMemo(() => makeDome(3000), []);
  const stars = useMemo(() => makeStars(1600), []);
  const envScene = useMemo(() => {
    const s = new THREE.Scene();
    s.add(makeDome(100, true));
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(90, 90, 10, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ffb468', side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }),
    );
    band.position.y = 2;
    band.name = 'cityGlow';
    s.add(band);
    for (const [x, z, w] of [
      [60, -40, 30],
      [-70, -20, 26],
      [10, 75, 34],
    ] as const) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, 9), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: false }));
      panel.position.set(x, 18, z);
      panel.lookAt(0, 6, 0);
      panel.name = 'softbox';
      s.add(panel);
    }
    return s;
  }, []);
  const pmrem = useMemo(() => new THREE.PMREMGenerator(gl), [gl]);
  const envRT = useRef<THREE.WebGLRenderTarget | null>(null);
  const fog = useMemo(() => new THREE.FogExp2('#cbd8e3', 0.0009), []);
  const last = useRef({ time: -1, intro: -1, bakeAt: 0, pending: true });
  const focus = useRef(0);

  useEffect(() => {
    scene.add(dome);
    scene.add(stars);
    scene.fog = fog;
    return () => {
      scene.remove(dome);
      scene.remove(stars);
      scene.fog = null;
    };
  }, [scene, dome, stars, fog]);

  useEffect(() => {
    last.current.pending = true;
    requestRender();
  }, [res]);

  useEffect(
    () => () => {
      envRT.current?.dispose();
      pmrem.dispose();
      scene.environment = null;
    },
    [pmrem, scene],
  );

  useFrame((_, dt) => {
    const s = useAurelStore.getState();
    if (s.cycle) {
      s.setTime(s.time + dt * 0.55);
      setContinuous('cycle', true);
    } else setContinuous('cycle', false);
    const time = useAurelStore.getState().time;
    const intro = world.intro;
    dome.position.copy(camera.position);
    stars.position.copy(camera.position);
    const focusTarget = s.nav.mode === 'FLOOR' || s.nav.mode === 'APARTMENT' ? 1 : 0;
    const prevFocus = focus.current;
    focus.current += (focusTarget - focus.current) * (1 - Math.exp(-2.5 * Math.min(dt, 0.05)));
    if (Math.abs(focus.current - focusTarget) < 0.001) focus.current = focusTarget;
    else requestRender();
    const changed = Math.abs(time - last.current.time) > 1e-4 || Math.abs(intro - last.current.intro) > 1e-4 || prevFocus !== focus.current;
    if (changed) {
      const sky = sampleSky(time);
      const sun = sunDirection(time);
      skyUniforms.uZenith.value.copy(sky.zenith);
      skyUniforms.uHorizon.value.copy(sky.horizon);
      skyUniforms.uGround.value.copy(sky.ground);
      skyUniforms.uSunDir.value.copy(sun);
      skyUniforms.uSunColor.value.copy(sky.sun);
      skyUniforms.uSun.value = Math.max(0, Math.min(1, sun.y * 6 + 0.4)) * (1 - sky.night * 0.85);
      skyUniforms.uIntro.value = 0.08 + 0.92 * intro;
      const sm = stars.material as THREE.PointsMaterial;
      sm.opacity = sky.night * 0.85 * intro;
      stars.visible = sm.opacity > 0.01;
      fog.color.copy(sky.fog).multiplyScalar(0.25 + 0.75 * intro);
      fog.density = sky.fogDensity * (1 + (1 - intro) * 26) * (1 + focus.current * 1.5);
      gl.setClearColor(sky.horizon);
      scene.environmentIntensity = sky.env * (0.1 + 0.9 * intro);
      const glow = envScene.getObjectByName('cityGlow') as THREE.Mesh;
      (glow.material as THREE.MeshBasicMaterial).opacity = sky.night * 0.85;
      envScene.traverse((o) => {
        if (o.name === 'softbox') ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setScalar(0.4 + (1 - sky.night) * 1.6);
      });
      if (Math.abs(time - last.current.time) > 0.04 || last.current.time < 0) last.current.pending = true;
      last.current.time = time;
      last.current.intro = intro;
    }
    const now = performance.now();
    if (last.current.pending && now - last.current.bakeAt > (s.cycle ? 450 : 160)) {
      last.current.pending = false;
      last.current.bakeAt = now;
      const prev = envRT.current;
      envRT.current = pmrem.fromScene(envScene, 0.02, 1, 400, { size: res });
      scene.environment = envRT.current.texture;
      prev?.dispose();
      requestRender();
    } else if (last.current.pending) requestRender();
  });

  return null;
}
