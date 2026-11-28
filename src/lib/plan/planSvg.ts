import type { TemplateId } from '../architecture/constants';
import type { Rect } from '../architecture/layouts';
import type { Availability } from '../inventory/types';
import {
  getFloorPlanGeometry,
  getUnitPlanGeometry,
  rectPath,
  segmentsPath,
  type PlanDoor,
  type PlanGlazing,
  type PlanRoom,
  type PlanViewBox,
  type PlanWall,
} from './planGeometry';

export type PlanTheme = 'dark' | 'light';

export interface PlanPalette {
  bg: string;
  room: string;
  roomStroke: string;
  wall: string;
  core: string;
  corridor: string;
  glazing: string;
  glazingFill: string;
  door: string;
  label: string;
  sub: string;
  accent: string;
  balcony: string;
  balconyLine: string;
  dim: string;
}

export const PLAN_PALETTE: Record<PlanTheme, PlanPalette> = {
  dark: {
    bg: '#101110',
    room: 'rgba(245,242,235,0.035)',
    roomStroke: 'rgba(245,242,235,0.09)',
    wall: '#e9e4d9',
    core: 'rgba(245,242,235,0.07)',
    corridor: 'rgba(245,242,235,0.05)',
    glazing: '#b4b8b3',
    glazingFill: 'rgba(180,184,179,0.18)',
    door: 'rgba(245,242,235,0.55)',
    label: '#f5f2eb',
    sub: '#8c918d',
    accent: '#c4a47c',
    balcony: 'rgba(196,164,124,0.07)',
    balconyLine: 'rgba(196,164,124,0.45)',
    dim: '#b4b8b3',
  },
  light: {
    bg: '#f5f2eb',
    room: '#fbf9f4',
    roomStroke: 'rgba(16,17,16,0.08)',
    wall: '#1d201e',
    core: 'rgba(16,17,16,0.07)',
    corridor: 'rgba(16,17,16,0.035)',
    glazing: '#5d625e',
    glazingFill: 'rgba(140,145,141,0.25)',
    door: 'rgba(16,17,16,0.5)',
    label: '#101110',
    sub: '#6b706c',
    accent: '#9c7f58',
    balcony: 'rgba(156,127,88,0.08)',
    balconyLine: 'rgba(156,127,88,0.6)',
    dim: '#4a4f4b',
  },
};

export const STATUS_FILL: Record<Availability, string> = {
  available: '#6fb08a',
  reserved: '#e0a84e',
  sold: '#9a7f7f',
};

export const STATUS_TEXT: Record<Availability, string> = {
  available: 'AVAILABLE',
  reserved: 'RESERVED',
  sold: 'SOLD',
};

const SANS = "Manrope, 'Helvetica Neue', Helvetica, Arial, sans-serif";
const SERIF = "'Cormorant Garamond', 'Times New Roman', Times, serif";

const n = (v: number) => String(Math.round(v * 1000) / 1000);

export function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export interface LabelFit {
  x: number;
  y: number;
  size: number;
  rotate: boolean;
}

export function fitLabel(rect: Rect, text: string, base = 0.3): LabelFit {
  const w = rect.x1 - rect.x0;
  const d = rect.z1 - rect.z0;
  const len = Math.max(1, text.length);
  const per = 0.86;
  const hSize = Math.min(base, (w - 0.35) / (len * per));
  const vSize = Math.min(base, (d - 0.35) / (len * per));
  const rotate = hSize < 0.2 && vSize > hSize;
  const size = Math.max(0.13, rotate ? vSize : hSize);
  return { x: (rect.x0 + rect.x1) / 2, y: (rect.z0 + rect.z1) / 2, size, rotate };
}

