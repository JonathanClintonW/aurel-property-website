export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';
export type QualitySetting = QualityLevel | 'auto';

export interface QualityPreset {
  label: string;
  dpr: [number, number];
  shadowMap: number;
  postprocessing: boolean;
  ao: boolean;
  bloom: boolean;
  multisampling: number;
  envResolution: number;
  treeDensity: number;
  cityDensity: number;
  cars: number;
  interiorLights: number;
  textureSize: number;
  dof: boolean;
}

export const QUALITY_PRESETS: Record<QualityLevel, QualityPreset> = {
  low: {
    label: 'Low',
    dpr: [0.75, 1],
    shadowMap: 0,
    postprocessing: false,
    ao: false,
    bloom: false,
    multisampling: 0,
    envResolution: 64,
    treeDensity: 0.45,
    cityDensity: 0.5,
    cars: 10,
    interiorLights: 2,
    textureSize: 256,
    dof: false,
  },
  medium: {
    label: 'Medium',
    dpr: [1, 1.5],
    shadowMap: 1024,
    postprocessing: true,
    ao: false,
    bloom: true,
    multisampling: 0,
    envResolution: 128,
    treeDensity: 0.7,
    cityDensity: 0.75,
    cars: 22,
    interiorLights: 4,
    textureSize: 512,
    dof: false,
  },
  high: {
    label: 'High',
    dpr: [1, 2],
    shadowMap: 2048,
    postprocessing: true,
    ao: true,
    bloom: true,
    multisampling: 4,
    envResolution: 256,
    treeDensity: 1,
    cityDensity: 1,
    cars: 36,
    interiorLights: 6,
    textureSize: 1024,
    dof: true,
  },
  ultra: {
    label: 'Ultra',
    dpr: [1.5, 2],
    shadowMap: 4096,
    postprocessing: true,
    ao: true,
    bloom: true,
    multisampling: 8,
    envResolution: 512,
    treeDensity: 1,
    cityDensity: 1,
    cars: 48,
    interiorLights: 8,
    textureSize: 1024,
    dof: true,
  },
};

export const QUALITY_ORDER: QualityLevel[] = ['low', 'medium', 'high', 'ultra'];

export function detectQuality(): QualityLevel {
  if (typeof window === 'undefined') return 'high';
  const nav = navigator as Navigator & { deviceMemory?: number };
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 8;
  if ((coarse && small) || memory <= 2 || cores <= 2) return 'low';
  if (coarse || memory <= 4 || cores <= 4) return 'medium';
  return 'high';
}

export function demote(level: QualityLevel): QualityLevel {
  const i = QUALITY_ORDER.indexOf(level);
  return QUALITY_ORDER[Math.max(0, i - 1)];
}
