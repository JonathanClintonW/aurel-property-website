'use client';

import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { create } from 'zustand';
import { RESIDENTIAL_LEVELS } from '@/lib/architecture/constants';
import { QUALITY_PRESETS, type QualityLevel } from '@/lib/quality';
import { useAurelStore } from '@/store/useAurelStore';
import { buildCity, type CityData } from './geometry/city';
import { getPodium, type PodiumGeometry } from './geometry/podium';
import { getRoof, type RoofGeometry } from './geometry/roof';
import { buildSite, type SiteGeometry } from './geometry/site';
import { getLevelGlass, getMassing, getShell, getStructure, getUnitFill } from './geometry/tower';
import {
  createExteriorLibrary,
  createLevelMaterials,
  createTowerGlass,
  type ExteriorLibrary,
  type LevelMaterials,
} from './materials';
import {
  asphaltTexture,
  concreteTexture,
  fabricTexture,
  grassTexture,
  paverTexture,
  travertineTexture,
  waterNormalTexture,
  woodTexture,
  type TextureSet,
} from './textures';

export interface Assets {
  textures: TextureSet;
  exterior: ExteriorLibrary;
  towerGlass: THREE.MeshStandardMaterial;
  levels: Record<number, LevelMaterials>;
  site: SiteGeometry;
  city: CityData;
  podium: PodiumGeometry;
  roof: RoofGeometry;
  model: GLTF | null;
  textureSize: number;
}

export const assets = {} as Assets;
let preloaded = false;

export interface LoadingState {
  progress: number;
  label: string;
  done: boolean;
  error: string | null;
  set: (p: Partial<Omit<LoadingState, 'set'>>) => void;
}

export const useLoading = create<LoadingState>((set) => ({
  progress: 0,
  label: 'Preparing the showroom',
  done: false,
  error: null,
  set: (p) => set(p),
}));

export const MODEL_URL = process.env.NEXT_PUBLIC_BUILDING_MODEL_URL || '';

interface Task {
  label: string;
  weight: number;
  run: (report: (fraction: number) => void) => Promise<void> | void;
}

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export const PRELOAD_SHARE = 0.8;

let gltfLoader: GLTFLoader | null = null;

export function getGLTFLoader(): GLTFLoader {
  if (gltfLoader) return gltfLoader;
  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');
  gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(draco);
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  return gltfLoader;
}

function tasks(quality: QualityLevel): Task[] {
  const size = QUALITY_PRESETS[quality].textureSize;
  const small = Math.min(size, 512);
  const list: Task[] = [
    {
      label: 'Setting the typography',
      weight: 3,
      run: async () => {
        if (typeof document !== 'undefined' && 'fonts' in document) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
      },
    },
    {
      label: 'Reading the residence schedule',
      weight: 5,
      run: async () => {
        const inv = await useAurelStore.getState().loadInventory();
        if (!inv) throw new Error('The residence schedule could not be loaded.');
      },
    },
    {
      label: 'Quarrying travertine and concrete',
      weight: 6,
      run: () => {
        assets.textureSize = size;
        assets.textures = {
          travertine: travertineTexture(small),
          concrete: concreteTexture(small),
        } as unknown as TextureSet;
      },
    },
    {
      label: 'Milling oak and walnut',
      weight: 9,
      run: async (report) => {
        const t = assets.textures;
        t.wood = { plank: woodTexture(size, 'plank'), wide: woodTexture(size, 'wide'), herringbone: woodTexture(size, 'herringbone') };
        report(0.7);
        await frame();
        t.deck = woodTexture(small, 'deck');
      },
    },
    {
      label: 'Preparing the landscape',
      weight: 7,
      run: async (report) => {
        const t = assets.textures;
        t.grass = grassTexture(small);
        t.asphalt = asphaltTexture(small);
        report(0.5);
        await frame();
        t.pavers = paverTexture(small);
        t.water = waterNormalTexture(256);
        t.fabric = fabricTexture(256);
      },
    },
    {
      label: 'Mixing architectural materials',
      weight: 3,
      run: () => {
        assets.exterior = createExteriorLibrary(assets.textures);
        assets.towerGlass = createTowerGlass();
        assets.levels = {};
        for (const level of RESIDENTIAL_LEVELS) assets.levels[level] = createLevelMaterials(assets.exterior, assets.towerGlass);
      },
    },
    {
      label: 'Raising twenty levels',
      weight: 10,
      run: async (report) => {
        for (const t of ['A', 'B', 'C'] as const) {
          getShell(t);
          getMassing(t);
          await frame();
        }
        getStructure();
        report(0.6);
        for (const level of RESIDENTIAL_LEVELS) getLevelGlass(level);
        for (const [t, units] of [['A', ['A', 'B', 'C', 'D']], ['B', ['A', 'B', 'C']], ['C', ['A', 'B']]] as const) {
          for (const u of units) getUnitFill(t, u);
        }
      },
    },
    {
      label: 'Shaping the Sky Deck and lobby',
      weight: 7,
      run: async () => {
        assets.roof = getRoof();
        await frame();
        assets.podium = getPodium();
      },
    },
    {
      label: 'Planting the gardens',
      weight: 7,
      run: () => {
        assets.site = buildSite();
      },
    },
    {
      label: 'Mapping the Marina District',
      weight: 4,
      run: () => {
        assets.city = buildCity(QUALITY_PRESETS[quality].cityDensity);
      },
    },
  ];
  if (MODEL_URL) {
    list.push({
      label: 'Loading the architectural model',
      weight: 14,
      run: async (report) => {
        try {
          assets.model = await getGLTFLoader().loadAsync(MODEL_URL, (e) => {
            if (e.lengthComputable && e.total > 0) report(e.loaded / e.total);
          });
        } catch (err) {
          console.warn('[aurel] Building model failed to load; using the procedural tower instead.', err);
          assets.model = null;
        }
      },
    });
  } else {
    assets.model = null;
  }
  list.push({
    label: 'Furnishing the residences',
    weight: 9,
    run: async () => {
      const { prepareInterior } = await import('./geometry/interior');
      const theme = useAurelStore.getState().interior.theme;
      prepareInterior('A', theme);
    },
  });
  return list;
}

export async function preloadAssets(quality: QualityLevel): Promise<void> {
  const set = useLoading.getState().set;
  if (preloaded) {
    set({ progress: PRELOAD_SHARE, label: 'Ready' });
    return;
  }
  const list = tasks(quality);
  const total = list.reduce((s, t) => s + t.weight, 0);
  let done = 0;
  for (const task of list) {
    set({ label: task.label });
    await frame();
    await task.run((f) => set({ progress: ((done + task.weight * Math.min(1, Math.max(0, f))) / total) * PRELOAD_SHARE }));
    done += task.weight;
    set({ progress: (done / total) * PRELOAD_SHARE });
  }
  preloaded = true;
}

export function assetsReady(): boolean {
  return preloaded;
}