function roomLabelSvg(room: PlanRoom, p: PlanPalette, opts: { areas: boolean; dimensions: boolean; highlight?: string }): string {
  if (!room.label) return '';
  const text = room.label.toUpperCase();
  const f = fitLabel(room.rect, text);
  const w = room.rect.x1 - room.rect.x0;
  const d = room.rect.z1 - room.rect.z0;
  const sub: string[] = [];
  if (opts.areas) sub.push(`${room.area.toFixed(1)} m²`);
  if (opts.dimensions) sub.push(`${w.toFixed(2)} × ${d.toFixed(2)}`);
  const subSize = Math.max(0.12, f.size * 0.78);
  const lines = [
    `<text x="0" y="0" font-size="${n(f.size)}" letter-spacing="${n(f.size * 0.14)}" font-weight="600" fill="${room.id === opts.highlight ? p.accent : p.label}">${esc(text)}</text>`,
    ...sub.map(
      (s, i) =>
        `<text x="0" y="${n(f.size * 0.95 + subSize * 1.25 * i + subSize * 0.35)}" font-size="${n(subSize)}" fill="${p.sub}" letter-spacing="${n(subSize * 0.05)}">${esc(s)}</text>`,
    ),
  ];
  const blockH = f.size + sub.length * subSize * 1.25;
  const transform = `translate(${n(f.x)} ${n(f.y)})${f.rotate ? ' rotate(-90)' : ''} translate(0 ${n(-blockH / 2 + f.size * 0.75)})`;
  return `<g transform="${transform}" text-anchor="middle" font-family="${SANS}">${lines.join('')}</g>`;
}

function wallsSvg(walls: PlanWall[], p: PlanPalette): string {
  const d = walls.map((w) => `M${n(w.x0)} ${n(w.y0)}H${n(w.x1)}V${n(w.y1)}H${n(w.x0)}Z`).join('');
  return `<path d="${d}" fill="${p.wall}"/>`;
}

function glazingSvg(glazing: PlanGlazing[], p: PlanPalette): string {
  const fills = glazing.map((g) => `M${n(g.x0)} ${n(g.y0)}H${n(g.x1)}V${n(g.y1)}H${n(g.x0)}Z`).join('');
  const lines = glazing
    .map((g) =>
      g.axis === 'x'
        ? `M${n(g.x0)} ${n((g.y0 + g.y1) / 2)}H${n(g.x1)}`
        : `M${n((g.x0 + g.x1) / 2)} ${n(g.y0)}V${n(g.y1)}`,
    )
    .join('');
  const sliders = glazing
    .filter((g) => g.slider)
    .map((g) => {
      if (g.axis === 'x') {
        const m = (g.x0 + g.x1) / 2;
        return `M${n(g.x0 + 0.15)} ${n(g.y0 - 0.05)}H${n(m + 0.2)}M${n(m - 0.2)} ${n(g.y1 + 0.05)}H${n(g.x1 - 0.15)}`;
      }
      const m = (g.y0 + g.y1) / 2;
      return `M${n(g.x0 - 0.05)} ${n(g.y0 + 0.15)}V${n(m + 0.2)}M${n(g.x1 + 0.05)} ${n(m - 0.2)}V${n(g.y1 - 0.15)}`;
    })
    .join('');
  return `<path d="${fills}" fill="${p.glazingFill}" stroke="${p.glazing}" stroke-width="0.025"/><path d="${lines}" stroke="${p.glazing}" stroke-width="0.02" fill="none"/>${
    sliders ? `<path d="${sliders}" stroke="${p.accent}" stroke-width="0.035" fill="none"/>` : ''
  }`;
}

function doorsSvg(doors: PlanDoor[], p: PlanPalette): string {
  const leaves: string[] = [];
  const arcs: string[] = [];
  const lifts: string[] = [];
  for (const d of doors) {
    if (d.kind === 'lift') {
      const h = d.width / 2;
      if (d.axis === 'x') lifts.push(`M${n(d.x - h)} ${n(d.y - 0.05)}H${n(d.x + 0.05)}M${n(d.x - 0.05)} ${n(d.y + 0.05)}H${n(d.x + h)}`);
      else lifts.push(`M${n(d.x - 0.05)} ${n(d.y - h)}V${n(d.y + 0.05)}M${n(d.x + 0.05)} ${n(d.y - 0.05)}V${n(d.y + h)}`);
      continue;
    }
    leaves.push(`M${n(d.hinge.x)} ${n(d.hinge.y)}L${n(d.open.x)} ${n(d.open.y)}`);
    arcs.push(d.arcPath);
  }
  return `<path d="${leaves.join('')}" stroke="${p.door}" stroke-width="0.04" fill="none"/><path d="${arcs.join('')}" stroke="${p.door}" stroke-width="0.018" stroke-dasharray="0.08 0.06" fill="none"/>${
    lifts.length ? `<path d="${lifts.join('')}" stroke="${p.door}" stroke-width="0.04" fill="none"/>` : ''
  }`;
}

