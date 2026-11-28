import { BAND, CORE, CORRIDOR_Z, HALF_D, HALF_W, type TemplateId } from './constants';

export type RoomType =
  | 'living'
  | 'dining'
  | 'kitchen'
  | 'family'
  | 'media'
  | 'library'
  | 'lounge'
  | 'study'
  | 'master'
  | 'bedroom'
  | 'dressing'
  | 'ensuite'
  | 'bath'
  | 'wc'
  | 'laundry'
  | 'pantry'
  | 'entry'
  | 'hall'
  | 'gallery'
  | 'balcony'
  | 'corridor'
  | 'lift'
  | 'stair'
  | 'service'
  | 'corehall';

export type Side = 'N' | 'S' | 'E' | 'W';
export type Axis = 'x' | 'z';

export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface Room {
  id: string;
  key: string;
  unit: string | null;
  type: RoomType;
  label: string;
  rect: Rect;
  zone: string;
  doorTo?: string;
  exterior: Side[];
}

export type DoorKind = 'swing' | 'entry' | 'lift' | 'sliding';

export interface Door {
  id: string;
  rooms: [string, string];
  axis: Axis;
  line: number;
  center: number;
  width: number;
  kind: DoorKind;
  unit: string | null;
  swingInto: string;
}

export type WallKind = 'interior' | 'party' | 'core';

export interface Wall {
  id: string;
  axis: Axis;
  line: number;
  from: number;
  to: number;
  thickness: number;
  kind: WallKind;
  units: string[];
  rooms: [string, string];
}

export interface Glazing {
  id: string;
  room: string;
  unit: string | null;
  side: Side;
  axis: Axis;
  line: number;
  from: number;
  to: number;
  slider: boolean;
}

export interface SolidFacade {
  side: Side;
  axis: Axis;
  line: number;
  from: number;
  to: number;
}

export interface UnitLayout {
  id: string;
  template: TemplateId;
  typeId: UnitTypeId;
  typeLabel: string;
  rooms: Room[];
  balconies: Room[];
  entryRoom: string;
  bounds: Rect;
  center: { x: number; z: number };
  interiorArea: number;
  balconyArea: number;
  bedrooms: number;
  bathrooms: number;
  orientation: Orientation;
  viewDescription: string;
  features: string[];
}

export interface FloorLayout {
  template: TemplateId;
  units: UnitLayout[];
  rooms: Room[];
  common: Room[];
  balconies: Room[];
  walls: Wall[];
  doors: Door[];
  glazing: Glazing[];
  solidFacade: SolidFacade[];
  grossArea: number;
}

export type UnitTypeId = 'one-bedroom' | 'two-bedroom' | 'three-bedroom' | 'sky-residence' | 'penthouse';
export type Orientation = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

interface RoomSpec {
  key: string;
  type: RoomType;
  w: number;
  label?: string;
  zone?: 'day' | 'suite';
  doorTo?: string;
}

interface BandSpec {
  side: 'N' | 'S';
  x0: number;
  x1: number;
  facade: RoomSpec[];
  hall: RoomSpec[];
  inner: RoomSpec[];
}

interface UnitSpec {
  id: string;
  typeId: UnitTypeId;
  typeLabel: string;
  orientation: Orientation;
  viewDescription: string;
  features: string[];
  parts: BandSpec[];
  extraRooms?: Array<{ key: string; type: RoomType; label: string; rect: Rect; zone?: 'day' | 'suite' }>;
  balconies: Array<{ key: string; label: string; rect: Rect }>;
  entryRoom: string;
  forceWalls?: Array<[string, string]>;
}

const EPS = 0.001;
const approx = (a: number, b: number) => Math.abs(a - b) < EPS;
const round = (v: number) => Math.round(v * 1000) / 1000;

const DEFAULT_LABELS: Record<RoomType, string> = {
  living: 'Living',
  dining: 'Dining',
  kitchen: 'Kitchen',
  family: 'Family Room',
  media: 'Media Room',
  library: 'Library',
  lounge: 'Lounge',
  study: 'Study',
  master: 'Principal Suite',
  bedroom: 'Bedroom',
  dressing: 'Dressing',
  ensuite: 'Ensuite',
  bath: 'Bath',
  wc: 'Powder',
  laundry: 'Laundry',
  pantry: 'Pantry',
  entry: 'Entry',
  hall: '',
  gallery: '',
  balcony: 'Balcony',
  corridor: 'Residents’ Corridor',
  lift: 'Lift',
  stair: 'Stair',
  service: '',
  corehall: '',
};

