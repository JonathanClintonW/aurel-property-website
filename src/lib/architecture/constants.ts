export const BUILDING_ID = 'aurel-marina';

export const PLATE_W = 32;
export const PLATE_D = 24;
export const HALF_W = PLATE_W / 2;
export const HALF_D = PLATE_D / 2;

export const FLOOR_H = 3.4;
export const SLAB_T = 0.32;
export const CEILING_H = 2.75;
export const LOBBY_H = 6.4;

export const RESIDENTIAL_FLOORS = 20;
export const LEVEL_LOBBY = 0;
export const LEVEL_ROOF = RESIDENTIAL_FLOORS + 1;

export const CORRIDOR_Z = 1.2;
export const CORE = { x0: -4.5, x1: 4.5, z0: -HALF_D, z1: -CORRIDOR_Z };
export const BAND = { facade: 5.0, hall: 1.4, inner: 4.4 };

export const ROOF_ELEVATION = LOBBY_H + RESIDENTIAL_FLOORS * FLOOR_H;
export const BUILDING_TOP = ROOF_ELEVATION + 5.2;

export function levelElevation(level: number): number {
  if (level <= LEVEL_LOBBY) return 0;
  if (level >= LEVEL_ROOF) return ROOF_ELEVATION;
  return LOBBY_H + (level - 1) * FLOOR_H;
}

export function levelHeight(level: number): number {
  if (level === LEVEL_LOBBY) return LOBBY_H;
  if (level === LEVEL_ROOF) return 5.2;
  return FLOOR_H;
}

export type TemplateId = 'A' | 'B' | 'C';

export function templateForLevel(level: number): TemplateId {
  if (level <= 10) return 'A';
  if (level <= 17) return 'B';
  return 'C';
}

export const RESIDENTIAL_LEVELS: number[] = Array.from({ length: RESIDENTIAL_FLOORS }, (_, i) => i + 1);
export const ALL_LEVELS: number[] = [LEVEL_LOBBY, ...RESIDENTIAL_LEVELS, LEVEL_ROOF];

export function levelLabel(level: number): string {
  if (level === LEVEL_LOBBY) return 'G';
  if (level === LEVEL_ROOF) return 'R';
  return String(level);
}

export function levelName(level: number): string {
  if (level === LEVEL_LOBBY) return 'Garden Lobby';
  if (level === LEVEL_ROOF) return 'Sky Deck';
  return `Level ${level}`;
}

export function isResidentialLevel(level: number): boolean {
  return level >= 1 && level <= RESIDENTIAL_FLOORS;
}

export const SITE = { x0: -64, x1: 64, z0: -54, z1: 58 };