function balconiesSvg(balconies: PlanRoom[], p: PlanPalette, labels: boolean): string {
  return balconies
    .map((b) => {
      const r = b.rect;
      const deck: string[] = [];
      const horizontal = r.x1 - r.x0 >= r.z1 - r.z0;
      if (horizontal) for (let z = r.z0 + 0.3; z < r.z1 - 0.05; z += 0.3) deck.push(`M${n(r.x0 + 0.08)} ${n(z)}H${n(r.x1 - 0.08)}`);
      else for (let x = r.x0 + 0.3; x < r.x1 - 0.05; x += 0.3) deck.push(`M${n(x)} ${n(r.z0 + 0.08)}V${n(r.z1 - 0.08)}`);
      const label = labels && b.label ? roomLabelSvg(b, p, { areas: true, dimensions: false }) : '';
      return `<g><path d="${rectPath(r)}" fill="${p.balcony}" stroke="${p.balconyLine}" stroke-width="0.04" stroke-dasharray="0.14 0.08"/><path d="${deck.join('')}" stroke="${p.balconyLine}" stroke-width="0.008" opacity="0.6"/>${label}</g>`;
    })
    .join('');
}

function northArrow(cx: number, cy: number, p: PlanPalette, s = 1): string {
  return `<g transform="translate(${n(cx)} ${n(cy)}) scale(${n(s)})"><circle r="0.42" fill="none" stroke="${p.sub}" stroke-width="0.02"/><path d="M0 -0.36 L0.16 0.22 L0 0.1 L-0.16 0.22 Z" fill="${p.accent}"/><text y="-0.52" text-anchor="middle" font-family="${SANS}" font-size="0.24" font-weight="700" letter-spacing="0.04" fill="${p.label}">N</text></g>`;
}

function scaleBar(x: number, y: number, p: PlanPalette): string {
  const segs = [0, 1, 2, 3, 4];
  const rects = segs
    .map((i) => `<rect x="${n(x + i)}" y="${n(y)}" width="1" height="0.12" fill="${i % 2 === 0 ? p.label : 'none'}" stroke="${p.label}" stroke-width="0.015"/>`)
    .join('');
  const labels = [0, 1, 2, 5]
    .map((v) => `<text x="${n(x + v)}" y="${n(y + 0.42)}" text-anchor="middle" font-family="${SANS}" font-size="0.2" fill="${p.sub}">${v === 5 ? '5 m' : v}</text>`)
    .join('');
  return `<g>${rects}${labels}</g>`;
}

function dimensionLine(
  axis: 'x' | 'y',
  from: number,
  to: number,
  at: number,
  extFrom: number,
  p: PlanPalette,
): string {
  const t = 0.12;
  const label = `${(to - from).toFixed(2)} m`;
  if (axis === 'x') {
    return `<g stroke="${p.dim}" stroke-width="0.015" fill="none"><path d="M${n(from)} ${n(at)}H${n(to)}M${n(from)} ${n(extFrom)}V${n(at - 0.15)}M${n(to)} ${n(extFrom)}V${n(at - 0.15)}M${n(from - t)} ${n(at + t)}L${n(from + t)} ${n(at - t)}M${n(to - t)} ${n(at + t)}L${n(to + t)} ${n(at - t)}"/><text x="${n((from + to) / 2)}" y="${n(at - 0.14)}" text-anchor="middle" stroke="none" fill="${p.dim}" font-family="${SANS}" font-size="0.24" letter-spacing="0.02">${label}</text></g>`;
  }
  return `<g stroke="${p.dim}" stroke-width="0.015" fill="none"><path d="M${n(at)} ${n(from)}V${n(to)}M${n(extFrom)} ${n(from)}H${n(at - 0.15)}M${n(extFrom)} ${n(to)}H${n(at - 0.15)}M${n(at - t)} ${n(from + t)}L${n(at + t)} ${n(from - t)}M${n(at - t)} ${n(to + t)}L${n(at + t)} ${n(to - t)}"/><text transform="translate(${n(at - 0.14)} ${n((from + to) / 2)}) rotate(-90)" text-anchor="middle" stroke="none" fill="${p.dim}" font-family="${SANS}" font-size="0.24" letter-spacing="0.02">${label}</text></g>`;
}

