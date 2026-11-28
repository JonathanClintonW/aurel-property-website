import * as THREE from 'three';

export interface SkyState {
  zenith: THREE.Color;
  horizon: THREE.Color;
  ground: THREE.Color;
  sun: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  env: number;
  fog: THREE.Color;
  fogDensity: number;
  night: number;
  lit: number;
  moon: number;
}

type Key = [number, Record<'zenith' | 'horizon' | 'ground' | 'sun' | 'hemiSky' | 'hemiGround' | 'fog', string> & Record<'sunIntensity' | 'hemiIntensity' | 'env' | 'fogDensity' | 'night' | 'lit' | 'moon', number>];

const NIGHT = {
  zenith: '#040811',
  horizon: '#18233a',
  ground: '#08090c',
  sun: '#a9bcff',
  sunIntensity: 0,
  hemiSky: '#2b3a5c',
  hemiGround: '#0b0c0f',
  hemiIntensity: 0.32,
  env: 0.22,
  fog: '#101827',
  fogDensity: 0.0011,
  night: 1,
  lit: 0.56,
  moon: 1,
};

const KEYS: Key[] = [
  [0, NIGHT],
  [4.8, { ...NIGHT, zenith: '#0a1226', horizon: '#2e3250', fog: '#1d2236', lit: 0.3 }],
  [6.0, { zenith: '#304a7c', horizon: '#f0a27a', ground: '#2a2522', sun: '#ffab74', sunIntensity: 1.1, hemiSky: '#9cb0d6', hemiGround: '#4a3d34', hemiIntensity: 0.5, env: 0.5, fog: '#d2a08e', fogDensity: 0.0013, night: 0.45, lit: 0.2, moon: 0.2 }],
  [7.2, { zenith: '#4a76b3', horizon: '#f2cdb0', ground: '#5a5348', sun: '#ffd9b0', sunIntensity: 2.2, hemiSky: '#b6cbe6', hemiGround: '#5a5046', hemiIntensity: 0.65, env: 0.8, fog: '#dccbc0', fogDensity: 0.001, night: 0.08, lit: 0.06, moon: 0 }],
  [9.0, { zenith: '#3f74ba', horizon: '#cfe0ee', ground: '#6e6a60', sun: '#fff1dc', sunIntensity: 2.8, hemiSky: '#bdd4ec', hemiGround: '#605b51', hemiIntensity: 0.72, env: 0.95, fog: '#c9d7e3', fogDensity: 0.0011, night: 0, lit: 0.03, moon: 0 }],
  [13.0, { zenith: '#3569b0', horizon: '#d5e4ef', ground: '#78736a', sun: '#fff8ec', sunIntensity: 3.1, hemiSky: '#c3d7ea', hemiGround: '#666055', hemiIntensity: 0.75, env: 1.0, fog: '#cbd8e3', fogDensity: 0.00105, night: 0, lit: 0.02, moon: 0 }],
  [16.2, { zenith: '#3e6aa8', horizon: '#e7dcc4', ground: '#736a5c', sun: '#ffe7c2', sunIntensity: 2.8, hemiSky: '#c9cfd8', hemiGround: '#645a4c', hemiIntensity: 0.7, env: 0.92, fog: '#d8d2c6', fogDensity: 0.0011, night: 0, lit: 0.03, moon: 0 }],
  [17.4, { zenith: '#476ba3', horizon: '#f4c287', ground: '#6b5a48', sun: '#ffbd72', sunIntensity: 2.4, hemiSky: '#cfc5c0', hemiGround: '#5e4d3d', hemiIntensity: 0.62, env: 0.85, fog: '#e6c39c', fogDensity: 0.001, night: 0.06, lit: 0.1, moon: 0 }],
  [18.5, { zenith: '#2f4270', horizon: '#ef8656', ground: '#3a2c27', sun: '#ff8650', sunIntensity: 1.25, hemiSky: '#a487a0', hemiGround: '#3c2c28', hemiIntensity: 0.45, env: 0.55, fog: '#c48473', fogDensity: 0.0012, night: 0.45, lit: 0.32, moon: 0.1 }],
  [19.5, { zenith: '#121a33', horizon: '#5d4c70', ground: '#14131a', sun: '#c48ab0', sunIntensity: 0.12, hemiSky: '#53587a', hemiGround: '#17151b', hemiIntensity: 0.34, env: 0.3, fog: '#342f48', fogDensity: 0.0012, night: 0.85, lit: 0.5, moon: 0.6 }],
  [21.2, NIGHT],
  [24, NIGHT],
];

