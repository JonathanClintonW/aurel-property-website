import * as THREE from 'three';
import { THEMES, type InteriorTheme, type ThemeId } from '@/lib/interior/themes';
import { artTexture, rug, stoneTexture, type TextureSet } from './textures';

type Std = THREE.MeshStandardMaterial;

export const glassUniforms = {
  uLit: { value: 0 },
  uGlow: { value: new THREE.Color('#ffc98a') },
  uTint: { value: 0.0 },
};

export const nightEmissive: Array<{ mat: Std; day: number; night: number }> = [];

function std(params: THREE.MeshStandardMaterialParameters): Std {
  const m = new THREE.MeshStandardMaterial(params);
  m.userData.baseColor = m.color.clone();
  m.userData.baseEmissive = m.emissive.clone();
  m.userData.baseEnv = m.envMapIntensity;
  return m;
}

function repeat(t: THREE.Texture, r = 1): THREE.Texture {
  const c = t.clone();
  c.repeat.set(r, r);
  c.needsUpdate = true;
  return c;
}

function glassShader(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLit = glassUniforms.uLit;
    shader.uniforms.uGlow = glassUniforms.uGlow;
    shader.uniforms.uTint = glassUniforms.uTint;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLit;\nvarying float vLit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLit;\nuniform vec3 uGlow;\nuniform float uTint;\nvarying float vLit;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.82, 1.18, fract(vLit * 71.0));',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat litPane = step(vLit, uLit);\ntotalEmissiveRadiance += uGlow * litPane * (0.45 + 0.55 * fract(vLit * 37.0)) * (1.0 - uTint * 0.6);',
      );
  };
  m.customProgramCacheKey = () => 'aurel-tower-glass';
}

