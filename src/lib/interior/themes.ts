export type ThemeId = 'modern-luxury' | 'japandi' | 'contemporary-classic';

export interface Swatch {
  name: string;
  color: string;
}

export interface InteriorTheme {
  id: ThemeId;
  name: string;
  description: string;
  floor: { pattern: 'plank' | 'herringbone' | 'wide'; color: string; roughness: number };
  wall: string;
  ceiling: string;
  joinery: Swatch[];
  stone: Array<Swatch & { vein: string; kind: 'marble' | 'terrazzo' | 'limestone' }>;
  fabric: Swatch[];
  bedding: string;
  rug: string;
  leather: string;
  metal: { color: string; roughness: number };
  accent: string;
  bathStone: string;
  bedStyle: 'upholstered' | 'platform' | 'wingback';
  sofaStyle: 'modular' | 'low' | 'tufted';
  lampStyle: 'globe' | 'lantern' | 'chandelier';
  wainscot: boolean;
  plants: number;
  lightColor: string;
}

export const THEMES: Record<ThemeId, InteriorTheme> = {
  'modern-luxury': {
    id: 'modern-luxury',
    name: 'Modern Luxury',
    description: 'Smoked walnut, Nero Marquina marble, brushed brass and deep velvets.',
    floor: { pattern: 'wide', color: '#7d5c43', roughness: 0.42 },
    wall: '#d9d3ca',
    ceiling: '#efebe4',
    joinery: [
      { name: 'Smoked Walnut', color: '#4a3326' },
      { name: 'Ebonised Oak', color: '#2a2420' },
      { name: 'Champagne Lacquer', color: '#b9a07c' },
    ],
    stone: [
      { name: 'Nero Marquina', color: '#1d1d1f', vein: '#d8d4cc', kind: 'marble' },
      { name: 'Calacatta Gold', color: '#efeae2', vein: '#a99468', kind: 'marble' },
      { name: 'Grigio Terrazzo', color: '#8f8d88', vein: '#e3dfd6', kind: 'terrazzo' },
    ],
    fabric: [
      { name: 'Charcoal Velvet', color: '#3b3a3c' },
      { name: 'Taupe Bouclé', color: '#a59784' },
      { name: 'Forest Velvet', color: '#2f4a3c' },
      { name: 'Cognac Linen', color: '#8a5a3a' },
    ],
    bedding: '#e9e4da',
    rug: '#6f665c',
    leather: '#5a3a26',
    metal: { color: '#c4a47c', roughness: 0.28 },
    accent: '#c4a47c',
    bathStone: '#2a2a2c',
    bedStyle: 'upholstered',
    sofaStyle: 'modular',
    lampStyle: 'globe',
    wainscot: false,
    plants: 0.6,
    lightColor: '#ffd6a3',
  },
  japandi: {
    id: 'japandi',
    name: 'Japandi Minimalism',
    description: 'Pale oak, limestone, washi light and natural linens with black detailing.',
    floor: { pattern: 'plank', color: '#c9a77e', roughness: 0.55 },
    wall: '#ece7dd',
    ceiling: '#f4f1ea',
    joinery: [
      { name: 'Natural Oak', color: '#b48a5e' },
      { name: 'Ash Grey', color: '#9c9488' },
      { name: 'Charred Cedar', color: '#2b2622' },
    ],
    stone: [
      { name: 'Limestone', color: '#d8cfc0', vein: '#bfb39f', kind: 'limestone' },
      { name: 'Ivory Terrazzo', color: '#e6dfd2', vein: '#9b8f7d', kind: 'terrazzo' },
      { name: 'Basalt', color: '#3a3936', vein: '#55534f', kind: 'limestone' },
    ],
    fabric: [
      { name: 'Oat Linen', color: '#cdbfa8' },
      { name: 'Stone Linen', color: '#9a9488' },
      { name: 'Moss Cotton', color: '#6e7558' },
      { name: 'Ink Wool', color: '#2d2f33' },
    ],
    bedding: '#ede7dc',
    rug: '#c9bca6',
    leather: '#8a6a4a',
    metal: { color: '#1f1f1f', roughness: 0.5 },
    accent: '#243d32',
    bathStone: '#d4cbbd',
    bedStyle: 'platform',
    sofaStyle: 'low',
    lampStyle: 'lantern',
    wainscot: false,
    plants: 1,
    lightColor: '#ffe2b8',
  },
  'contemporary-classic': {
    id: 'contemporary-classic',
    name: 'Contemporary Classic',
    description: 'Herringbone oak, Calacatta marble, panelled walls and polished nickel.',
    floor: { pattern: 'herringbone', color: '#9c7650', roughness: 0.38 },
    wall: '#efe9df',
    ceiling: '#f7f4ee',
    joinery: [
      { name: 'Ivory Lacquer', color: '#e8e1d3' },
      { name: 'Classic Walnut', color: '#6b4a33' },
      { name: 'Sage Paint', color: '#8e9a86' },
    ],
    stone: [
      { name: 'Calacatta Viola', color: '#f1ece6', vein: '#8d7a7a', kind: 'marble' },
      { name: 'Arabescato', color: '#ebe8e3', vein: '#6d6d6d', kind: 'marble' },
      { name: 'Emperador', color: '#5e4636', vein: '#c9b39a', kind: 'marble' },
    ],
    fabric: [
      { name: 'Navy Velvet', color: '#243049' },
      { name: 'Sage Velvet', color: '#7f8b74' },
      { name: 'Ivory Damask', color: '#ddd3c1' },
      { name: 'Claret Velvet', color: '#5a2430' },
    ],
    bedding: '#f3eee6',
    rug: '#8b7e6e',
    leather: '#4e3324',
    metal: { color: '#d9d4c9', roughness: 0.18 },
    accent: '#c4a47c',
    bathStone: '#ece7e0',
    bedStyle: 'wingback',
    sofaStyle: 'tufted',
    lampStyle: 'chandelier',
    wainscot: true,
    plants: 0.5,
    lightColor: '#ffdcae',
  },
};

export const THEME_ORDER: ThemeId[] = ['modern-luxury', 'japandi', 'contemporary-classic'];