export const CIRCULATION: ReadonlySet<RoomType> = new Set<RoomType>(['hall', 'gallery', 'entry', 'corridor']);
export const DAY_TYPES: ReadonlySet<RoomType> = new Set<RoomType>([
  'living',
  'dining',
  'kitchen',
  'family',
  'library',
  'lounge',
  'gallery',
  'hall',
  'entry',
]);

function bandRooms(unit: string, spec: BandSpec): Omit<Room, 'exterior'>[] {
  const s = spec.side === 'S';
  const rows: Array<{ specs: RoomSpec[]; z0: number; z1: number }> = s
    ? [
        { specs: spec.facade, z0: HALF_D - BAND.facade, z1: HALF_D },
        { specs: spec.hall, z0: HALF_D - BAND.facade - BAND.hall, z1: HALF_D - BAND.facade },
        { specs: spec.inner, z0: CORRIDOR_Z, z1: CORRIDOR_Z + BAND.inner },
      ]
    : [
        { specs: spec.facade, z0: -HALF_D, z1: -HALF_D + BAND.facade },
        { specs: spec.hall, z0: -HALF_D + BAND.facade, z1: -HALF_D + BAND.facade + BAND.hall },
        { specs: spec.inner, z0: -CORRIDOR_Z - BAND.inner, z1: -CORRIDOR_Z },
      ];
  const out: Omit<Room, 'exterior'>[] = [];
  for (const row of rows) {
    const total = row.specs.reduce((sum, r) => sum + r.w, 0);
    if (!approx(total, spec.x1 - spec.x0)) {
      throw new Error(`Layout ${unit}: band widths ${total} do not fill ${spec.x1 - spec.x0}`);
    }
    let x = spec.x0;
    for (const r of row.specs) {
      const rect = { x0: round(x), z0: round(row.z0), x1: round(x + r.w), z1: round(row.z1) };
      x += r.w;
      out.push({
        id: `${unit}.${r.key}`,
        key: r.key,
        unit,
        type: r.type,
        label: r.label ?? DEFAULT_LABELS[r.type],
        rect,
        zone: r.zone ? `${unit}:${r.zone}` : `${unit}:${r.key}`,
        doorTo: r.doorTo ? `${unit}.${r.doorTo}` : undefined,
      });
    }
  }
  return out;
}

function mirrorRect(r: Rect): Rect {
  return { x0: round(-r.x1), z0: r.z0, x1: round(-r.x0), z1: r.z1 };
}

function mirrorBand(b: BandSpec): BandSpec {
  return {
    side: b.side,
    x0: -b.x1,
    x1: -b.x0,
    facade: [...b.facade].reverse(),
    hall: [...b.hall].reverse(),
    inner: [...b.inner].reverse(),
  };
}

function mirrorOrientation(o: Orientation): Orientation {
  const map: Record<Orientation, Orientation> = { N: 'N', S: 'S', E: 'W', W: 'E', NE: 'NW', NW: 'NE', SE: 'SW', SW: 'SE' };
  return map[o];
}

function mirrorUnit(spec: UnitSpec, id: string, viewDescription: string): UnitSpec {
  return {
    ...spec,
    id,
    orientation: mirrorOrientation(spec.orientation),
    viewDescription,
    parts: spec.parts.map(mirrorBand),
    extraRooms: spec.extraRooms?.map((r) => ({ ...r, rect: mirrorRect(r.rect) })),
    balconies: spec.balconies.map((b) => ({ ...b, rect: mirrorRect(b.rect) })),
  };
}

const r = (key: string, type: RoomType, w: number, extra: Partial<RoomSpec> = {}): RoomSpec => ({ key, type, w, ...extra });