export function createTowerGlass(): Std {
  const m = std({
    color: '#22323a',
    metalness: 0.9,
    roughness: 0.05,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  glassShader(m);
  return m;
}

export type ExteriorLibrary = Record<string, Std>;

export function createExteriorLibrary(tex: TextureSet): ExteriorLibrary {
  const lib: ExteriorLibrary = {
    slab: std({ color: '#e6e0d4', roughness: 0.62, map: repeat(tex.concrete) }),
    stone: std({ color: '#efe6d6', roughness: 0.72, map: repeat(tex.travertine) }),
    stoneLight: std({ color: '#f1ebe1', roughness: 0.55, map: repeat(tex.travertine) }),
    stoneDark: std({ color: '#5d5a55', roughness: 0.7, map: repeat(tex.concrete) }),
    fins: std({ color: '#a88b63', metalness: 1, roughness: 0.34, envMapIntensity: 1.2 }),
    bronze: std({ color: '#a88b63', metalness: 1, roughness: 0.32, envMapIntensity: 1.2 }),
    frames: std({ color: '#2a2b2b', metalness: 0.8, roughness: 0.45 }),
    metal: std({ color: '#8f9192', metalness: 0.9, roughness: 0.35 }),
    metalDark: std({ color: '#2b2c2c', metalness: 0.7, roughness: 0.5 }),
    glassFrame: std({ color: '#2a2b2b', metalness: 0.8, roughness: 0.4 }),
    railGlass: std({
      color: '#a9c2c6',
      metalness: 0.1,
      roughness: 0.03,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      envMapIntensity: 1.6,
      side: THREE.DoubleSide,
    }),
    lobbyGlass: std({
      color: '#9fb7bd',
      metalness: 0.4,
      roughness: 0.04,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      envMapIntensity: 1.4,
      side: THREE.DoubleSide,
    }),
    decks: std({ color: '#b8a58b', roughness: 0.7, map: repeat(tex.deck, 1) }),
    teak: std({ color: '#b68a5f', roughness: 0.62, map: repeat(tex.deck, 1) }),
    rails: std({ color: '#a88b63', metalness: 1, roughness: 0.3 }),
    planters: std({ color: '#cfc6b6', roughness: 0.8, map: repeat(tex.concrete) }),
    green: std({ color: '#4f6a3e', roughness: 0.92 }),
    foliage: std({ color: '#53703f', roughness: 0.9 }),
    hedge: std({ color: '#3f5a33', roughness: 0.95 }),
    trunk: std({ color: '#5a4636', roughness: 0.9 }),
    soil: std({ color: '#3c3127', roughness: 1 }),
    soffit: std({ color: '#fff3dd', emissive: '#ffd9a0', emissiveIntensity: 0 }),
    lights: std({ color: '#fff7ea', emissive: '#ffe2b0', emissiveIntensity: 0.2 }),
    lampHead: std({ color: '#f4efe6', emissive: '#ffd59a', emissiveIntensity: 0 }),
    poolLight: std({ color: '#e8fbff', emissive: '#9fe8ff', emissiveIntensity: 0 }),
    glow: std({ color: '#fff3df', emissive: '#ffd29a', emissiveIntensity: 0.6 }),
    fire: std({ color: '#ffb36b', emissive: '#ff8a3c', emissiveIntensity: 2.2 }),
    screen: std({ color: '#0d1114', emissive: '#4c7a8a', emissiveIntensity: 0.4, roughness: 0.2 }),
    cushion: std({ color: '#ece6da', roughness: 0.95 }),
    cushionWhite: std({ color: '#f1ede4', roughness: 0.95 }),
    canvas: std({ color: '#efe9de', roughness: 0.95, side: THREE.DoubleSide }),
    poolTile: std({ color: '#7fb6bd', roughness: 0.35, map: repeat(tex.pavers, 0.5) }),
    floorStone: std({ color: '#efe7da', roughness: 0.35, map: repeat(tex.travertine) }),
    ceiling: std({ color: '#ece7de', roughness: 0.95 }),
    canopy: std({ color: '#f0ebe2', roughness: 0.6, map: repeat(tex.concrete) }),
    wood: std({ color: '#a77d55', roughness: 0.55, map: repeat(tex.wood.plank) }),
    woodDark: std({ color: '#5a3f2c', roughness: 0.5, map: repeat(tex.wood.wide) }),
    rug: std({ color: '#8f8578', roughness: 1 }),
    fabric: std({ color: '#cfc4b2', roughness: 0.95, map: repeat(tex.fabric) }),
    fabricDark: std({ color: '#4a4a4c', roughness: 0.95, map: repeat(tex.fabric) }),
    leather: std({ color: '#6a4630', roughness: 0.55 }),
    rubber: std({ color: '#26282a', roughness: 0.9 }),
    mirror: std({ color: '#d9dfe2', metalness: 1, roughness: 0.04 }),
    roofGrass: std({ color: '#6c8a4d', roughness: 1, map: repeat(tex.grass) }),
    ground: std({ color: '#8c8a84', roughness: 0.95, map: repeat(tex.concrete) }),
    grass: std({ color: '#a9c08a', roughness: 1, map: repeat(tex.grass) }),
    asphalt: std({ color: '#6a6c6d', roughness: 0.92, map: repeat(tex.asphalt) }),
    paint: std({ color: '#e9e6de', roughness: 0.8 }),
    pavers: std({ color: '#e7e0d3', roughness: 0.85, map: repeat(tex.pavers) }),
    drive: std({ color: '#cfc5b5', roughness: 0.8, map: repeat(tex.pavers) }),
    curb: std({ color: '#cbc6bc', roughness: 0.8 }),
    concrete: std({ color: '#b9b5ad', roughness: 0.85, map: repeat(tex.concrete) }),
    playSurface: std({ color: '#8b5e4a', roughness: 0.95 }),
    sand: std({ color: '#dccaa6', roughness: 1 }),
    playColor: std({ color: '#c4a47c', roughness: 0.6 }),
    playColor2: std({ color: '#3f6a59', roughness: 0.6 }),
    rope: std({ color: '#c9bba3', roughness: 1 }),
    void: std({ color: '#050505', roughness: 1 }),
  };
  nightEmissive.length = 0;
  nightEmissive.push(
    { mat: lib.soffit, day: 0, night: 1.6 },
    { mat: lib.lights, day: 0.25, night: 2.2 },
    { mat: lib.lampHead, day: 0, night: 3.0 },
    { mat: lib.poolLight, day: 0, night: 2.4 },
    { mat: lib.glow, day: 0.5, night: 2.4 },
  );
  return lib;
}

export const LEVEL_SLOTS = ['slab', 'stone', 'fins', 'frames', 'railGlass', 'decks', 'rails', 'planters', 'green', 'soffit'] as const;
export type LevelSlot = (typeof LEVEL_SLOTS)[number] | 'glass';

export interface LevelMaterials {
  mats: Record<LevelSlot, Std>;
  facade: Std[];
  plane: THREE.Plane;
}

export function createLevelMaterials(lib: ExteriorLibrary, glass: Std): LevelMaterials {
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6);
  const mats = {} as Record<LevelSlot, Std>;
  for (const slot of LEVEL_SLOTS) {
    const m = lib[slot].clone();
    m.userData = { ...lib[slot].userData };
    mats[slot] = m;
  }
  const g = glass.clone();
  g.userData = { ...glass.userData };
  glassShader(g);
  mats.glass = g;
  const facade = (['stone', 'fins', 'frames', 'railGlass', 'decks', 'rails', 'planters', 'green', 'soffit', 'glass'] as LevelSlot[]).map((s) => mats[s]);
  for (const m of facade) {
    m.clippingPlanes = [plane];
    m.clipShadows = true;
  }
  mats.slab.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6)];
  return { mats, facade, plane };
}

