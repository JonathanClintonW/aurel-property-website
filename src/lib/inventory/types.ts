import type { TemplateId } from '../architecture/constants';
import type { Orientation, UnitTypeId } from '../architecture/layouts';

export type { Orientation, UnitTypeId };

export type Availability = 'available' | 'reserved' | 'sold';
export type Currency = 'USD';
export type FloorCategory = 'lobby' | 'residences' | 'sky-residences' | 'penthouses' | 'rooftop';

export interface Unit {
  buildingId: string;
  floorId: string;
  unitId: string;
  code: string;
  level: number;
  layout: { template: TemplateId; unit: string };
  type: UnitTypeId;
  typeLabel: string;
  bedrooms: number;
  bathrooms: number;
  interiorArea: number;
  balconyArea: number;
  totalArea: number;
  price: number;
  pricePerSqm: number;
  currency: Currency;
  availability: Availability;
  orientation: Orientation;
  viewDescription: string;
  elevation: number;
  amenities: string[];
  features: string[];
  modelRef: string;
  floorPlanRef: string;
  brochureRef: string;
  sample: boolean;
}

export interface Floor {
  buildingId: string;
  floorId: string;
  level: number;
  label: string;
  category: FloorCategory;
  categoryLabel: string;
  elevation: number;
  height: number;
  template: TemplateId | null;
  unitIds: string[];
  primaryView: Orientation;
  viewDescription: string;
  grossArea: number;
  modelRef: string;
}

export interface AmenityCamera {
  position: [number, number, number];
  target: [number, number, number];
}

export interface Amenity {
  id: string;
  name: string;
  location: string;
  level: 'G' | 'R' | 'Site' | 'B1';
  summary: string;
  description: string;
  details: string[];
  hours: string;
  hotspot: [number, number, number];
  camera: AmenityCamera;
  hasModel: boolean;
}

export interface Building {
  id: string;
  name: string;
  tagline: string;
  address: string;
  district: string;
  city: string;
  completion: string;
  designStudio: string;
  developer: string;
  residentialLevels: number;
  height: number;
  currency: Currency;
  sample: boolean;
  sampleNotice: string;
}

export interface Inventory {
  building: Building;
  floors: Floor[];
  units: Unit[];
  amenities: Amenity[];
  generatedAt: string;
}

export interface ReservationRequestInput {
  unitId: string;
  name: string;
  email: string;
  phone: string;
}

export interface ReservationResult {
  status: 'pending_confirmation' | 'confirmed' | 'unavailable';
  availability: Availability;
  message: string;
}

export interface InventoryProvider {
  id: string;
  getInventory(): Promise<Inventory>;
  requestReservation(input: ReservationRequestInput): Promise<ReservationResult>;
}