function northTwoBed(id: string): UnitSpec {
  return {
    id,
    typeId: 'two-bedroom',
    typeLabel: '2 Bedroom Residence',
    orientation: 'NW',
    viewDescription: 'Hillside gardens and the old town skyline',
    features: ['Corner living room', 'Principal suite with dressing room', 'Open kitchen and dining'],
    entryRoom: 'entry',
    parts: [
      {
        side: 'N',
        x0: -HALF_W,
        x1: CORE.x0,
        facade: [r('living', 'living', 5.0, { zone: 'day' }), r('bed2', 'bedroom', 3.0, { label: 'Bedroom 2' }), r('master', 'master', 3.5, { zone: 'suite' })],
        hall: [r('gallery', 'gallery', 5.0, { zone: 'day' }), r('hall', 'hall', 3.0, { zone: 'day' }), r('dressing', 'dressing', 3.5, { zone: 'suite' })],
        inner: [
          r('kitchen', 'kitchen', 5.0, { zone: 'day', label: 'Kitchen & Dining' }),
          r('entry', 'entry', 1.4, { zone: 'day' }),
          r('bath2', 'bath', 1.6, { label: 'Bath 2' }),
          r('ensuite', 'ensuite', 3.5, { doorTo: 'dressing' }),
        ],
      },
    ],
    balconies: [{ key: 'balcony', label: 'Balcony', rect: { x0: -HALF_W, z0: -HALF_D - 2.2, x1: -11, z1: -HALF_D } }],
  };
}

function templateA(): UnitSpec[] {
  const a: UnitSpec = {
    id: 'A',
    typeId: 'two-bedroom',
    typeLabel: '2 Bedroom Residence',
    orientation: 'SW',
    viewDescription: 'Marina bay and the western promenade',
    features: ['Bay-facing balcony', 'Principal suite with ensuite and dressing', 'Kitchen with island and dining'],
    entryRoom: 'entry',
    parts: [
      {
        side: 'S',
        x0: -HALF_W,
        x1: -2,
        facade: [r('master', 'master', 4.2, { zone: 'suite' }), r('bed2', 'bedroom', 3.6, { label: 'Bedroom 2' }), r('living', 'living', 6.2, { zone: 'day' })],
        hall: [r('dressing', 'dressing', 4.2, { zone: 'suite' }), r('hall', 'hall', 3.6, { zone: 'day' }), r('gallery', 'gallery', 6.2, { zone: 'day' })],
        inner: [
          r('ensuite', 'ensuite', 4.2, { doorTo: 'dressing' }),
          r('bath2', 'bath', 2.0, { label: 'Bath 2' }),
          r('entry', 'entry', 1.6, { zone: 'day' }),
          r('kitchen', 'kitchen', 6.2, { zone: 'day', label: 'Kitchen & Dining' }),
        ],
      },
    ],
    balconies: [{ key: 'balcony', label: 'Balcony', rect: { x0: -8.2, z0: HALF_D, x1: -2, z1: HALF_D + 2.2 } }],
  };
  const b: UnitSpec = {
    id: 'B',
    typeId: 'three-bedroom',
    typeLabel: '3 Bedroom Residence',
    orientation: 'SE',
    viewDescription: 'Open bay views and the eastern harbour lights',
    features: ['Corner principal suite', 'Three bedrooms on a private hall', 'Laundry and powder room'],
    entryRoom: 'entry',
    parts: [
      {
        side: 'S',
        x0: -2,
        x1: HALF_W,
        facade: [
          r('living', 'living', 6.6, { zone: 'day' }),
          r('bed2', 'bedroom', 3.6, { label: 'Bedroom 2' }),
          r('bed3', 'bedroom', 3.6, { label: 'Bedroom 3' }),
          r('master', 'master', 4.2, { zone: 'suite' }),
        ],
        hall: [r('gallery', 'gallery', 6.6, { zone: 'day' }), r('hall', 'hall', 7.2, { zone: 'day' }), r('dressing', 'dressing', 4.2, { zone: 'suite' })],
        inner: [
          r('kitchen', 'kitchen', 6.6, { zone: 'day', label: 'Kitchen & Dining' }),
          r('entry', 'entry', 1.8, { zone: 'day' }),
          r('bath2', 'bath', 2.4, { label: 'Bath 2' }),
          r('laundry', 'laundry', 1.6),
          r('wc', 'wc', 1.4),
          r('ensuite', 'ensuite', 4.2, { doorTo: 'dressing' }),
        ],
      },
    ],
    balconies: [{ key: 'balcony', label: 'Balcony', rect: { x0: -2, z0: HALF_D, x1: 4.6, z1: HALF_D + 2.2 } }],
  };
  const c = northTwoBed('C');
  const d: UnitSpec = {
    id: 'D',
    typeId: 'one-bedroom',
    typeLabel: '1 Bedroom + Study',
    orientation: 'NE',
    viewDescription: 'Morning light over the botanic hills',
    features: ['Corner living room', 'Separate study', 'Dressing room and ensuite'],
    entryRoom: 'entry',
    parts: [
      {
        side: 'N',
        x0: CORE.x1,
        x1: HALF_W,
        facade: [r('master', 'master', 3.8, { zone: 'suite' }), r('study', 'study', 2.8), r('living', 'living', 4.9, { zone: 'day' })],
        hall: [r('dressing', 'dressing', 3.8, { zone: 'suite' }), r('hall', 'hall', 2.8, { zone: 'day' }), r('gallery', 'gallery', 4.9, { zone: 'day' })],
        inner: [
          r('ensuite', 'ensuite', 3.8, { doorTo: 'dressing' }),
          r('entry', 'entry', 1.4, { zone: 'day' }),
          r('wc', 'wc', 1.4),
          r('kitchen', 'kitchen', 4.9, { zone: 'day', label: 'Kitchen & Dining' }),
        ],
      },
    ],
    balconies: [{ key: 'balcony', label: 'Balcony', rect: { x0: 11.1, z0: -HALF_D - 2.2, x1: HALF_W, z1: -HALF_D } }],
  };
  return [a, b, c, d];
}