function titleBlock(vb: PlanViewBox, top: number, title: string, subtitle: string | undefined, p: PlanPalette): string {
  const x = vb.x + 0.8;
  const right = vb.x + vb.w - 0.8;
  return `<g font-family="${SANS}"><path d="M${n(x)} ${n(top)}H${n(right)}" stroke="${p.accent}" stroke-width="0.02"/><text x="${n(x)}" y="${n(top + 0.62)}" font-family="${SERIF}" font-size="0.42" letter-spacing="0.24" fill="${p.label}">AUREL</text><text x="${n(x)}" y="${n(top + 1.42)}" font-family="${SERIF}" font-size="0.68" fill="${p.label}">${esc(title)}</text>${
    subtitle ? `<text x="${n(x)}" y="${n(top + 1.95)}" font-size="0.22" letter-spacing="0.06" fill="${p.sub}">${esc(subtitle)}</text>` : ''
  }<text x="${n(right)}" y="${n(top + 0.62)}" text-anchor="end" font-size="0.2" letter-spacing="0.08" fill="${p.sub}">FLOOR PLAN · SAMPLE DATA</text><text x="${n(right)}" y="${n(top + 0.95)}" text-anchor="end" font-size="0.18" fill="${p.sub}">Indicative only. Not for construction or contract.</text></g>`;
}

export interface UnitPlanSvgOptions {
  theme?: PlanTheme;
  labels?: boolean;
  areas?: boolean;
  dimensions?: boolean;
  northArrow?: boolean;
  scaleBar?: boolean;
  background?: boolean;
  title?: string;
  subtitle?: string;
  standalone?: boolean;
  width?: number;
  highlightRoom?: string;
  ariaLabel?: string;
}

export interface SvgParts {
  viewBox: PlanViewBox;
  inner: string;
}

export function unitPlanParts(template: TemplateId, unitId: string, opts: UnitPlanSvgOptions = {}): SvgParts {
  const p = PLAN_PALETTE[opts.theme ?? 'dark'];
  const g = getUnitPlanGeometry(template, unitId);
  const labels = opts.labels ?? true;
  const areas = opts.areas ?? true;
  const dims = opts.dimensions ?? false;
  const showNorth = opts.northArrow ?? true;
  const showScale = opts.scaleBar ?? true;
  const all = [...g.outline, ...g.balconies.map((b) => b.rect)];
  const ab = all.reduce(
    (a, r) => ({ x0: Math.min(a.x0, r.x0), z0: Math.min(a.z0, r.z0), x1: Math.max(a.x1, r.x1), z1: Math.max(a.z1, r.z1) }),
    { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity },
  );
  const left = dims ? 2.0 : 0.9;
  const top = dims || showNorth ? 1.9 : 0.9;
  const right = 1.3;
  const bottom = (showScale ? 1.3 : 0.7) + (opts.title ? 2.6 : 0);
  const vb: PlanViewBox = { x: ab.x0 - left, y: ab.z0 - top, w: ab.x1 - ab.x0 + left + right, h: ab.z1 - ab.z0 + top + bottom };
  const parts: string[] = [];
  if (opts.background ?? opts.standalone) parts.push(`<rect x="${n(vb.x)}" y="${n(vb.y)}" width="${n(vb.w)}" height="${n(vb.h)}" fill="${p.bg}"/>`);
  parts.push(
    `<g>${g.rooms
      .map(
        (r) =>
          `<path d="${rectPath(r.rect)}" fill="${r.id === opts.highlightRoom ? 'rgba(196,164,124,0.18)' : p.room}" stroke="${p.roomStroke}" stroke-width="0.012"/>`,
      )
      .join('')}</g>`,
  );
  parts.push(balconiesSvg(g.balconies, p, labels));
  parts.push(glazingSvg(g.glazing, p));
  parts.push(wallsSvg(g.walls, p));
  parts.push(doorsSvg(g.doors, p));
  parts.push(`<path d="${segmentsPath(g.outlineSegments)}" stroke="${p.accent}" stroke-width="0.03" fill="none" opacity="0.55"/>`);
  if (labels) parts.push(`<g>${g.rooms.map((r) => roomLabelSvg(r, p, { areas, dimensions: dims, highlight: opts.highlightRoom })).join('')}</g>`);
  if (dims) {
    const rb = g.bounds;
    parts.push(dimensionLine('x', rb.x0, rb.x1, ab.z0 - 0.9, ab.z0 - 0.25, p));
    parts.push(dimensionLine('y', rb.z0, rb.z1, ab.x0 - 0.9, ab.x0 - 0.25, p));
  }
  if (showNorth) parts.push(northArrow(vb.x + vb.w - 0.75, vb.y + 1.0, p, 0.9));
  if (showScale) parts.push(scaleBar(ab.x0, ab.z1 + 0.55, p));
  if (opts.title) parts.push(titleBlock(vb, ab.z1 + (showScale ? 1.35 : 0.8), opts.title, opts.subtitle, p));
  return { viewBox: vb, inner: parts.join('') };
}

