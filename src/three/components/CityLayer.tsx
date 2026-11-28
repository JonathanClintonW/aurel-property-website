'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { assets } from '../assets';
import { CITY_TONES, type CityBox } from '../geometry/city';
import { glassUniforms } from '../materials';

function cityMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0.05 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLit = glassUniforms.uLit;
    shader.uniforms.uGlow = glassUniforms.uGlow;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNor;\nvarying float vId;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 aurelWp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
aurelWp = instanceMatrix * aurelWp;
vWNor = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
vId = float(gl_InstanceID);
#else
vWNor = normalize(mat3(modelMatrix) * objectNormal);
vId = 0.0;
#endif
vWPos = (modelMatrix * aurelWp).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLit;\nuniform vec3 uGlow;\nvarying vec3 vWPos;\nvarying vec3 vWNor;\nvarying float vId;\nfloat aurelHash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float aurelWall = 1.0 - step(0.6, abs(vWNor.y));
float along = abs(vWNor.x) > 0.5 ? vWPos.z : vWPos.x;
vec2 cell = vec2(along / 2.6, vWPos.y / 3.2);
vec2 f = fract(cell);
float win = step(0.16, f.x) * step(f.x, 0.84) * step(0.28, f.y) * step(f.y, 0.86) * aurelWall * step(1.6, vWPos.y);
float rnd = aurelHash(vec3(floor(cell), vId));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.16, 0.19) + rnd * 0.05, win * 0.82);
diffuseColor.rgb *= mix(1.0, 0.72, 1.0 - aurelWall);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
totalEmissiveRadiance += uGlow * 0.38 * win * step(rnd, uLit * 0.85) * (0.35 + 0.65 * fract(rnd * 17.0));`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.18, win);');
  };
  m.customProgramCacheKey = () => 'aurel-city';
  return m;
}

function Blocks({ boxes, cast }: { boxes: CityBox[]; cast: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), []);
  const mat = useMemo(() => cityMaterial(), []);
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    boxes.forEach((b, i) => {
      m.makeScale(b.w, b.h, b.d).setPosition(b.x, 0, b.z);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(CITY_TONES[b.tone]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [boxes]);
  return <instancedMesh ref={ref} args={[geo, mat, Math.max(1, boxes.length)]} castShadow={cast} receiveShadow />;
}

export function CityLayer() {
  const city = assets.city;
  const hillMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#54624c', roughness: 1, flatShading: true }), []);
  const hillGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 3), []);
  return (
    <group name="City">
      <Blocks boxes={city.near} cast />
      <Blocks boxes={city.far} cast={false} />
      {city.hills.map((h, i) => (
        <mesh key={i} geometry={hillGeo} material={hillMat} position={[h.x, -h.ry * 0.35, h.z]} scale={[h.rx, h.ry, h.rz]} />
      ))}
    </group>
  );
}