function templateB(): UnitSpec[] {
  const a: UnitSpec = {
    id: 'A',
    typeId: 'sky-residence',
    typeLabel: 'Sky Residence · 4 Bedroom',
    orientation: 'S',
    viewDescription: '32 metres of uninterrupted bay frontage',
    features: ['Full-width bay frontage', '16-metre sky terrace', 'Formal dining and family room', 'Media room'],
    entryRoom: 'entry',
    parts: [
      {
        side: 'S',
        x0: -HALF_W,
        x1: HALF_W,
        facade: [
          r('bed3', 'bedroom', 3.6, { label: 'Bedroom 3' }),
          r('bed2', 'bedroom', 3.8, { label: 'Bedroom 2' }),
          r('living', 'living', 7.4, { zone: 'day' }),
          r('dining', 'dining', 4.6, { zone: 'day' }),
          r('family', 'family', 4.0, { zone: 'day' }),
          r('bed4', 'bedroom', 3.6, { label: 'Bedroom 4' }),
          r('master', 'master', 5.0, { zone: 'suite' }),
        ],
        hall: [
          r('hallw', 'hall', 7.4, { zone: 'day' }),
          r('gallery', 'gallery', 16.0, { zone: 'day' }),
          r('halle', 'hall', 3.6, { zone: 'day' }),
          r('dressing', 'dressing', 5.0, { zone: 'suite' }),
        ],
        inner: [
          r('bath3', 'bath', 2.4, { label: 'Bath 3' }),
          r('bath2', 'bath', 2.4, { label: 'Bath 2' }),
          r('laundry', 'laundry', 1.8),
          r('entry', 'entry', 2.4, { zone: 'day' }),
          r('kitchen', 'kitchen', 8.0, { zone: 'day' }),
          r('pantry', 'pantry', 2.0, { doorTo: 'kitchen' }),
          r('wc', 'wc', 1.8),
          r('media', 'media', 4.0),
          r('bath4', 'bath', 2.2, { label: 'Bath 4' }),
          r('ensuite', 'ensuite', 5.0, { doorTo: 'dressing' }),
        ],
      },
    ],
    balconies: [{ key: 'terrace', label: 'Sky Terrace', rect: { x0: -8.6, z0: HALF_D, x1: 7.4, z1: HALF_D + 2.6 } }],
  };
  const b = northTwoBed('B');
  const c = mirrorUnit(northTwoBed('C'), 'C', 'Botanic hills and the morning sun');
  return [a, b, c];
}

