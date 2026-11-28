import { ALL_LEVELS } from '@/lib/architecture/constants';

export interface LevelAnim {
  lift: number;
  cut: number;
  hidden: boolean;
  interior: number;
  hover: number;
  dim: number;
  match: number;
}

export const levelAnim: Record<number, LevelAnim> = Object.fromEntries(
  ALL_LEVELS.map((l) => [l, { lift: 0, cut: 0, hidden: false, interior: 0, hover: 0, dim: 0, match: 0 }]),
);

export interface UnitAnim {
  focus: number;
  fade: number;
  hover: number;
}

const units = new Map<string, UnitAnim>();

export function unitAnim(code: string): UnitAnim {
  let a = units.get(code);
  if (!a) {
    a = { focus: 0, fade: 0, hover: 0 };
    units.set(code, a);
  }
  return a;
}

export const world = {
  intro: 0,
  ceilings: 0,
  furnished: 1,
  explodeLabels: 0,
  structure: 0,
  facade: 1,
  layouts: 0,
  landscape: 1,
  amenityFocus: null as string | null,
  amenityGlow: 0,
};

let invalidateFn: (() => void) | null = null;
const continuous = new Set<string>();

export function bindInvalidate(fn: (() => void) | null) {
  invalidateFn = fn;
}

export function requestRender() {
  invalidateFn?.();
}

export function setContinuous(reason: string, on: boolean) {
  if (on) continuous.add(reason);
  else continuous.delete(reason);
  requestRender();
}

export function isContinuous(): boolean {
  return continuous.size > 0;
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}