function wrapSvg(parts: SvgParts, opts: { standalone?: boolean; width?: number; ariaLabel?: string }): string {
  const vb = parts.viewBox;
  const width = opts.width ?? 1400;
  const height = Math.round((width * vb.h) / vb.w);
  const head = opts.standalone ? '<?xml version="1.0" encoding="UTF-8"?>\n' : '';
  const size = opts.standalone ? ` width="${width}" height="${height}"` : '';
  const label = opts.ariaLabel ? ` role="img" aria-label="${esc(opts.ariaLabel)}"` : '';
  return `${head}<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(vb.x)} ${n(vb.y)} ${n(vb.w)} ${n(vb.h)}"${size}${label}>${parts.inner}</svg>`;
}

export function unitPlanSvg(template: TemplateId, unitId: string, opts: UnitPlanSvgOptions = {}): string {
  return wrapSvg(unitPlanParts(template, unitId, opts), opts);
}

export interface FloorPlanSvgOptions {
  statuses?: Record<string, Availability>;
  selected?: string;
  theme?: PlanTheme;
  labels?: boolean;
  dimensions?: boolean;
  northArrow?: boolean;
  scaleBar?: boolean;
  background?: boolean;
  unitLabel?: (unitId: string) => string;
  title?: string;
  subtitle?: string;
  standalone?: boolean;
  width?: number;
  ariaLabel?: string;
  overlay?: boolean;
}

export interface FloorPlanLayers {
  viewBox: PlanViewBox;
  defs: string;
  under: string;
  status: string;
  over: string;
  annotations: string;
}

function stairSvg(r: Rect, p: PlanPalette): string {
  const midX = (r.x0 + r.x1) / 2;
  const treads: string[] = [`M${n(midX)} ${n(r.z0 + 1.6)}V${n(r.z1 - 1.4)}`];
  for (let z = r.z0 + 1.6; z <= r.z1 - 1.4 + 1e-6; z += 0.28) treads.push(`M${n(r.x0 + 0.15)} ${n(z)}H${n(r.x1 - 0.15)}`);
  return `<path d="${treads.join('')}" stroke="${p.door}" stroke-width="0.012" fill="none"/>`;
}