const parsed = KEYS.map(([h, k]) => ({
  h,
  zenith: new THREE.Color(k.zenith),
  horizon: new THREE.Color(k.horizon),
  ground: new THREE.Color(k.ground),
  sun: new THREE.Color(k.sun),
  hemiSky: new THREE.Color(k.hemiSky),
  hemiGround: new THREE.Color(k.hemiGround),
  fog: new THREE.Color(k.fog),
  sunIntensity: k.sunIntensity,
  hemiIntensity: k.hemiIntensity,
  env: k.env,
  fogDensity: k.fogDensity,
  night: k.night,
  lit: k.lit,
  moon: k.moon,
}));

const out: SkyState = {
  zenith: new THREE.Color(),
  horizon: new THREE.Color(),
  ground: new THREE.Color(),
  sun: new THREE.Color(),
  hemiSky: new THREE.Color(),
  hemiGround: new THREE.Color(),
  fog: new THREE.Color(),
  sunIntensity: 0,
  hemiIntensity: 0,
  env: 0,
  fogDensity: 0,
  night: 0,
  lit: 0,
  moon: 0,
};

export function sampleSky(hour: number): SkyState {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < parsed.length - 2 && parsed[i + 1].h <= h) i++;
  const a = parsed[i];
  const b = parsed[i + 1];
  const t = THREE.MathUtils.smoothstep(h, a.h, b.h);
  out.zenith.copy(a.zenith).lerp(b.zenith, t);
  out.horizon.copy(a.horizon).lerp(b.horizon, t);
  out.ground.copy(a.ground).lerp(b.ground, t);
  out.sun.copy(a.sun).lerp(b.sun, t);
  out.hemiSky.copy(a.hemiSky).lerp(b.hemiSky, t);
  out.hemiGround.copy(a.hemiGround).lerp(b.hemiGround, t);
  out.fog.copy(a.fog).lerp(b.fog, t);
  out.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);
  out.env = THREE.MathUtils.lerp(a.env, b.env, t);
  out.fogDensity = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, t);
  out.night = THREE.MathUtils.lerp(a.night, b.night, t);
  out.lit = THREE.MathUtils.lerp(a.lit, b.lit, t);
  out.moon = THREE.MathUtils.lerp(a.moon, b.moon, t);
  return out;
}

const sunVec = new THREE.Vector3();
const moonVec = new THREE.Vector3(-0.42, 0.72, -0.55).normalize();

export function sunDirection(hour: number): THREE.Vector3 {
  const p = (hour - 6.0) / 13.0;
  const az = 1.95 - p * 3.9;
  const el = Math.sin(Math.min(Math.max(p, -0.1), 1.1) * Math.PI) * 1.02 - 0.04;
  sunVec.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  return sunVec;
}

export function moonDirection(): THREE.Vector3 {
  return moonVec;
}

export const TIME_PRESETS: Array<{ id: string; label: string; hour: number }> = [
  { id: 'sunrise', label: 'Sunrise', hour: 6.3 },
  { id: 'morning', label: 'Morning', hour: 9.0 },
  { id: 'afternoon', label: 'Afternoon', hour: 14.5 },
  { id: 'golden', label: 'Golden hour', hour: 17.4 },
  { id: 'sunset', label: 'Sunset', hour: 18.55 },
  { id: 'night', label: 'Night', hour: 21.6 },
];

export function formatHour(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.round((hour - Math.floor(hour)) * 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