export function disposeLevelMaterials(lm: LevelMaterials) {
  for (const m of Object.values(lm.mats)) m.dispose();
}

export type InteriorSlot =
  | 'floorWood'
  | 'floorStone'
  | 'wall'
  | 'wainscot'
  | 'ceiling'
  | 'joinery'
  | 'joineryDark'
  | 'stone'
  | 'bathStone'
  | 'fabric'
  | 'fabric2'
  | 'bedding'
  | 'rug'
  | 'leather'
  | 'metal'
  | 'metalDark'
  | 'ceramic'
  | 'glass'
  | 'mirror'
  | 'plant'
  | 'pot'
  | 'shade'
  | 'art'
  | 'appliance'
  | 'screen'
  | 'deck'
  | 'outdoor'
  | 'curtain'
  | 'door'
  | 'downlight'
  | 'common'
  | 'core'
  | 'liftDoor';

export interface InteriorMaterials {
  theme: ThemeId;
  mats: Record<InteriorSlot, Std>;
  setVariants: (v: { fabric: number; joinery: number; stone: number }) => void;
  dispose: () => void;
}

export function createInteriorMaterials(themeId: ThemeId, tex: TextureSet, textureSize: number): InteriorMaterials {
  const theme: InteriorTheme = THEMES[themeId];
  const floorMap = repeat(tex.wood[theme.floor.pattern], 1);
  const fabricMap = repeat(tex.fabric, 1);
  const mats: Record<InteriorSlot, Std> = {
    floorWood: std({ color: theme.floor.color, roughness: theme.floor.roughness, map: floorMap }),
    floorStone: std({ color: '#ffffff', roughness: 0.28, map: stoneTexture(theme.bathStone, '#9b948a', 'limestone', textureSize) }),
    wall: std({ color: theme.wall, roughness: 0.92 }),
    wainscot: std({ color: new THREE.Color(theme.wall).multiplyScalar(1.03), roughness: 0.8 }),
    ceiling: std({ color: theme.ceiling, roughness: 0.95, side: THREE.DoubleSide, emissive: theme.ceiling, emissiveIntensity: 0.22 }),
    joinery: std({ color: theme.joinery[0].color, roughness: 0.5, map: repeat(tex.wood.plank, 1) }),
    joineryDark: std({ color: new THREE.Color(theme.joinery[0].color).multiplyScalar(0.6), roughness: 0.5, map: repeat(tex.wood.plank, 1) }),
    stone: std({ color: '#ffffff', roughness: 0.18, map: stoneTexture(theme.stone[0].color, theme.stone[0].vein, theme.stone[0].kind, textureSize) }),
    bathStone: std({ color: '#ffffff', roughness: 0.2, map: stoneTexture(theme.stone[0].color, theme.stone[0].vein, theme.stone[0].kind, textureSize) }),
    fabric: std({ color: theme.fabric[0].color, roughness: 0.96, map: fabricMap }),
    fabric2: std({ color: theme.fabric[1].color, roughness: 0.96, map: fabricMap }),
    bedding: std({ color: theme.bedding, roughness: 0.98, map: fabricMap }),
    rug: std({ color: '#ffffff', roughness: 1, map: rug(theme.rug, theme.accent) }),
    leather: std({ color: theme.leather, roughness: 0.5 }),
    metal: std({ color: theme.metal.color, metalness: 1, roughness: theme.metal.roughness }),
    metalDark: std({ color: '#1e1e1f', metalness: 0.7, roughness: 0.45 }),
    ceramic: std({ color: '#f6f4ef', roughness: 0.12 }),
    glass: std({ color: '#cfe0e2', metalness: 0.2, roughness: 0.02, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }),
    mirror: std({ color: '#dfe5e8', metalness: 1, roughness: 0.03 }),
    plant: std({ color: '#4d6b3d', roughness: 0.85 }),
    pot: std({ color: themeId === 'japandi' ? '#8b6e55' : '#d8d1c5', roughness: 0.75 }),
    shade: std({ color: '#fff4e2', emissive: theme.lightColor, emissiveIntensity: 0.8, roughness: 0.9, side: THREE.DoubleSide }),
    art: std({ color: '#ffffff', roughness: 0.8, map: artTexture(themeId.length * 13, themeId === 'japandi' ? ['#ece6da', '#2d2f33', '#b48a5e', '#6e7558'] : themeId === 'contemporary-classic' ? ['#efe9df', '#243049', '#c4a47c', '#7f8b74'] : ['#1f1f21', '#c4a47c', '#6e665c', '#d9d3ca']) }),
    appliance: std({ color: '#2a2b2d', metalness: 0.85, roughness: 0.3 }),
    screen: std({ color: '#060708', metalness: 0.2, roughness: 0.15 }),
    deck: std({ color: '#b38c66', roughness: 0.7, map: repeat(tex.deck, 1) }),
    outdoor: std({ color: '#e6e0d4', roughness: 0.95 }),
    curtain: std({ color: themeId === 'modern-luxury' ? '#d9d1c4' : themeId === 'japandi' ? '#ebe3d4' : '#eee6d8', roughness: 1, transparent: true, opacity: 0.88, side: THREE.DoubleSide }),
    door: std({ color: new THREE.Color(theme.joinery[0].color).lerp(new THREE.Color(theme.wall), 0.25), roughness: 0.55, map: repeat(tex.wood.plank, 1) }),
    downlight: std({ color: '#fffaf2', emissive: theme.lightColor, emissiveIntensity: 1.4 }),
    common: std({ color: '#efe6d8', roughness: 0.35, map: repeat(tex.travertine) }),
    core: std({ color: '#cbc5ba', roughness: 0.8, map: repeat(tex.concrete) }),
    liftDoor: std({ color: '#a88b63', metalness: 1, roughness: 0.3 }),
  };
  const setVariants = (v: { fabric: number; joinery: number; stone: number }) => {
    const f = theme.fabric[v.fabric % theme.fabric.length];
    const f2 = theme.fabric[(v.fabric + 1) % theme.fabric.length];
    mats.fabric.color.set(f.color);
    mats.fabric2.color.set(f2.color);
    const j = theme.joinery[v.joinery % theme.joinery.length];
    mats.joinery.color.set(j.color);
    mats.joineryDark.color.set(j.color).multiplyScalar(0.6);
    const s = theme.stone[v.stone % theme.stone.length];
    mats.stone.map = stoneTexture(s.color, s.vein, s.kind, textureSize);
    mats.stone.needsUpdate = true;
  };
  return {
    theme: themeId,
    mats,
    setVariants,
    dispose: () => {
      for (const m of Object.values(mats)) m.dispose();
      floorMap.dispose();
      fabricMap.dispose();
    },
  };
}
