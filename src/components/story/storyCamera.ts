export interface Pose {
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
  time: number;
}

export type PoseId = 'hero' | 'vision' | 'philosophy' | 'residences' | 'lifestyle' | 'location' | 'sustainability' | 'availability' | 'inquire';

export const POSES: Record<PoseId, Pose> = {
  hero: { px: 160, py: 70, pz: 205, tx: 0, ty: 34, tz: 0, fov: 38, time: 15.8 },
  vision: { px: 230, py: 150, pz: 300, tx: 0, ty: 22, tz: 10, fov: 36, time: 15.2 },
  philosophy: { px: 31, py: 47, pz: 33, tx: 15, ty: 44.5, tz: 10.5, fov: 32, time: 16.6 },
  residences: { px: -78, py: 44, pz: 82, tx: 0, ty: 40, tz: 0, fov: 36, time: 17.1 },
  lifestyle: { px: 30, py: 96, pz: 46, tx: 0, ty: 74.6, tz: 5, fov: 36, time: 18.35 },
  location: { px: 160, py: 300, pz: 640, tx: 0, ty: 0, tz: -60, fov: 38, time: 16.4 },
  sustainability: { px: 70, py: 26, pz: 52, tx: 27, ty: 4, tz: 0, fov: 36, time: 9.6 },
  availability: { px: 0, py: 40, pz: 175, tx: 0, ty: 38, tz: 0, fov: 36, time: 13.8 },
  inquire: { px: -140, py: 36, pz: 160, tx: 0, ty: 42, tz: 0, fov: 36, time: 20.6 },
};

const KEYS: Array<keyof Pose> = ['px', 'py', 'pz', 'tx', 'ty', 'tz', 'fov', 'time'];

export const storyCamera = {
  target: { ...POSES.hero } as Pose,
  current: { ...POSES.hero } as Pose,
  reduced: false,
  listeners: new Set<() => void>(),
};

function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

export function blendPose(a: Pose, b: Pose, t: number) {
  const k = storyCamera.reduced ? (t >= 0.5 ? 1 : 0) : smooth(t);
  for (const key of KEYS) storyCamera.target[key] = a[key] + (b[key] - a[key]) * k;
  for (const l of storyCamera.listeners) l();
}

export function resetStoryCamera() {
  Object.assign(storyCamera.target, POSES.hero);
  Object.assign(storyCamera.current, POSES.hero);
}

export const POSE_KEYS = KEYS;