function templateC(): UnitSpec[] {
  const a: UnitSpec = {
    id: 'A',
    typeId: 'penthouse',
    typeLabel: 'Penthouse · 3 Bedroom',
    orientation: 'SW',
    viewDescription: 'Dual-aspect: the bay at dusk and the hills at dawn',
    features: ['Dual-aspect plan', 'Private gallery entrance', 'Library and lounge', 'Wraparound terraces'],
    entryRoom: 'pgallery',
    parts: [
      {
        side: 'S',
        x0: -HALF_W,
        x1: 0,
        facade: [r('master', 'master', 5.2, { zone: 'suite' }), r('living', 'living', 6.6, { zone: 'day' }), r('dining', 'dining', 4.2, { zone: 'day' })],
        hall: [r('dressing', 'dressing', 5.2, { zone: 'suite' }), r('gallery', 'gallery', 10.8, { zone: 'day' })],
        inner: [
          r('ensuite', 'ensuite', 5.2, { doorTo: 'dressing' }),
          r('kitchen', 'kitchen', 6.6, { zone: 'day' }),
          r('pantry', 'pantry', 2.0, { doorTo: 'kitchen' }),
          r('wc', 'wc', 2.2),
        ],
      },
      {
        side: 'N',
        x0: -HALF_W,
        x1: CORE.x0,
        facade: [
          r('bed2', 'bedroom', 3.6, { label: 'Bedroom 2' }),
          r('bed3', 'bedroom', 3.6, { label: 'Bedroom 3' }),
          r('library', 'library', 4.3, { zone: 'day' }),
        ],
        hall: [r('hall', 'hall', 11.5, { zone: 'day' })],
        inner: [
          r('bath2', 'bath', 2.4, { label: 'Bath 2' }),
          r('bath3', 'bath', 2.4, { label: 'Bath 3' }),
          r('laundry', 'laundry', 1.8),
          r('lounge', 'lounge', 4.9, { zone: 'day' }),
        ],
      },
    ],
    extraRooms: [
      { key: 'pgallery', type: 'gallery', label: 'Private Gallery', rect: { x0: -HALF_W, z0: -CORRIDOR_Z, x1: CORE.x0, z1: CORRIDOR_Z }, zone: 'day' },
    ],
    forceWalls: [['kitchen', 'pgallery']],
    balconies: [
      { key: 'terrace', label: 'Bay Terrace', rect: { x0: -HALF_W, z0: HALF_D, x1: 0, z1: HALF_D + 3.2 } },
      { key: 'terracen', label: 'Hill Terrace', rect: { x0: -HALF_W, z0: -HALF_D - 3.2, x1: -8.8, z1: -HALF_D } },
    ],
  };
  const b = mirrorUnit(a, 'B', 'Dual-aspect: harbour sunrise and the evening city');
  return [a, b];
}

function commonRooms(template: TemplateId): Omit<Room, 'exterior'>[] {
  const mk = (key: string, type: RoomType, rect: Rect, label = DEFAULT_LABELS[type]): Omit<Room, 'exterior'> => ({
    id: `common.${key}`,
    key,
    unit: null,
    type,
    label,
    rect,
    zone: `common:${key}`,
  });
  const corridor =
    template === 'C'
      ? mk('corridor', 'corridor', { x0: CORE.x0, z0: -CORRIDOR_Z, x1: CORE.x1, z1: CORRIDOR_Z }, 'Lift Lobby')
      : mk('corridor', 'corridor', { x0: -HALF_W, z0: -CORRIDOR_Z, x1: HALF_W, z1: CORRIDOR_Z });
  return [
    corridor,
    mk('lift1', 'lift', { x0: -3.5, z0: -4.0, x1: -1.1, z1: -CORRIDOR_Z }, 'Lift 1'),
    mk('lift2', 'lift', { x0: 1.1, z0: -4.0, x1: 3.5, z1: -CORRIDOR_Z }, 'Lift 2'),
    mk('svcw', 'service', { x0: CORE.x0, z0: -4.0, x1: -3.5, z1: -CORRIDOR_Z }),
    mk('svce', 'service', { x0: 3.5, z0: -4.0, x1: CORE.x1, z1: -CORRIDOR_Z }),
    mk('corehall', 'corehall', { x0: -1.1, z0: CORE.z0, x1: 1.1, z1: -CORRIDOR_Z }),
    mk('stairw', 'stair', { x0: CORE.x0, z0: CORE.z0, x1: -1.1, z1: -4.0 }, 'Stair'),
    mk('staire', 'stair', { x0: 1.1, z0: CORE.z0, x1: CORE.x1, z1: -4.0 }, 'Stair'),
  ];
}

interface Shared {
  axis: Axis;
  line: number;
  from: number;
  to: number;
}