export function floorPlanLayers(template: TemplateId, opts: FloorPlanSvgOptions = {}): FloorPlanLayers {
  const p = PLAN_PALETTE[opts.theme ?? 'dark'];
  const g = getFloorPlanGeometry(template);
  const labels = opts.labels ?? true;
  const dims = opts.dimensions ?? false;
  const extraBottom = opts.title ? 3.0 : 0;
  const vb: PlanViewBox = { ...g.viewBox, x: g.viewBox.x - (dims ? 0.8 : 0), y: g.viewBox.y - (dims ? 0.8 : 0), w: g.viewBox.w + (dims ? 0.8 : 0), h: g.viewBox.h + extraBottom + (dims ? 0.8 : 0) };
  const hatchId = `aurel-hatch-${template}`;
  const defs = `<defs><pattern id="${hatchId}" width="0.45" height="0.45" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V0.45" stroke="${STATUS_FILL.sold}" stroke-width="0.06" opacity="0.7"/></pattern></defs>`;
  const under: string[] = [];
  if (opts.background ?? opts.standalone) under.push(`<rect x="${n(vb.x)}" y="${n(vb.y)}" width="${n(vb.w)}" height="${n(vb.h)}" fill="${p.bg}"/>`);
  under.push(`<path d="${rectPath(g.plate)}" fill="${p.room}"/>`);
  for (const c of g.common) {
    const fill = c.type === 'corridor' ? p.corridor : c.type === 'service' ? p.core : p.core;
    under.push(`<path d="${rectPath(c.rect)}" fill="${fill}"/>`);
    if (c.type === 'lift') {
      const r = c.rect;
      under.push(`<path d="M${n(r.x0 + 0.3)} ${n(r.z0 + 0.3)}L${n(r.x1 - 0.3)} ${n(r.z1 - 0.3)}M${n(r.x1 - 0.3)} ${n(r.z0 + 0.3)}L${n(r.x0 + 0.3)} ${n(r.z1 - 0.3)}" stroke="${p.door}" stroke-width="0.015"/>`);
    }
    if (c.type === 'stair') under.push(stairSvg(c.rect, p));
    if (c.type === 'service') {
      const r = c.rect;
      under.push(`<path d="M${n(r.x0)} ${n(r.z0)}L${n(r.x1)} ${n(r.z1)}" stroke="${p.door}" stroke-width="0.012"/>`);
    }
  }
  under.push(`<g>${g.rooms.map((r) => `<path d="${rectPath(r.rect)}" fill="none" stroke="${p.roomStroke}" stroke-width="0.012"/>`).join('')}</g>`);
  under.push(balconiesSvg(g.balconies, p, false));

  const status: string[] = [];
  if (opts.statuses) {
    for (const u of g.units) {
      const s = opts.statuses[u.id];
      if (!s) continue;
      const selected = opts.selected === u.id;
      const d = u.rects.map(rectPath).join('');
      status.push(`<path d="${d}" fill="${selected ? '#c4a47c' : STATUS_FILL[s]}" opacity="${selected ? 0.3 : 0.16}"/>`);
      if (s === 'sold') status.push(`<path d="${d}" fill="url(#${hatchId})" opacity="0.55"/>`);
    }
  }

  const over: string[] = [];
  over.push(glazingSvg(g.glazing, p));
  over.push(wallsSvg(g.solid, p));
  over.push(wallsSvg(g.walls, p));
  over.push(doorsSvg(g.doors, p));

  const ann: string[] = [];
  for (const u of opts.overlay ? [] : g.units) {
    const selected = opts.selected === u.id;
    ann.push(`<path d="${segmentsPath(u.outline)}" stroke="${selected ? '#c4a47c' : p.accent}" stroke-width="${selected ? 0.09 : 0.04}" fill="none" opacity="${selected ? 1 : 0.6}"/>`);
  }
  if (labels) {
    for (const r of g.rooms) {
      if (!r.label || r.type === 'gallery' || r.type === 'hall' || r.type === 'entry') continue;
      ann.push(roomLabelSvg(r, p, { areas: false, dimensions: false }));
    }
  }
  for (const u of opts.overlay ? [] : g.units) {
    const text = opts.unitLabel ? opts.unitLabel(u.id) : u.id;
    const s = opts.statuses?.[u.id];
    const cx = u.center.x;
    const cy = u.center.y;
    ann.push(
      `<g font-family="${SANS}" text-anchor="middle"><rect x="${n(cx - 1.5)}" y="${n(cy - 0.62)}" width="3" height="${s ? 1.38 : 0.95}" fill="${p.bg}" opacity="0.82"/><text x="${n(cx)}" y="${n(cy + 0.08)}" font-family="${SERIF}" font-size="0.62" fill="${opts.selected === u.id ? '#c4a47c' : p.label}">${esc(text)}</text>${
        s ? `<text x="${n(cx)}" y="${n(cy + 0.56)}" font-size="0.2" font-weight="700" letter-spacing="0.08" fill="${STATUS_FILL[s]}">${STATUS_TEXT[s]}</text>` : ''
      }</g>`,
    );
  }
  if (dims) {
    ann.push(dimensionLine('x', g.plate.x0, g.plate.x1, g.viewBox.y - 0.2, g.plate.z0 - 0.3, p));
    ann.push(dimensionLine('y', g.plate.z0, g.plate.z1, g.viewBox.x - 0.2, g.plate.x0 - 0.3, p));
  }
  if (opts.northArrow ?? true) ann.push(northArrow(vb.x + vb.w - 1.0, vb.y + 1.1, p));
  if (opts.scaleBar ?? true) ann.push(scaleBar(g.plate.x0, g.viewBox.y + g.viewBox.h - 0.9, p));
  if (opts.title) ann.push(titleBlock(vb, g.viewBox.y + g.viewBox.h + 0.2, opts.title, opts.subtitle, p));
  return { viewBox: vb, defs, under: under.join(''), status: status.join(''), over: over.join(''), annotations: ann.join('') };
}

export function floorPlanSvg(template: TemplateId, opts: FloorPlanSvgOptions = {}): string {
  const l = floorPlanLayers(template, opts);
  return wrapSvg({ viewBox: l.viewBox, inner: l.defs + l.under + l.status + l.over + l.annotations }, opts);
}
