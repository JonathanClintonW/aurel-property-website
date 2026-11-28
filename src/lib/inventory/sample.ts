import {
  BUILDING_ID,
  BUILDING_TOP,
  LEVEL_LOBBY,
  LEVEL_ROOF,
  RESIDENTIAL_FLOORS,
  RESIDENTIAL_LEVELS,
  levelElevation,
  levelHeight,
  templateForLevel,
  type TemplateId,
} from '../architecture/constants';
import { getFloorLayout, type Orientation } from '../architecture/layouts';
import { AMENITIES } from './amenities';
import type { Availability, Building, Floor, FloorCategory, Inventory, InventoryProvider, Unit } from './types';

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function random01(seed: string): number {
  let t = hash(seed) + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const PRICE_PER_SQM: Record<TemplateId, number> = { A: 9200, B: 11400, C: 14600 };
const ORIENTATION_FACTOR: Record<Orientation, number> = { S: 1.08, SW: 1.06, SE: 1.05, W: 1.0, E: 1.0, NW: 0.96, NE: 0.97, N: 0.95 };

const OVERRIDES: Record<string, Availability> = {
  '3A': 'sold',
  '3B': 'sold',
  '3C': 'sold',
  '3D': 'sold',
  '18A': 'available',
  '18B': 'reserved',
  '19A': 'sold',
  '19B': 'available',
  '20A': 'reserved',
  '20B': 'available',
  '14A': 'available',
  '12B': 'available',
  '9B': 'available',
};

function availabilityFor(code: string, level: number): Availability {
  const forced = OVERRIDES[code];
  if (forced) return forced;
  const r = random01(`aurel:${code}`);
  const soldShare = 0.2 + (level <= 6 ? 0.14 : 0);
  if (r < soldShare) return 'sold';
  if (r < soldShare + 0.16) return 'reserved';
  return 'available';
}

const CATEGORY: Record<TemplateId, { category: FloorCategory; label: string }> = {
  A: { category: 'residences', label: 'Residences' },
  B: { category: 'sky-residences', label: 'Sky Residences' },
  C: { category: 'penthouses', label: 'Penthouses' },
};

function floorView(level: number): string {
  if (level <= 4) return 'Garden canopy and the waterfront promenade';
  if (level <= 10) return 'Marina bay over the promenade trees';
  if (level <= 17) return 'Open bay and the far-shore skyline';
  return 'Panoramic bay, city and hill views';
}

const RESIDENT_AMENITIES = ['pool', 'lobby', 'lounge', 'cowork', 'fitness', 'spa', 'garden', 'playground', 'parking'];

export function buildSampleInventory(): Inventory {
  const building: Building = {
    id: BUILDING_ID,
    name: 'AUREL',
    tagline: 'Residences Beyond Ordinary',
    address: '1 Aurel Promenade',
    district: 'Marina District',
    city: 'Port Calder',
    completion: 'Q4 2028',
    designStudio: 'AUREL Design Studio',
    developer: 'Aurel Living',
    residentialLevels: RESIDENTIAL_FLOORS,
    height: Math.round(BUILDING_TOP),
    currency: 'USD',
    sample: true,
    sampleNotice:
      'AUREL is a fictional development. All prices, availability, areas and specifications are sample data for demonstration only and do not constitute an offer.',
  };

  const floors: Floor[] = [];
  const units: Unit[] = [];

  floors.push({
    buildingId: BUILDING_ID,
    floorId: 'LG',
    level: LEVEL_LOBBY,
    label: 'Garden Lobby',
    category: 'lobby',
    categoryLabel: 'Lobby & Amenities',
    elevation: 0,
    height: levelHeight(LEVEL_LOBBY),
    template: null,
    unitIds: [],
    primaryView: 'S',
    viewDescription: 'Entrance garden and reflecting pool',
    grossArea: 768,
    modelRef: 'procedural://level/G',
  });

  for (const level of RESIDENTIAL_LEVELS) {
    const template = templateForLevel(level);
    const layout = getFloorLayout(template);
    const ids: string[] = [];
    const floorPremium = 1 + 0.018 * (level - 1);
    for (const u of layout.units) {
      const code = `${level}${u.id}`;
      const ppsqm = PRICE_PER_SQM[template] * floorPremium * ORIENTATION_FACTOR[u.orientation];
      const raw = u.interiorArea * ppsqm + u.balconyArea * ppsqm * 0.35;
      const price = Math.round(raw / 5000) * 5000;
      const totalArea = Math.round((u.interiorArea + u.balconyArea) * 10) / 10;
      ids.push(code);
      units.push({
        buildingId: BUILDING_ID,
        floorId: `L${level}`,
        unitId: code,
        code,
        level,
        layout: { template, unit: u.id },
        type: u.typeId,
        typeLabel: u.typeLabel,
        bedrooms: u.bedrooms,
        bathrooms: u.bathrooms,
        interiorArea: Math.round(u.interiorArea * 10) / 10,
        balconyArea: Math.round(u.balconyArea * 10) / 10,
        totalArea,
        price,
        pricePerSqm: Math.round(price / totalArea),
        currency: 'USD',
        availability: availabilityFor(code, level),
        orientation: u.orientation,
        viewDescription: u.viewDescription,
        elevation: Math.round(levelElevation(level) * 10) / 10,
        amenities: RESIDENT_AMENITIES,
        features: [...u.features, level >= 18 ? 'Three basement parking spaces' : 'Two basement parking spaces'],
        modelRef: `procedural://template/${template}/unit/${u.id}`,
        floorPlanRef: `/api/floorplans/${code}`,
        brochureRef: `/api/brochure/${code}`,
        sample: true,
      });
    }
    const cat = CATEGORY[template];
    floors.push({
      buildingId: BUILDING_ID,
      floorId: `L${level}`,
      level,
      label: `Level ${level}`,
      category: cat.category,
      categoryLabel: cat.label,
      elevation: Math.round(levelElevation(level) * 10) / 10,
      height: levelHeight(level),
      template,
      unitIds: ids,
      primaryView: 'S',
      viewDescription: floorView(level),
      grossArea: layout.grossArea,
      modelRef: `procedural://level/${level}`,
    });
  }

  floors.push({
    buildingId: BUILDING_ID,
    floorId: 'LR',
    level: LEVEL_ROOF,
    label: 'Sky Deck',
    category: 'rooftop',
    categoryLabel: 'Rooftop Amenities',
    elevation: Math.round(levelElevation(LEVEL_ROOF) * 10) / 10,
    height: levelHeight(LEVEL_ROOF),
    template: null,
    unitIds: [],
    primaryView: 'S',
    viewDescription: '360° bay, city and hill panorama',
    grossArea: 768,
    modelRef: 'procedural://level/R',
  });

  return { building, floors, units, amenities: AMENITIES, generatedAt: new Date(0).toISOString() };
}

let cached: Inventory | null = null;

export const sampleInventoryProvider: InventoryProvider = {
  id: 'sample',
  async getInventory() {
    cached ??= buildSampleInventory();
    return cached;
  },
  async requestReservation(input) {
    cached ??= buildSampleInventory();
    const unit = cached.units.find((u) => u.unitId === input.unitId);
    if (!unit || unit.availability !== 'available') {
      return {
        status: 'unavailable',
        availability: unit?.availability ?? 'sold',
        message: 'This residence is not currently available for reservation.',
      };
    }
    return {
      status: 'pending_confirmation',
      availability: unit.availability,
      message: 'Your request has been received. A sales advisor will confirm availability before anything is reserved.',
    };
  },
};