function sharedEdge(a: Rect, b: Rect): Shared | null {
  if (approx(a.x1, b.x0) || approx(a.x0, b.x1)) {
    const line = approx(a.x1, b.x0) ? a.x1 : a.x0;
    const from = Math.max(a.z0, b.z0);
    const to = Math.min(a.z1, b.z1);
    if (to - from > 0.05) return { axis: 'z', line, from: round(from), to: round(to) };
  }
  if (approx(a.z1, b.z0) || approx(a.z0, b.z1)) {
    const line = approx(a.z1, b.z0) ? a.z1 : a.z0;
    const from = Math.max(a.x0, b.x0);
    const to = Math.min(a.x1, b.x1);
    if (to - from > 0.05) return { axis: 'x', line, from: round(from), to: round(to) };
  }
  return null;
}

function exteriorSides(rect: Rect): Side[] {
  const sides: Side[] = [];
  if (approx(rect.z0, -HALF_D)) sides.push('N');
  if (approx(rect.z1, HALF_D)) sides.push('S');
  if (approx(rect.x0, -HALF_W)) sides.push('W');
  if (approx(rect.x1, HALF_W)) sides.push('E');
  return sides;
}

function doorWidthFor(room: Room): number {
  switch (room.type) {
    case 'bath':
    case 'ensuite':
    case 'wc':
    case 'laundry':
    case 'pantry':
      return 0.8;
    case 'dressing':
      return 1.0;
    default:
      return 0.9;
  }
}

function buildUnit(spec: UnitSpec, template: TemplateId): { unit: Omit<UnitLayout, 'rooms' | 'balconies'>; rooms: Room[]; balconies: Room[] } {
  const raw: Omit<Room, 'exterior'>[] = spec.parts.flatMap((p) => bandRooms(spec.id, p));
  for (const extra of spec.extraRooms ?? []) {
    raw.push({
      id: `${spec.id}.${extra.key}`,
      key: extra.key,
      unit: spec.id,
      type: extra.type,
      label: extra.label,
      rect: extra.rect,
      zone: extra.zone ? `${spec.id}:${extra.zone}` : `${spec.id}:${extra.key}`,
    });
  }
  const rooms: Room[] = raw.map((room) => ({ ...room, exterior: exteriorSides(room.rect) }));
  const balconies: Room[] = spec.balconies.map((b) => ({
    id: `${spec.id}.${b.key}`,
    key: b.key,
    unit: spec.id,
    type: 'balcony',
    label: b.label,
    rect: b.rect,
    zone: `${spec.id}:${b.key}`,
    exterior: [],
  }));
  const area = (rect: Rect) => (rect.x1 - rect.x0) * (rect.z1 - rect.z0);
  const interiorArea = round(rooms.reduce((s, room) => s + area(room.rect), 0));
  const balconyArea = round(balconies.reduce((s, b) => s + area(b.rect), 0));
  const bounds = rooms.reduce<Rect>(
    (acc, room) => ({
      x0: Math.min(acc.x0, room.rect.x0),
      z0: Math.min(acc.z0, room.rect.z0),
      x1: Math.max(acc.x1, room.rect.x1),
      z1: Math.max(acc.z1, room.rect.z1),
    }),
    { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity },
  );
  let cx = 0;
  let cz = 0;
  for (const room of rooms) {
    const a = area(room.rect);
    cx += ((room.rect.x0 + room.rect.x1) / 2) * a;
    cz += ((room.rect.z0 + room.rect.z1) / 2) * a;
  }
  const bedrooms = rooms.filter((room) => room.type === 'master' || room.type === 'bedroom').length;
  const bathrooms = rooms.reduce((s, room) => s + (room.type === 'bath' || room.type === 'ensuite' ? 1 : room.type === 'wc' ? 0.5 : 0), 0);
  return {
    unit: {
      id: spec.id,
      template,
      typeId: spec.typeId,
      typeLabel: spec.typeLabel,
      entryRoom: `${spec.id}.${spec.entryRoom}`,
      bounds,
      center: { x: round(cx / interiorArea), z: round(cz / interiorArea) },
      interiorArea,
      balconyArea,
      bedrooms,
      bathrooms,
      orientation: spec.orientation,
      viewDescription: spec.viewDescription,
      features: spec.features,
    },
    rooms,
    balconies,
  };
}

function buildFloor(template: TemplateId): FloorLayout {
  const specs = template === 'A' ? templateA() : template === 'B' ? templateB() : templateC();
  const units: UnitLayout[] = [];
  const unitRooms: Room[] = [];
  const balconies: Room[] = [];
  const forced = new Set<string>();
  for (const spec of specs) {
    for (const [a, b] of spec.forceWalls ?? []) {
      const ia = `${spec.id}.${a}`;
      const ib = `${spec.id}.${b}`;
      forced.add(ia < ib ? `${ia}|${ib}` : `${ib}|${ia}`);
    }
    const built = buildUnit(spec, template);
    units.push({ ...built.unit, rooms: built.rooms, balconies: built.balconies });
    unitRooms.push(...built.rooms);
    balconies.push(...built.balconies);
  }
  const common: Room[] = commonRooms(template).map((room) => ({ ...room, exterior: exteriorSides(room.rect) }));
  const rooms = [...unitRooms, ...common];
  const byId = new Map(rooms.map((room) => [room.id, room]));

  const pairs: Array<{ a: Room; b: Room; edge: Shared }> = [];
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      const edge = sharedEdge(rooms[i].rect, rooms[j].rect);
      if (edge) pairs.push({ a: rooms[i], b: rooms[j], edge });
    }
  }
  const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const pairMap = new Map(pairs.map((p) => [pairKey(p.a.id, p.b.id), p]));

  const doors: Door[] = [];
  const addDoor = (a: Room, b: Room, kind: DoorKind, width: number, swingInto: Room, at?: number) => {
    const p = pairMap.get(pairKey(a.id, b.id));
    if (!p) throw new Error(`Layout ${template}: no shared wall between ${a.id} and ${b.id}`);
    const len = p.edge.to - p.edge.from;
    const w = Math.min(width, len - 0.3);
    const center = at ?? (p.edge.from + p.edge.to) / 2;
    const clamped = Math.min(Math.max(center, p.edge.from + w / 2 + 0.15), p.edge.to - w / 2 - 0.15);
    doors.push({
      id: `door.${a.id}.${b.id}`,
      rooms: [a.id, b.id],
      axis: p.edge.axis,
      line: p.edge.line,
      center: round(clamped),
      width: round(w),
      kind,
      unit: a.unit ?? b.unit,
      swingInto: swingInto.id,
    });
  };

  for (const unit of units) {
    const groups = new Map<string, Room[]>();
    for (const room of unit.rooms) {
      const list = groups.get(room.zone) ?? [];
      list.push(room);
      groups.set(room.zone, list);
    }
    const dayZone = `${unit.id}:day`;
    for (const [zone, members] of groups) {
      if (zone === dayZone) continue;
      const explicit = members.find((m) => m.doorTo);
      let best: { a: Room; b: Room; score: number } | null = null;
      for (const p of pairs) {
        const inA = members.includes(p.a);
        const inB = members.includes(p.b);
        if (inA === inB) continue;
        const mine = inA ? p.a : p.b;
        const other = inA ? p.b : p.a;
        if (other.unit !== unit.id) continue;
        if (explicit) {
          if (mine.id !== explicit.id || other.id !== explicit.doorTo) continue;
        } else if (other.zone !== dayZone) continue;
        const len = p.edge.to - p.edge.from;
        if (len < 1.0) continue;
        const score = len + (CIRCULATION.has(other.type) ? 100 : 0);
        if (!best || score > best.score) best = { a: mine, b: other, score };
      }
      if (!best) throw new Error(`Layout ${template}${unit.id}: zone ${zone} has no door`);
      addDoor(best.a, best.b, 'swing', doorWidthFor(best.a), best.a);
    }
    const entry = byId.get(unit.entryRoom);
    const corridor = byId.get('common.corridor');
    if (!entry || !corridor) throw new Error(`Layout ${template}${unit.id}: entry missing`);
    addDoor(entry, corridor, 'entry', 1.0, entry);
  }

  const corridor = byId.get('common.corridor')!;
  for (const key of ['lift1', 'lift2']) addDoor(byId.get(`common.${key}`)!, corridor, 'lift', 1.1, byId.get(`common.${key}`)!);
  const corehall = byId.get('common.corehall')!;
  addDoor(corehall, corridor, 'swing', 1.0, corehall);
  addDoor(byId.get('common.stairw')!, corehall, 'swing', 1.0, byId.get('common.stairw')!, -7.5);
  addDoor(byId.get('common.staire')!, corehall, 'swing', 1.0, byId.get('common.staire')!, -7.5);

  const walls: Wall[] = [];
  for (const p of pairs) {
    const sameUnit = p.a.unit !== null && p.a.unit === p.b.unit;
    if (sameUnit && p.a.zone === p.b.zone && !forced.has(pairKey(p.a.id, p.b.id))) continue;
    const kind: WallKind = sameUnit ? 'interior' : p.a.unit === null && p.b.unit === null ? 'core' : 'party';
    const thickness = kind === 'interior' ? 0.12 : kind === 'party' ? 0.24 : 0.3;
    const openings = doors
      .filter((d) => pairKey(d.rooms[0], d.rooms[1]) === pairKey(p.a.id, p.b.id))
      .map((d) => [d.center - d.width / 2, d.center + d.width / 2] as const)
      .sort((x, y) => x[0] - y[0]);
    let cursor = p.edge.from;
    const pieces: Array<[number, number]> = [];
    for (const [o0, o1] of openings) {
      if (o0 - cursor > 0.02) pieces.push([cursor, o0]);
      cursor = o1;
    }
    if (p.edge.to - cursor > 0.02) pieces.push([cursor, p.edge.to]);
    pieces.forEach(([from, to], i) => {
      walls.push({
        id: `wall.${p.a.id}.${p.b.id}.${i}`,
        axis: p.edge.axis,
        line: p.edge.line,
        from: round(from),
        to: round(to),
        thickness,
        kind,
        units: [p.a.unit, p.b.unit].filter((u): u is string => u !== null),
        rooms: [p.a.id, p.b.id],
      });
    });
  }

  const glazing: Glazing[] = [];
  const solidFacade: SolidFacade[] = [];
  for (const room of rooms) {
    for (const side of room.exterior) {
      const axis: Axis = side === 'N' || side === 'S' ? 'x' : 'z';
      const line = side === 'N' ? -HALF_D : side === 'S' ? HALF_D : side === 'W' ? -HALF_W : HALF_W;
      const from = axis === 'x' ? room.rect.x0 : room.rect.z0;
      const to = axis === 'x' ? room.rect.x1 : room.rect.z1;
      if (room.unit === null && room.type !== 'corridor') {
        solidFacade.push({ side, axis, line, from, to });
        continue;
      }
      const sliders = balconies
        .filter((b) => b.unit === room.unit)
        .map((b) => sharedEdge(room.rect, b.rect))
        .filter((e): e is Shared => e !== null && e.axis === axis && approx(e.line, line))
        .sort((x, y) => x.from - y.from);
      let cursor = from;
      let i = 0;
      const push = (f: number, t: number, slider: boolean) => {
        if (t - f < 0.05) return;
        glazing.push({ id: `glass.${room.id}.${side}.${i++}`, room: room.id, unit: room.unit, side, axis, line, from: round(f), to: round(t), slider });
      };
      for (const s of sliders) {
        push(cursor, s.from, false);
        push(s.from, s.to, true);
        cursor = s.to;
      }
      push(cursor, to, false);
    }
  }

  return {
    template,
    units,
    rooms,
    common,
    balconies,
    walls,
    doors,
    glazing,
    solidFacade,
    grossArea: round(32 * 24),
  };
}

const cache = new Map<TemplateId, FloorLayout>();

export function getFloorLayout(template: TemplateId): FloorLayout {
  let layout = cache.get(template);
  if (!layout) {
    layout = buildFloor(template);
    cache.set(template, layout);
  }
  return layout;
}

export function getUnitLayout(template: TemplateId, unitId: string): UnitLayout | undefined {
  return getFloorLayout(template).units.find((u) => u.id === unitId);
}

export function rectCenter(rect: Rect): { x: number; z: number } {
  return { x: (rect.x0 + rect.x1) / 2, z: (rect.z0 + rect.z1) / 2 };
}

export function rectSize(rect: Rect): { w: number; d: number } {
  return { w: rect.x1 - rect.x0, d: rect.z1 - rect.z0 };
}

export function roomArea(room: Room): number {
  return round((room.rect.x1 - room.rect.x0) * (room.rect.z1 - room.rect.z0));
}

export function roomAt(layout: FloorLayout, x: number, z: number, unitId?: string): Room | undefined {
  return [...layout.rooms, ...layout.balconies].find(
    (room) =>
      (!unitId || room.unit === unitId) && x >= room.rect.x0 && x <= room.rect.x1 && z >= room.rect.z0 && z <= room.rect.z1,
  );
}
